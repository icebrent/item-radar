import type { IntervalUnit, LifecycleRules, LifecycleType, ObjectTemplate } from './types'

export const lifecycleTypes: Record<LifecycleType, { name: string; description: string; examples: string; dateLabel: string }> = {
  consumable: { name: '需要补货', description: '会慢慢用完，需要隔一段时间补充。', examples: '例如：卫生纸、猫粮、猫砂、洗衣液、咖啡豆', dateLabel: '本次补货日期' },
  recurringActivity: { name: '定期要做', description: '需要隔一段时间再做一次，但不一定有固定日期。', examples: '例如：理发、洗车、换轮胎、牙科检查', dateLabel: '本次完成日期' },
  durable: { name: '长期使用', description: '会长期持有，可以记录购买、保修、维护和使用情况。', examples: '例如：家电、手机、电脑、相机、游戏机', dateLabel: '购买日期' },
  renewal: { name: '到期要办', description: '有明确到期时间，需要续期、更新或重新办理。', examples: '例如：车辆年检、驾照、护照、保险、会员资格', dateLabel: '本次办理或续期日期' },
}
export const lifecycleOrder: LifecycleType[] = ['consumable', 'recurringActivity', 'durable', 'renewal']
export const lifecycleIconName: Record<LifecycleType, 'shopping-bag' | 'repeat-2' | 'package' | 'calendar-clock'> = { consumable: 'shopping-bag', recurringActivity: 'repeat-2', durable: 'package', renewal: 'calendar-clock' }
export const lifecycleIconPath: Record<LifecycleType, string> = {
  consumable: '/assets/lifecycle/shopping-bag.png',
  recurringActivity: '/assets/lifecycle/repeat-2.png',
  durable: '/assets/lifecycle/package.png',
  renewal: '/assets/lifecycle/calendar-clock.png',
}
export const lifecycleOptions = lifecycleOrder.map(value => ({ value, label: lifecycleTypes[value].name }))
export function defaultRules(type: LifecycleType): LifecycleRules {
  if (type === 'consumable') return { kind: type, cycleValue: 30, cycleUnit: 'day', remindBeforeDays: 5 }
  if (type === 'recurringActivity') return { kind: type, cycleValue: 30, cycleUnit: 'day', remindBeforeDays: 7 }
  if (type === 'durable') return { kind: type, usageMode: 'continuous', expectedLifeValue: 5, expectedLifeUnit: 'year', replacementRemindMonths: 6, trackMaintenance: false, maintenanceCycleValue: 6, maintenanceCycleUnit: 'month', trackUsage: false, unusedWarningDays: 60, valueMode: 'ownershipDays' }
  return { kind: type, remindBeforeDays: 30, recurring: true, renewalCycleValue: 1, renewalCycleUnit: 'year', autoRenew: false }
}
const builtIns: [string, LifecycleType][] = [['template-consumable', 'consumable'], ['template-recurring', 'recurringActivity'], ['template-durable', 'durable'], ['template-renewal', 'renewal']]
export function builtInTemplates(stamp = new Date().toISOString()): ObjectTemplate[] { return builtIns.map(([id, lifecycleType]) => ({ id, name: `${lifecycleTypes[lifecycleType].name}模板`, lifecycleType, defaultRules: defaultRules(lifecycleType), createdAt: stamp, updatedAt: stamp, isBuiltIn: true })) }
export const unitText = (unit: IntervalUnit) => ({ day: '天', week: '周', month: '月', year: '年' }[unit])
export function ruleSummary(rules: LifecycleRules) {
  if (rules.kind === 'consumable') return `建议每${rules.cycleValue}${unitText(rules.cycleUnit)}补货 · 提前${rules.remindBeforeDays}天提示`
  if (rules.kind === 'recurringActivity') return `建议每${rules.cycleValue}${unitText(rules.cycleUnit)}完成 · 提前${rules.remindBeforeDays}天提示`
  if (rules.kind === 'durable') return `预计使用${rules.expectedLifeValue}${unitText(rules.expectedLifeUnit)} · ${rules.trackMaintenance ? `每${rules.maintenanceCycleValue}${unitText(rules.maintenanceCycleUnit)}提醒维护` : '未开启维护提醒'} · ${rules.valueMode === 'ownershipDays' ? '按持有天数计算成本' : '按使用次数计算成本'}`
  return `提前${rules.remindBeforeDays}天提醒 · ${rules.recurring ? `每${rules.renewalCycleValue}${unitText(rules.renewalCycleUnit)}续期` : '不循环'} · ${rules.autoRenew ? '自动续期' : '手动续期'}`
}
