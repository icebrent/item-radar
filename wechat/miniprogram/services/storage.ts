import { builtInTemplates } from '../models/lifecycle'
import type { AppData } from '../models/types'
import { decodeBackupCode, decodeBackupFile, type BackupCodeDecodeResult } from '../utils/backupCode'

export const STORAGE_KEY = 'item-radar:data:v4'
export const LEGACY_STORAGE_KEY = 'item-radar:data:v3'
export const DEFAULT_NEW_ITEM_CURRENCY = '人民币'
export const LEGACY_MIGRATION_CURRENCY = '日元'

export interface StorageAdapter {
  get(key: string): unknown
  set(key: string, value: unknown): void
  remove(key: string): void
}

const lifecycleTypes = ['consumable', 'recurringActivity', 'durable', 'renewal'] as const
const eventTypes = ['maintenance', 'purchased', 'restock', 'completed', 'renewed', 'usage'] as const
const categories = ['家电', '数码设备', '日用品', '耗材', '工具', '兴趣设备', '其他'] as const
const isString = (value: unknown): value is string => typeof value === 'string'
const isCurrency = (value: unknown) => isString(value) && value.length <= 24
const isOptionalString = (value: unknown) => value === undefined || isString(value)
const isEventMetadata = (metadata: Record<string, unknown>) =>
  ['cost', 'quantity'].every(key => metadata[key] === undefined || (typeof metadata[key] === 'number' && Number.isFinite(metadata[key]) && (metadata[key] as number) >= (key === 'quantity' ? Number.MIN_VALUE : 0))) &&
  ['notes', 'serviceProvider', 'expiryDate'].every(key => metadata[key] === undefined || isString(metadata[key])) &&
  (metadata.autoRenew === undefined || typeof metadata.autoRenew === 'boolean')
const isOptionalNumber = (value: unknown) => value === undefined || (typeof value === 'number' && Number.isFinite(value) && value >= 0)
const isLifecycleState = (value: unknown) => value === undefined || (!!value && typeof value === 'object' && !Array.isArray(value) && Object.values(value).every(entry => entry === undefined || typeof entry === 'string' || typeof entry === 'boolean'))
const isRules = (value: unknown, type: string) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const rules = value as Record<string, unknown>
  if (rules.kind !== type) return false
  const numericKeys = type === 'consumable' || type === 'recurringActivity' ? ['cycleValue', 'remindBeforeDays'] : type === 'durable' ? ['expectedLifeValue', 'replacementRemindMonths', 'maintenanceCycleValue', 'unusedWarningDays'] : ['remindBeforeDays', 'renewalCycleValue']
  if (!numericKeys.every(key => typeof rules[key] === 'number' && Number.isFinite(rules[key] as number) && (rules[key] as number) >= 0)) return false
  const positiveKeys = ['cycleValue', 'expectedLifeValue', 'maintenanceCycleValue', 'renewalCycleValue']
  if (numericKeys.some(key => positiveKeys.includes(key) && (rules[key] as number) <= 0)) return false
  if (type === 'consumable') return ['day', 'week', 'month'].includes(String(rules.cycleUnit))
  if (type === 'recurringActivity') return ['day', 'week', 'month', 'year'].includes(String(rules.cycleUnit))
  if (type === 'durable') return ['continuous', 'active'].includes(String(rules.usageMode)) && ['month', 'year'].includes(String(rules.expectedLifeUnit)) && ['day', 'week', 'month', 'year'].includes(String(rules.maintenanceCycleUnit)) && typeof rules.trackMaintenance === 'boolean' && typeof rules.trackUsage === 'boolean' && ['ownershipDays', 'usageCount'].includes(String(rules.valueMode))
  return typeof rules.recurring === 'boolean' && ['day', 'week', 'month', 'year'].includes(String(rules.renewalCycleUnit)) && typeof rules.autoRenew === 'boolean'
}

function isDataVersion(value: unknown, version: 3 | 4): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Record<string, unknown>
  if (data.schemaVersion !== version || !Array.isArray(data.items) || !Array.isArray(data.events) || !Array.isArray(data.templates)) return false
  const templates = data.templates as Record<string, unknown>[]
  if (templates.length !== 4 || !templates.every(template => !!template && isString(template.id) && isString(template.name) && lifecycleTypes.includes(template.lifecycleType as typeof lifecycleTypes[number]) && isRules(template.defaultRules, String(template.lifecycleType)) && template.isBuiltIn === true && isString(template.createdAt) && isString(template.updatedAt)) || new Set(templates.map(template => template.lifecycleType)).size !== 4) return false
  const templateIds = new Set(templates.map(template => template.id))
  const items = data.items as Record<string, unknown>[]
  if (!items.every(item => !!item && isString(item.id) && isString(item.name) && (version === 3 || isCurrency(item.currency)) && categories.includes(item.category as typeof categories[number]) && lifecycleTypes.includes(item.lifecycleType as typeof lifecycleTypes[number]) && templateIds.has(item.templateId) && templates.some(template => template.id === item.templateId && template.lifecycleType === item.lifecycleType) && isRules(item.rules, String(item.lifecycleType)) && isOptionalString(item.unit) && isOptionalString(item.purchaseDate) && isOptionalNumber(item.purchasePrice) && isOptionalString(item.notes) && isLifecycleState(item.lifecycleState) && isString(item.createdAt) && isString(item.updatedAt))) return false
  const itemIds = new Set(items.map(item => item.id))
  const events = data.events as Record<string, unknown>[]
  const eventsValid = events.every(event => !!event && isString(event.id) && isString(event.itemId) && itemIds.has(event.itemId) && eventTypes.includes(event.type as typeof eventTypes[number]) && isString(event.date) && isString(event.createdAt) && isString(event.updatedAt) && isString(event.description) && (event.metadata === undefined || (!!event.metadata && typeof event.metadata === 'object' && !Array.isArray(event.metadata) && isEventMetadata(event.metadata as Record<string, unknown>))))
  if (itemIds.size !== items.length || new Set(templates.map(template => template.id)).size !== templates.length || !eventsValid || new Set(events.map(event => event.id)).size !== events.length) return false
  if (version === 3) return true
  return items.every(item => {
    if (String(item.currency).trim()) return true
    if (item.purchasePrice !== undefined) return false
    return !events.some(event => event.itemId === item.id && typeof (event.metadata as Record<string, unknown> | undefined)?.cost === 'number')
  })
}

export function isAppData(value: unknown): value is AppData { return isDataVersion(value, 4) }
export const isV3AppData = (value: unknown) => isDataVersion(value, 3)
export function migrateV3(value: unknown): AppData | undefined {
  if (!isV3AppData(value)) return undefined
  const data = value as { items: Record<string, unknown>[]; events: AppData['events']; templates: AppData['templates'] }
  return { schemaVersion: 4, items: data.items.map(item => ({ ...item, currency: LEGACY_MIGRATION_CURRENCY })) as unknown as AppData['items'], events: data.events, templates: data.templates }
}
export function freshData(): AppData { return { schemaVersion: 4, items: [], events: [], templates: builtInTemplates() } }
export function normalizeData(data: AppData): AppData { return { schemaVersion: 4, items: data.items.map(item => ({ ...item, currency: item.currency.trim() })), events: data.events, templates: data.templates } }
export async function parseItemRadarImport(input: string | Uint8Array): Promise<{ ok: true; data: AppData } | Exclude<BackupCodeDecodeResult, { ok: true }>> {
  const decoded = typeof input === 'string' ? await decodeBackupCode(input) : await decodeBackupFile(input)
  if (!decoded.ok) return decoded
  return isAppData(decoded.value) ? { ok: true, data: normalizeData(decoded.value) } : { ok: false, reason: 'schema' }
}

export function createPersistence(adapter: StorageAdapter) {
  return {
    load(): AppData {
      const current = adapter.get(STORAGE_KEY)
      if (isAppData(current)) return normalizeData(current)
      const migrated = migrateV3(adapter.get(LEGACY_STORAGE_KEY))
      if (migrated) { adapter.set(STORAGE_KEY, migrated); return migrated }
      return freshData()
    },
    save(data: AppData) {
      if (!isAppData(data)) throw new Error('Refusing to persist invalid local data')
      adapter.set(STORAGE_KEY, normalizeData(data))
    },
    clear() {
      adapter.set(STORAGE_KEY, freshData())
      try {
        adapter.remove(LEGACY_STORAGE_KEY)
        const remaining = adapter.get(LEGACY_STORAGE_KEY)
        return { legacyCleared: remaining == null || remaining === '' }
      } catch { return { legacyCleared: false } }
    },
  }
}

export const wxStorageAdapter: StorageAdapter = {
  get: key => wx.getStorageSync(key),
  set: (key, value) => wx.setStorageSync(key, value),
  remove: key => wx.removeStorageSync(key),
}
export const persistence = createPersistence(wxStorageAdapter)
