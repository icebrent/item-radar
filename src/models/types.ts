export type LifecycleType = 'consumable' | 'recurringActivity' | 'durable' | 'renewal'
export type IntervalUnit = 'day' | 'week' | 'month' | 'year'
export type ItemCategory = '家电' | '数码设备' | '日用品' | '耗材' | '工具' | '兴趣设备' | '其他'
export type ArchiveReason = '已停用' | '已出售' | '已送人' | '已丢弃' | '已被替换'

export interface ConsumableRules { kind: 'consumable'; cycleValue: number; cycleUnit: Exclude<IntervalUnit, 'year'>; minimumStock: number; remindBeforeDays: number; stockUnit: string }
export interface RecurringActivityRules { kind: 'recurringActivity'; cycleValue: number; cycleUnit: IntervalUnit; remindBeforeDays: number; allowSnooze: boolean }
export interface DurableRules { kind: 'durable'; usageMode: 'continuous' | 'active'; expectedLifeValue: number; expectedLifeUnit: 'month' | 'year'; replacementRemindMonths: number; trackMaintenance: boolean; maintenanceCycleValue: number; maintenanceCycleUnit: IntervalUnit; trackUsage: boolean; unusedWarningDays: number; valueMode: 'ownershipDays' | 'usageCount' }
export interface RenewalRules { kind: 'renewal'; remindBeforeDays: number; recurring: boolean; renewalCycleValue: number; renewalCycleUnit: IntervalUnit; autoRenew: boolean }
export type LifecycleRules = ConsumableRules | RecurringActivityRules | DurableRules | RenewalRules

export interface ObjectTemplate {
  id: string
  name: string
  lifecycleType: LifecycleType
  defaultRules: LifecycleRules
  createdAt: string
  updatedAt: string
  isBuiltIn: boolean
  isSystemExample?: boolean
  archivedAt?: string
}

export interface MaintenanceTracker { id: string; type: 'maintenance'; name: string; intervalValue: number; intervalUnit: IntervalUnit; lastCompletedAt: string; remindBeforeDays: number }
export interface ConsumableTracker { id: string; type: 'consumable'; name: string; expectedLifeValue: number; expectedLifeUnit: IntervalUnit; startedAt: string; spareCount: number; minimumSpareCount: number }
export interface WarrantyTracker { id: string; type: 'warranty'; returnEndsAt?: string; warrantyEndsAt?: string; remindBeforeDays: number }
export interface UsageTracker { id: string; type: 'usage'; usageCount: number; lastUsedAt?: string; unusedWarningDays: number }
export interface ValueTracker { id: string; type: 'value'; mode: 'ownershipDays' | 'usageCount' }
export interface ReplacementTracker { id: string; type: 'replacement'; expectedLifeValue: number; expectedLifeUnit: 'month' | 'year'; remindBeforeValue: number }
export type Tracker = MaintenanceTracker | ConsumableTracker | WarrantyTracker | UsageTracker | ValueTracker | ReplacementTracker

export interface LifecycleState {
  stockQuantity?: number
  stockUnit?: string
  expiryDate?: string
  autoRenew?: boolean
  model?: string
  location?: string
  serviceProvider?: string
  warrantyEndsAt?: string
  snoozedUntil?: string
  lastActionAt?: string
}

export interface Item {
  id: string; name: string; category: ItemCategory; templateId?: string; lifecycleType: LifecycleType
  purchaseDate?: string; purchasePrice?: number; notes?: string; lifecycleState?: LifecycleState
  createdAt: string; updatedAt: string; archivedAt?: string; archiveReason?: ArchiveReason; trackers: Tracker[]
}

export type EventType = 'created' | 'maintenance' | 'replacement' | 'restock' | 'stockAdjusted' | 'completed' | 'renewed' | 'usage' | 'edited' | 'archived' | 'restored'
export interface ItemEvent { id: string; itemId: string; templateId?: string; trackerId?: string; type: EventType; occurredAt: string; description: string; metadata?: Record<string, unknown> }
export type Severity = 'overdue' | 'urgent' | 'soon' | 'check' | 'normal' | 'completed'
export interface ItemStatus { id: string; itemId: string; trackerId?: string; type: Tracker['type'] | LifecycleType | 'completed'; severity: Severity; title: string; reason: string; suggestedAction: string }
export interface Settings { defaultRemindBeforeDays: number; defaultUnusedWarningDays: number }
export interface AppData { schemaVersion: 2; items: Item[]; events: ItemEvent[]; templates: ObjectTemplate[]; settings: Settings; migrationError?: string }

export interface LifecycleRecordInput {
  date: string; cost?: number; notes?: string; quantity?: number; stockUnit?: string; currentStock?: number
  serviceProvider?: string; expiryDate?: string; autoRenew?: boolean; purchasePrice?: number
  warrantyEndsAt?: string; model?: string; location?: string; action?: 'record' | 'usage' | 'maintenance'
}
