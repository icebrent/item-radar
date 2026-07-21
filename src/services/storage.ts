import { builtInTemplates, defaultRules } from '../models/lifecycle'
import type { AppData, ConsumableRules, DurableRules, Item, LifecycleRules, LifecycleType, ObjectTemplate, RecurringActivityRules, RenewalRules, Tracker } from '../models/types'

const KEY_V1 = 'item-radar:data:v1'
const KEY_V2 = 'item-radar:data:v2'

type LegacyData = { version: 1; items: Array<Omit<Item, 'lifecycleType'> & { lifecycleType?: LifecycleType }>; events: AppData['events']; settings: AppData['settings'] }
const trackerTypes = new Set(['maintenance', 'consumable', 'warranty', 'usage', 'value', 'replacement'])

function validBase(value: unknown): value is { items: Item[]; events: AppData['events']; settings: AppData['settings'] } {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<AppData>
  return Array.isArray(data.items) && Array.isArray(data.events) && !!data.settings
    && typeof data.settings.defaultRemindBeforeDays === 'number' && typeof data.settings.defaultUnusedWarningDays === 'number'
    && data.items.every(i => !!i && typeof i.id === 'string' && typeof i.name === 'string' && Array.isArray(i.trackers)
      && i.trackers.every(t => !!t && typeof t.id === 'string' && trackerTypes.has(t.type)))
    && data.events.every(e => !!e && typeof e.id === 'string' && typeof e.itemId === 'string' && typeof e.type === 'string' && typeof e.occurredAt === 'string')
}

export function isAppData(value: unknown): value is AppData {
  if (!validBase(value)) return false
  const data = value as Partial<AppData>
  return data.schemaVersion === 2 && Array.isArray(data.templates)
    && data.items!.every(i => ['consumable', 'recurringActivity', 'durable', 'renewal'].includes(i.lifecycleType))
    && data.templates.every(t => !!t && typeof t.id === 'string' && typeof t.name === 'string' && !!t.defaultRules && t.defaultRules.kind === t.lifecycleType)
}

function inferLifecycle(item: LegacyData['items'][number]): LifecycleType {
  if (item.lifecycleType) return item.lifecycleType
  const types = new Set(item.trackers.map(t => t.type))
  if (types.has('consumable')) return 'consumable'
  const warranty = item.trackers.find(t => t.type === 'warranty')
  const durableSignals = item.purchasePrice !== undefined || types.has('usage') || types.has('value') || types.has('replacement')
  if (warranty && !durableSignals && !types.has('maintenance') && !item.purchaseDate) return 'renewal'
  if (types.has('maintenance') && !durableSignals) return 'recurringActivity'
  if (durableSignals || warranty) return 'durable'
  return 'durable'
}

function rulesFromLegacy(type: LifecycleType, trackers: Tracker[]): LifecycleRules {
  if (type === 'consumable') {
    const base = defaultRules(type) as ConsumableRules
    const t = trackers.find(x => x.type === 'consumable')
    return t?.type === 'consumable' ? { ...base, kind: type, cycleValue: t.expectedLifeValue, cycleUnit: t.expectedLifeUnit === 'year' ? 'month' : t.expectedLifeUnit, minimumStock: t.minimumSpareCount } : base
  }
  if (type === 'recurringActivity') {
    const base = defaultRules(type) as RecurringActivityRules
    const t = trackers.find(x => x.type === 'maintenance')
    return t?.type === 'maintenance' ? { ...base, kind: type, cycleValue: t.intervalValue, cycleUnit: t.intervalUnit, remindBeforeDays: t.remindBeforeDays } : base
  }
  if (type === 'durable') {
    const base = defaultRules(type) as DurableRules
    const usage = trackers.find(x => x.type === 'usage'); const replacement = trackers.find(x => x.type === 'replacement'); const maintenance = trackers.find(x => x.type === 'maintenance'); const value = trackers.find(x => x.type === 'value')
    return { ...base, kind: type, usageMode: usage ? 'active' : 'continuous', trackUsage: !!usage, unusedWarningDays: usage?.type === 'usage' ? usage.unusedWarningDays : 60, valueMode: value?.type === 'value' ? value.mode : usage ? 'usageCount' : 'ownershipDays', trackMaintenance: !!maintenance, maintenanceCycleValue: maintenance?.type === 'maintenance' ? maintenance.intervalValue : 6, maintenanceCycleUnit: maintenance?.type === 'maintenance' ? maintenance.intervalUnit : 'month', expectedLifeValue: replacement?.type === 'replacement' ? replacement.expectedLifeValue : 5, expectedLifeUnit: replacement?.type === 'replacement' ? replacement.expectedLifeUnit : 'year', replacementRemindMonths: replacement?.type === 'replacement' ? replacement.remindBeforeValue * (replacement.expectedLifeUnit === 'year' ? 12 : 1) : 6 }
  }
  const base = defaultRules(type) as RenewalRules; const warranty = trackers.find(x => x.type === 'warranty')
  return warranty?.type === 'warranty' ? { ...base, kind: type, remindBeforeDays: warranty.remindBeforeDays } : base
}

function withBuiltIns(templates: ObjectTemplate[], items: Item[]) {
  const defaults = builtInTemplates(); const defaultIds = new Set(defaults.map(t => t.id)); const linkedTemplateIds = new Set(items.map(i => i.templateId).filter((id): id is string => !!id))
  const preserved = templates.flatMap(template => {
    if (!template.isBuiltIn || defaultIds.has(template.id)) return [template]
    return linkedTemplateIds.has(template.id) ? [{ ...template, isBuiltIn: false, isSystemExample: false }] : []
  })
  const ids = new Set(preserved.map(t => t.id)); return [...preserved, ...defaults.filter(t => !ids.has(t.id))]
}

export function migrateData(value: unknown): AppData | null {
  if (isAppData(value)) return { ...value, templates: withBuiltIns(value.templates, value.items) }
  if (!validBase(value) || (value as { version?: number }).version !== 1) return null
  const legacy = value as LegacyData; const stamp = new Date().toISOString()
  const templates: ObjectTemplate[] = []; const items = legacy.items.map(old => {
    const lifecycleType = inferLifecycle(old); const templateId = old.templateId ?? `migrated-${old.id}`
    templates.push({ id: templateId, name: old.name, lifecycleType, defaultRules: rulesFromLegacy(lifecycleType, old.trackers), createdAt: old.createdAt || stamp, updatedAt: old.updatedAt || stamp, isBuiltIn: false })
    return { ...old, templateId, lifecycleType } as Item
  })
  return { schemaVersion: 2, items, events: legacy.events.map(e => ({ ...e, templateId: e.templateId ?? items.find(i => i.id === e.itemId)?.templateId })), templates: withBuiltIns(templates, items), settings: legacy.settings }
}

function freshData(): AppData { return { schemaVersion: 2, items: [], events: [], templates: builtInTemplates(), settings: { defaultRemindBeforeDays: 7, defaultUnusedWarningDays: 60 } } }

export function loadData(): AppData {
  const rawV2 = localStorage.getItem(KEY_V2)
  if (rawV2) {
    try { const data = migrateData(JSON.parse(rawV2)); if (data) return data; return { ...freshData(), migrationError: '本地 v2 数据格式无法识别，原数据未被覆盖。请先导出备份。' } }
    catch { return { ...freshData(), migrationError: '读取本地数据失败，原数据未被覆盖。请先导出备份。' } }
  }
  const rawV1 = localStorage.getItem(KEY_V1)
  if (!rawV1) return freshData()
  try {
    const migrated = migrateData(JSON.parse(rawV1))
    if (!migrated) return { ...freshData(), migrationError: '旧版数据格式无法识别，原数据仍保存在 v1 存储中。' }
    saveData(migrated); return migrated
  } catch { return { ...freshData(), migrationError: '旧版数据迁移失败，原数据仍保存在 v1 存储中。' } }
}

export function saveData(data: AppData) { const { migrationError: _error, ...persisted } = data; localStorage.setItem(KEY_V2, JSON.stringify(persisted)) }
export function clearData() { localStorage.removeItem(KEY_V2) }
export function downloadData(data: AppData) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a')
  anchor.href = url; anchor.download = `item-radar-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); URL.revokeObjectURL(url)
}
