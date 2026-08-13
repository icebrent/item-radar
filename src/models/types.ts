export type LifecycleType = 'consumable' | 'recurringActivity' | 'durable' | 'renewal'
export type IntervalUnit = 'day' | 'week' | 'month' | 'year'
export type ItemCategory = '家电' | '数码设备' | '日用品' | '耗材' | '工具' | '兴趣设备' | '其他'
export const LEGACY_CATEGORY: ItemCategory = '其他'

export interface ConsumableRules { kind: 'consumable'; cycleValue: number; cycleUnit: Exclude<IntervalUnit, 'year'>; remindBeforeDays: number }
export interface RecurringActivityRules { kind: 'recurringActivity'; cycleValue: number; cycleUnit: IntervalUnit; remindBeforeDays: number }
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
  isBuiltIn: true
}

export interface LifecycleState {
  expiryDate?: string
  autoRenew?: boolean
  model?: string
  warrantyEndsAt?: string
  lastActionAt?: string
}

export interface Item {
  id: string
  name: string
  currency: string
  /** @deprecated schema v4 compatibility field only; current product logic must not use it. */
  category: ItemCategory
  templateId: string
  lifecycleType: LifecycleType
  rules: LifecycleRules
  unit?: string
  purchaseDate?: string
  purchasePrice?: number
  notes?: string
  lifecycleState?: LifecycleState
  createdAt: string
  updatedAt: string
}

export type EventType = 'maintenance' | 'purchased' | 'restock' | 'completed' | 'renewed' | 'usage'
export interface ItemEvent {
  id: string
  itemId: string
  type: EventType
  date: string
  createdAt: string
  updatedAt: string
  description: string
  metadata?: Record<string, unknown>
}

export type Severity = 'overdue' | 'soon' | 'cycleDue' | 'cycleSoon' | 'check' | 'normal'
export interface ItemStatus {
  id: string
  itemId: string
  type: LifecycleType
  severity: Severity
  title: string
  reason: string
  detailOnly?: boolean
}

export interface AppData { schemaVersion: 4; items: Item[]; events: ItemEvent[]; templates: ObjectTemplate[] }

export interface LifecycleRecordInput {
  date: string
  cost?: number
  notes?: string
  quantity?: number
  serviceProvider?: string
  expiryDate?: string
  autoRenew?: boolean
  action?: 'usage' | 'maintenance'
}

export interface CreateItemInput {
  name: string
  currency: string
  template: ObjectTemplate
  rules: LifecycleRules
  unit?: string
  purchaseDate?: string
  purchasePrice?: number
  notes?: string
  model?: string
  warrantyEndsAt?: string
  initialRecord: LifecycleRecordInput
}
