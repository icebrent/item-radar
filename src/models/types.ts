export type ItemCategory = '家电' | '数码设备' | '日用品' | '耗材' | '工具' | '兴趣设备' | '其他'
export type IntervalUnit = 'day' | 'week' | 'month' | 'year'
export type ArchiveReason = '已停用' | '已出售' | '已送人' | '已丢弃' | '已被替换'

export interface MaintenanceTracker {
  id: string
  type: 'maintenance'
  name: string
  intervalValue: number
  intervalUnit: IntervalUnit
  lastCompletedAt: string
  remindBeforeDays: number
}

export interface ConsumableTracker {
  id: string
  type: 'consumable'
  name: string
  expectedLifeValue: number
  expectedLifeUnit: IntervalUnit
  startedAt: string
  spareCount: number
  minimumSpareCount: number
}

export interface WarrantyTracker {
  id: string
  type: 'warranty'
  returnEndsAt?: string
  warrantyEndsAt?: string
  remindBeforeDays: number
}

export interface UsageTracker {
  id: string
  type: 'usage'
  usageCount: number
  lastUsedAt?: string
  unusedWarningDays: number
}

export interface ValueTracker {
  id: string
  type: 'value'
  mode: 'ownershipDays' | 'usageCount'
}

export interface ReplacementTracker {
  id: string
  type: 'replacement'
  expectedLifeValue: number
  expectedLifeUnit: 'month' | 'year'
  remindBeforeValue: number
}

export type Tracker = MaintenanceTracker | ConsumableTracker | WarrantyTracker | UsageTracker | ValueTracker | ReplacementTracker

export interface Item {
  id: string
  name: string
  category: ItemCategory
  purchaseDate?: string
  purchasePrice?: number
  notes?: string
  createdAt: string
  updatedAt: string
  archivedAt?: string
  archiveReason?: ArchiveReason
  trackers: Tracker[]
}

export type EventType = 'created' | 'maintenance' | 'replacement' | 'restock' | 'usage' | 'edited' | 'archived' | 'restored'
export interface ItemEvent {
  id: string
  itemId: string
  trackerId?: string
  type: EventType
  occurredAt: string
  description: string
  metadata?: Record<string, unknown>
}

export type Severity = 'overdue' | 'urgent' | 'soon' | 'check' | 'normal' | 'completed'
export interface ItemStatus {
  id: string
  itemId: string
  trackerId?: string
  type: Tracker['type'] | 'completed'
  severity: Severity
  title: string
  reason: string
  suggestedAction: string
}

export interface Settings {
  defaultRemindBeforeDays: number
  defaultUnusedWarningDays: number
}

export interface AppData {
  version: 1
  items: Item[]
  events: ItemEvent[]
  settings: Settings
}
