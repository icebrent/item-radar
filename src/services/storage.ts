import { builtInTemplates } from '../models/lifecycle'
import type { AppData } from '../models/types'

const KEY_V3 = 'item-radar:data:v3'

const lifecycleTypes = ['consumable', 'recurringActivity', 'durable', 'renewal'] as const
const eventTypes = ['maintenance', 'restock', 'completed', 'renewed', 'usage'] as const
const categories = ['家电', '数码设备', '日用品', '耗材', '工具', '兴趣设备', '其他'] as const
const isString = (value: unknown): value is string => typeof value === 'string'
const isOptionalString = (value: unknown) => value === undefined || isString(value)
const isOptionalNumber = (value: unknown) => value === undefined || (typeof value === 'number' && Number.isFinite(value))
const isRules = (value: unknown, type: string) => {
  if (!value || typeof value !== 'object') return false
  const rules = value as Record<string, unknown>
  if (rules.kind !== type) return false
  const numericKeys = type === 'consumable' || type === 'recurringActivity' ? ['cycleValue', 'remindBeforeDays'] : type === 'durable' ? ['expectedLifeValue', 'replacementRemindMonths', 'maintenanceCycleValue', 'unusedWarningDays'] : ['remindBeforeDays', 'renewalCycleValue']
  if (!numericKeys.every(key => typeof rules[key] === 'number' && Number.isFinite(rules[key] as number))) return false
  if (type === 'consumable') return ['day', 'week', 'month'].includes(String(rules.cycleUnit))
  if (type === 'recurringActivity') return ['day', 'week', 'month', 'year'].includes(String(rules.cycleUnit))
  if (type === 'durable') return ['continuous', 'active'].includes(String(rules.usageMode)) && ['month', 'year'].includes(String(rules.expectedLifeUnit)) && ['day', 'week', 'month', 'year'].includes(String(rules.maintenanceCycleUnit)) && typeof rules.trackMaintenance === 'boolean' && typeof rules.trackUsage === 'boolean' && ['ownershipDays', 'usageCount'].includes(String(rules.valueMode))
  return typeof rules.recurring === 'boolean' && ['day', 'week', 'month', 'year'].includes(String(rules.renewalCycleUnit)) && typeof rules.autoRenew === 'boolean'
}
const isLifecycleState = (value: unknown) => value === undefined || (!!value && typeof value === 'object' && !Array.isArray(value) && Object.values(value).every(entry => entry === undefined || typeof entry === 'string' || typeof entry === 'boolean'))

export function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<AppData>
  if (data.schemaVersion !== 3 || !Array.isArray(data.items) || !Array.isArray(data.events) || !Array.isArray(data.templates)) return false
  const templatesValid = data.templates.length === 4 && data.templates.every(template => !!template && isString(template.id) && isString(template.name) && lifecycleTypes.includes(template.lifecycleType) && isRules(template.defaultRules, template.lifecycleType) && template.isBuiltIn === true && isString(template.createdAt) && isString(template.updatedAt))
  if (!templatesValid || new Set(data.templates.map(template => template.lifecycleType)).size !== 4) return false
  const templateIds = new Set(data.templates.map(template => template.id))
  const itemsValid = data.items.every(item => !!item && isString(item.id) && isString(item.name) && categories.includes(item.category) && lifecycleTypes.includes(item.lifecycleType) && templateIds.has(item.templateId) && isRules(item.rules, item.lifecycleType) && isOptionalString(item.unit) && isOptionalString(item.purchaseDate) && isOptionalNumber(item.purchasePrice) && isOptionalString(item.notes) && isLifecycleState(item.lifecycleState) && isString(item.createdAt) && isString(item.updatedAt))
  if (!itemsValid) return false
  const itemIds = new Set(data.items.map(item => item.id))
  return itemIds.size === data.items.length && new Set(data.templates.map(template => template.id)).size === data.templates.length
    && data.events.every(event => !!event && isString(event.id) && isString(event.itemId) && itemIds.has(event.itemId) && eventTypes.includes(event.type) && isString(event.date) && isString(event.createdAt) && isString(event.updatedAt) && isString(event.description) && (event.metadata === undefined || (!!event.metadata && typeof event.metadata === 'object' && !Array.isArray(event.metadata))))
    && new Set(data.events.map(event => event.id)).size === data.events.length
}

export function parseItemRadarImport(text: string): { ok: true; data: AppData } | { ok: false; reason: 'json' | 'schema' } {
  let parsed: unknown
  try { parsed = JSON.parse(text) } catch { return { ok: false, reason: 'json' } }
  return isAppData(parsed) ? { ok: true, data: normalizeData(parsed) } : { ok: false, reason: 'schema' }
}

export function freshData(): AppData {
  return { schemaVersion: 3, items: [], events: [], templates: builtInTemplates() }
}

export function normalizeData(data: AppData): AppData {
  return { schemaVersion: 3, items: data.items, events: data.events, templates: data.templates }
}

export function loadData(): AppData {
  const raw = localStorage.getItem(KEY_V3)
  if (!raw) return freshData()
  try { const parsed = JSON.parse(raw); return isAppData(parsed) ? normalizeData(parsed) : freshData() }
  catch { return freshData() }
}

export function saveData(data: AppData) { localStorage.setItem(KEY_V3, JSON.stringify(data)) }
export function clearData() { localStorage.removeItem(KEY_V3) }
export function downloadData(data: AppData) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a')
  anchor.href = url; anchor.download = `item-radar-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); URL.revokeObjectURL(url)
}
