import type { IntervalUnit, LifecycleRules, LifecycleType, ObjectTemplate } from './types'

export const lifecycleTypes: Record<LifecycleType, { name: string; description: string; examples: string; dateLabel: string }> = {
  consumable: { name: '定期消耗品', description: '会持续消耗，并需要定期补货的东西。', examples: '例如：卫生纸、猫粮、猫砂、洗衣液、咖啡豆', dateLabel: '本次补货日期' },
  recurringActivity: { name: '周期活动', description: '需要隔一段时间再次完成，但通常没有固定日期的活动。', examples: '例如：理发、洗车、换轮胎、牙科检查', dateLabel: '本次完成日期' },
  durable: { name: '长期持有物', description: '长期使用、价格较高，并可能涉及保修、维护或换新的物品。', examples: '例如：家电、手机、电脑、相机、游戏机', dateLabel: '购买日期' },
  renewal: { name: '定期到期事项', description: '具有明确到期日，并需要续期、更新或重新办理的事项。', examples: '例如：车辆年检、驾照、护照、保险、会员资格', dateLabel: '本次办理或续期日期' },
}

export const lifecycleOrder = Object.keys(lifecycleTypes) as LifecycleType[]
export function defaultRules(type: LifecycleType): LifecycleRules {
  if (type === 'consumable') return { kind: type, cycleValue: 30, cycleUnit: 'day', minimumStock: 1, remindBeforeDays: 5, stockUnit: '份' }
  if (type === 'recurringActivity') return { kind: type, cycleValue: 30, cycleUnit: 'day', remindBeforeDays: 7, allowSnooze: true }
  if (type === 'durable') return { kind: type, usageMode: 'continuous', expectedLifeValue: 5, expectedLifeUnit: 'year', replacementRemindMonths: 6, trackMaintenance: false, maintenanceCycleValue: 6, maintenanceCycleUnit: 'month', trackUsage: false, unusedWarningDays: 60, valueMode: 'ownershipDays' }
  return { kind: type, remindBeforeDays: 30, recurring: true, renewalCycleValue: 1, renewalCycleUnit: 'year', autoRenew: false }
}

const builtIns: [string, string, LifecycleType][] = [
  ['builtin-tissue', '卫生纸', 'consumable'], ['builtin-cat-food', '猫粮', 'consumable'],
  ['builtin-haircut', '理发', 'recurringActivity'], ['builtin-car-wash', '洗车', 'recurringActivity'],
  ['builtin-appliance', '家电', 'durable'], ['builtin-digital', '数码用品', 'durable'],
  ['builtin-vehicle-inspection', '车辆年检', 'renewal'], ['builtin-membership', '会员续期', 'renewal'],
]
export function builtInTemplates(stamp = new Date().toISOString()): ObjectTemplate[] {
  return builtIns.map(([id, name, lifecycleType]) => ({ id, name, lifecycleType, defaultRules: defaultRules(lifecycleType), createdAt: stamp, updatedAt: stamp, isBuiltIn: true, isSystemExample: true }))
}

export const unitText = (unit: IntervalUnit) => ({ day: '天', week: '周', month: '月', year: '年' }[unit])
export function ruleSummary(rules: LifecycleRules) {
  if (rules.kind === 'consumable') return `预计每${rules.cycleValue}${unitText(rules.cycleUnit)}补货 · 最低库存${rules.minimumStock}${rules.stockUnit} · 提前${rules.remindBeforeDays}天提醒`
  if (rules.kind === 'recurringActivity') return `建议每${rules.cycleValue}${unitText(rules.cycleUnit)}完成 · 提前${rules.remindBeforeDays}天提醒${rules.allowSnooze ? ' · 可稍后提醒' : ''}`
  if (rules.kind === 'durable') return `预计寿命${rules.expectedLifeValue}${unitText(rules.expectedLifeUnit)} · ${rules.trackMaintenance ? `维护周期${rules.maintenanceCycleValue}${unitText(rules.maintenanceCycleUnit)}` : '未启用维护'} · ${rules.valueMode === 'ownershipDays' ? '按持有天数计价' : '按使用次数计价'}`
  return `提前${rules.remindBeforeDays}天提醒 · ${rules.recurring ? `每${rules.renewalCycleValue}${unitText(rules.renewalCycleUnit)}续期` : '不循环'} · ${rules.autoRenew ? '自动续期' : '手动续期'}`
}
