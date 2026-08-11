import type { LifecycleRecordInput, LifecycleRules } from '../models/types'

export const optionalNumber = (value: string) => value.trim() === '' ? undefined : Number(value)
export function validateRecord(input: { date: string; quantity: string; cost: string; expiryDate: string }, requiresExpiry: boolean): string {
  if (!input.date) return '请选择本次日期'
  const quantity = optionalNumber(input.quantity); if (quantity !== undefined && (!(quantity > 0) || !Number.isFinite(quantity))) return '补货数量必须大于 0，或留空'
  if (requiresExpiry && !input.expiryDate) return '请填写新的到期日期'
  const cost = optionalNumber(input.cost); if (cost !== undefined && (!(cost >= 0) || !Number.isFinite(cost))) return '费用不能小于 0'
  return ''
}
export function recordInput(form: { date: string; quantity: string; cost: string; notes: string; serviceProvider: string; expiryDate: string; autoRenew: boolean; action: 'usage' | 'maintenance' }): LifecycleRecordInput { return { date: form.date, quantity: optionalNumber(form.quantity), cost: optionalNumber(form.cost), notes: form.notes.trim() || undefined, serviceProvider: form.serviceProvider.trim() || undefined, expiryDate: form.expiryDate || undefined, autoRenew: form.autoRenew, action: form.action } }
export function validateRules(rules: LifecycleRules): string {
  if (rules.kind === 'consumable' || rules.kind === 'recurringActivity') { if (rules.remindBeforeDays < 0 || !Number.isFinite(rules.remindBeforeDays)) return '提前提醒天数必须是有效的非负数'; return rules.cycleValue > 0 && Number.isFinite(rules.cycleValue) ? '' : '建议周期必须大于 0' }
  if (rules.kind === 'renewal') { if (rules.remindBeforeDays < 0 || !Number.isFinite(rules.remindBeforeDays)) return '提前提醒天数必须是有效的非负数'; return !rules.recurring || (rules.renewalCycleValue > 0 && Number.isFinite(rules.renewalCycleValue)) ? '' : '续期周期必须大于 0' }
  if (!(rules.expectedLifeValue > 0) || !Number.isFinite(rules.expectedLifeValue)) return '预计使用寿命必须大于 0'
  if (rules.replacementRemindMonths < 0 || !Number.isFinite(rules.replacementRemindMonths)) return '提前换新提醒必须是有效的非负数'
  if (rules.trackMaintenance && (!(rules.maintenanceCycleValue > 0) || !Number.isFinite(rules.maintenanceCycleValue))) return '维护周期必须大于 0'
  if (rules.trackUsage && (!(rules.unusedWarningDays > 0) || !Number.isFinite(rules.unusedWarningDays))) return '未使用提醒天数必须大于 0'
  return ''
}
