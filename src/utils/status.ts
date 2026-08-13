import type { Item, ItemEvent, ItemStatus, LifecycleRules, Severity } from '../models/types'
import { addInterval, daysBetween, daysFor, daysUntil, today } from './date'
import { sortEvents } from './events'

export const severityRank: Record<Severity, number> = { overdue: 6, soon: 5, cycleDue: 4, cycleSoon: 3, check: 2, normal: 1 }
export const severityLabel: Record<Severity, string> = { overdue: '已到期', soon: '即将到期', cycleDue: '超过建议周期', cycleSoon: '接近建议周期', check: '值得检查', normal: '正常' }
const status = (item: Item, severity: Severity, title: string, reason: string, detailOnly = false): ItemStatus => ({ id: `${item.id}-${severity}-${title}`, itemId: item.id, type: item.lifecycleType, severity, title, reason, detailOnly })

const relevantTypes: Record<Item['lifecycleType'], ItemEvent['type'][]> = {
  consumable: ['restock'], recurringActivity: ['completed'], durable: ['usage', 'maintenance'], renewal: ['renewed'],
}

export function lifecycleAnalysis(item: Item, events: ItemEvent[]) {
  const relevant = events.filter(event => event.itemId === item.id && relevantTypes[item.lifecycleType].includes(event.type)).sort(sortEvents)
  const intervals = relevant.slice(1).map((event, index) => Math.abs(daysBetween(relevant[index].date, event.date))).filter(value => value > 0)
  const costs = relevant.flatMap(event => typeof event.metadata?.cost === 'number' ? [event.metadata.cost] : [])
  const quantities = relevant.flatMap(event => typeof event.metadata?.quantity === 'number' && event.metadata.quantity > 0 ? [event.metadata.quantity] : [])
  return {
    events: relevant,
    latestInterval: intervals.at(-1),
    averageInterval: intervals.length ? intervals.reduce((sum, value) => sum + value, 0) / intervals.length : undefined,
    latestCost: costs.at(-1),
    averageCost: costs.length ? costs.reduce((sum, value) => sum + value, 0) / costs.length : undefined,
    averageQuantity: quantities.length ? quantities.reduce((sum, value) => sum + value, 0) / quantities.length : undefined,
    quantitySamples: quantities.length,
    usageCount: events.filter(event => event.itemId === item.id && event.type === 'usage').length,
    lastMaintenance: events.filter(event => event.itemId === item.id && event.type === 'maintenance').sort(sortEvents).at(-1)?.date,
    expiryDates: relevant.flatMap(event => typeof event.metadata?.expiryDate === 'string' ? [event.metadata.expiryDate] : []),
  }
}

function cycleReference(item: Item, events: ItemEvent[]) {
  const average = lifecycleAnalysis(item, events).averageInterval
  return average === undefined ? `设置周期 ${item.rules.kind === 'consumable' || item.rules.kind === 'recurringActivity' ? daysFor(item.rules.cycleValue, item.rules.cycleUnit) : 0} 天` : `平均周期 ${Math.round(average)} 天`
}

export function getItemStatuses(item: Item, events: ItemEvent[]): ItemStatus[] {
  const rules = item.rules
  if (rules.kind === 'consumable' || rules.kind === 'recurringActivity') {
    const relevant = events.filter(event => event.itemId === item.id && relevantTypes[item.lifecycleType].includes(event.type)).sort(sortEvents)
    const last = relevant.at(-1)?.date
    if (!last) return [status(item, 'normal', '等待首次记录', '添加一次活动记录后开始计算周期。')]
    const elapsed = Math.max(0, daysBetween(last)); const cycleDays = daysFor(rules.cycleValue, rules.cycleUnit); const reference = cycleReference(item, events)
    const noun = rules.kind === 'consumable' ? '补货' : '完成'
    if (elapsed >= cycleDays) return [status(item, 'cycleDue', `已超过建议${noun}周期`, `距离上次${noun}已过 ${elapsed} 天（${reference}）。`)]
    if (elapsed >= Math.max(0, cycleDays - rules.remindBeforeDays)) return [status(item, 'cycleSoon', `接近建议${noun}周期`, `距离上次${noun}已过 ${elapsed} 天（${reference}）。`)]
    return [status(item, 'normal', '周期正常', `距离上次${noun}已过 ${elapsed} 天（${reference}）。`)]
  }
  if (rules.kind === 'renewal') {
    const expiry = item.lifecycleState?.expiryDate
    if (!expiry) return [status(item, 'check', '尚未设置到期日', '请补充当前到期日期。')]
    const left = daysUntil(expiry)
    if (left < 0) return [status(item, 'overdue', '已到期', `已超过到期日 ${Math.abs(left)} 天。`)]
    if (left <= rules.remindBeforeDays) return [status(item, 'soon', item.lifecycleState?.autoRenew ? '即将自动续期' : '即将到期', `距离到期日还有 ${left} 天。`)]
    return [status(item, 'normal', '有效期正常', `距离到期日还有 ${left} 天。`)]
  }

  const result: ItemStatus[] = []
  if (item.lifecycleState?.warrantyEndsAt) {
    const left = daysUntil(item.lifecycleState.warrantyEndsAt)
    if (left < 0) result.push(status(item, 'overdue', '保修已结束', `保修已结束 ${Math.abs(left)} 天。`, true))
    else if (left <= 30) result.push(status(item, 'soon', '保修即将结束', `距离保修结束还有 ${left} 天。`, true))
  }
  const held = item.purchaseDate ? daysBetween(item.purchaseDate) : 0; const lifeDays = daysFor(rules.expectedLifeValue, rules.expectedLifeUnit)
  if (held > lifeDays) result.push(status(item, 'check', '已超过预计寿命', `已超过预计寿命 ${held - lifeDays} 天。`))
  else if (held >= lifeDays - rules.replacementRemindMonths * 30) result.push(status(item, 'check', '接近预计寿命', `距离预计寿命约还有 ${Math.max(0, lifeDays - held)} 天。`))
  if (rules.trackUsage) {
    const lastUsage = events.filter(event => event.itemId === item.id && event.type === 'usage').sort(sortEvents).at(-1)?.date
    if (lastUsage && daysBetween(lastUsage) > rules.unusedWarningDays) result.push(status(item, 'check', '较久未记录使用', `距离上次使用已过 ${daysBetween(lastUsage)} 天。`))
  }
  return result.length ? result.sort((a, b) => severityRank[b.severity] - severityRank[a.severity]) : [status(item, 'normal', '正常使用', '目前没有需要关注的事项。')]
}

export const actionableStatuses = (item: Item, events: ItemEvent[], surface: 'radar' | 'list' | 'detail' = 'radar') => getItemStatuses(item, events).filter(value => severityRank[value.severity] >= severityRank.check && (surface === 'detail' || !value.detailOnly))
export const mainStatus = (item: Item, events: ItemEvent[], surface: 'list' | 'detail' = 'list') => getItemStatuses(item, events).filter(value => surface === 'detail' || !value.detailOnly)[0]
export const heldDays = (item: Item) => item.purchaseDate ? Math.max(1, daysBetween(item.purchaseDate)) : 0
export const usageCount = (item: Item, events: ItemEvent[]) => events.filter(event => event.itemId === item.id && event.type === 'usage').length
export const averageCost = (item: Item, mode: 'ownershipDays' | 'usageCount', events: ItemEvent[]) => { if (!item.purchasePrice) return undefined; const divisor = mode === 'ownershipDays' ? heldDays(item) : usageCount(item, events); return divisor > 0 ? item.purchasePrice / divisor : undefined }

export function cycleRecommendation(item: Item, events: ItemEvent[], rules: LifecycleRules) {
  if (rules.kind !== 'consumable' && rules.kind !== 'recurringActivity') return undefined
  const relevant = lifecycleAnalysis(item, events).events.slice(-6); if (relevant.length < 4) return undefined
  const intervals = relevant.slice(1).map((event, index) => Math.abs(daysBetween(relevant[index].date, event.date))).filter(value => value > 0).slice(-5); if (intervals.length < 3) return undefined
  const averageDays = Math.round(intervals.reduce((sum, value) => sum + value, 0) / intervals.length); const current = daysFor(rules.cycleValue, rules.cycleUnit); const spread = Math.max(...intervals) - Math.min(...intervals); const stable = spread / averageDays <= .5; const differs = Math.abs(averageDays - current) / current > .1
  return { averageDays, sampleCount: intervals.length, suggested: stable && differs, stable }
}
export const isToday = (value: string) => value.slice(0, 10) === today()
