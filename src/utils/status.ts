import type { ConsumableTracker, Item, ItemEvent, ItemStatus, LifecycleRules, MaintenanceTracker, ObjectTemplate, Severity, Tracker, WarrantyTracker } from '../models/types'
import { addInterval, daysBetween, daysFor, daysUntil, today } from './date'

export const severityRank: Record<Severity, number> = { overdue: 6, urgent: 5, soon: 4, check: 3, normal: 1, completed: 0 }
export const severityLabel: Record<Severity, string> = { overdue: '已逾期', urgent: '需要立即处理', soon: '近期需要处理', check: '值得检查', normal: '正常', completed: '已完成' }
const status = (item: Item, tracker: Tracker | undefined, severity: Severity, title: string, reason: string, suggestedAction: string): ItemStatus => ({ id: `${item.id}-${tracker?.id ?? item.lifecycleType}-${title}`, itemId: item.id, trackerId: tracker?.id, type: tracker?.type ?? item.lifecycleType, severity, title, reason, suggestedAction })

function lifecycleStatus(item: Item, template: ObjectTemplate): ItemStatus[] {
  const rules = template.defaultRules; const last = item.lifecycleState?.lastActionAt ?? item.purchaseDate ?? item.createdAt.slice(0, 10)
  if (rules.kind === 'consumable') {
    const due = addInterval(last, rules.cycleValue, rules.cycleUnit); const left = daysUntil(due); const stock = item.lifecycleState?.stockQuantity
    if (stock !== undefined && stock < rules.minimumStock) return [status(item, undefined, 'urgent', '库存不足', `当前库存 ${stock}${item.lifecycleState?.stockUnit ?? rules.stockUnit}，低于安全库存 ${rules.minimumStock}${rules.stockUnit}。`, '已补货')]
    if (left < 0) return [status(item, undefined, 'urgent', '可能需要补货', `预计补货日已超过 ${Math.abs(left)} 天。`, '已补货')]
    if (left <= rules.remindBeforeDays) return [status(item, undefined, 'soon', '近期需要补货', `距离预计补货日还有 ${left} 天。`, '已补货')]
    return [status(item, undefined, 'normal', '库存与补货周期正常', `距离预计补货日还有 ${left} 天。`, '查看详情')]
  }
  if (rules.kind === 'recurringActivity') {
    if (item.lifecycleState?.snoozedUntil && daysUntil(item.lifecycleState.snoozedUntil) >= 0) return [status(item, undefined, 'normal', '已稍后提醒', `将在 ${item.lifecycleState.snoozedUntil} 再次提醒。`, '查看详情')]
    const due = addInterval(last, rules.cycleValue, rules.cycleUnit); const left = daysUntil(due)
    if (left < 0) return [status(item, undefined, 'overdue', '建议再次完成', `已超过建议日期 ${Math.abs(left)} 天。`, '已完成')]
    if (left <= rules.remindBeforeDays) return [status(item, undefined, 'soon', '近期建议完成', `距离下次建议日期还有 ${left} 天。`, '已完成')]
    return [status(item, undefined, 'normal', '周期正常', `距离下次建议日期还有 ${left} 天。`, '查看详情')]
  }
  if (rules.kind === 'renewal') {
    const expiry = item.lifecycleState?.expiryDate; if (!expiry) return [status(item, undefined, 'check', '尚未设置到期日', '请补充当前到期日期。', '查看详情')]
    const left = daysUntil(expiry); if (left < 0) return [status(item, undefined, 'overdue', '已过期', `已超过到期日 ${Math.abs(left)} 天。`, '已续期')]
    if (left <= rules.remindBeforeDays) return [status(item, undefined, 'soon', item.lifecycleState?.autoRenew ? '即将自动续期' : '即将到期', `距离到期日还有 ${left} 天。`, '已续期')]
    return [status(item, undefined, 'normal', '有效期正常', `距离到期日还有 ${left} 天。`, '查看详情')]
  }
  const result: ItemStatus[] = []; const held = item.purchaseDate ? daysBetween(item.purchaseDate) : 0; const lifeDays = daysFor(rules.expectedLifeValue, rules.expectedLifeUnit)
  if (item.lifecycleState?.warrantyEndsAt) { const left = daysUntil(item.lifecycleState.warrantyEndsAt); if (left >= 0 && left <= 30) result.push(status(item, undefined, 'soon', '保修即将结束', `距离保修结束还有 ${left} 天。`, '查看详情')) }
  if (held > lifeDays) result.push(status(item, undefined, 'check', '已超过预计寿命', `已超过预计寿命 ${held - lifeDays} 天。`, '查看详情'))
  else if (held >= lifeDays - rules.replacementRemindMonths * 30) result.push(status(item, undefined, 'check', '接近预计寿命', `距离预计寿命约还有 ${Math.max(0, lifeDays - held)} 天。`, '查看详情'))
  if (rules.trackUsage && item.lifecycleState?.lastActionAt && daysBetween(item.lifecycleState.lastActionAt) > rules.unusedWarningDays) result.push(status(item, undefined, 'check', '很久未使用', `已经 ${daysBetween(item.lifecycleState.lastActionAt)} 天没有使用。`, '使用一次'))
  return result.length ? result : [status(item, undefined, 'normal', '正常使用', '目前没有需要处理的事项。', rules.trackUsage ? '使用一次' : '查看详情')]
}

function maintenance(item: Item, t: MaintenanceTracker) { const next = addInterval(t.lastCompletedAt, t.intervalValue, t.intervalUnit); const left = daysUntil(next); return left < 0 ? status(item, t, 'overdue', `${t.name}已逾期`, `已逾期 ${Math.abs(left)} 天。`, '已完成') : left <= t.remindBeforeDays ? status(item, t, 'soon', `近期需要${t.name}`, `还有 ${left} 天。`, '已完成') : status(item, t, 'normal', `${t.name}正常`, `还有 ${left} 天。`, '查看详情') }
function consumable(item: Item, t: ConsumableTracker) { const progress = daysBetween(t.startedAt) / Math.max(1, daysFor(t.expectedLifeValue, t.expectedLifeUnit)); if (t.spareCount < t.minimumSpareCount) return [status(item, t, 'soon', `${t.name}备用不足`, `备用数量 ${t.spareCount}。`, '已补货')]; return [progress >= 1 ? status(item, t, 'urgent', `${t.name}可能已经用完`, '预计使用周期已达到。', '已更换') : status(item, t, 'normal', `${t.name}余量正常`, `预计剩余 ${Math.max(0, Math.round((1 - progress) * 100))}%。`, '查看详情')] }
function deadline(item: Item, t: WarrantyTracker, value: string, label: string) { const left = daysUntil(value); return left < 0 ? status(item, t, 'overdue', `${label}已过期`, `${label}已结束。`, '查看详情') : left <= t.remindBeforeDays ? status(item, t, 'soon', `${label}即将到期`, `还有 ${left} 天。`, '查看详情') : status(item, t, 'normal', `${label}有效`, `还有 ${left} 天。`, '查看详情') }

export function getItemStatuses(item: Item, template?: ObjectTemplate): ItemStatus[] {
  if (template) return lifecycleStatus(item, template).sort((a, b) => severityRank[b.severity] - severityRank[a.severity])
  const all: ItemStatus[] = []
  for (const t of item.trackers) { if (t.type === 'maintenance') all.push(maintenance(item, t)); if (t.type === 'consumable') all.push(...consumable(item, t)); if (t.type === 'warranty') { if (t.returnEndsAt) all.push(deadline(item, t, t.returnEndsAt, '退货期限')); if (t.warrantyEndsAt) all.push(deadline(item, t, t.warrantyEndsAt, '保修期限')) } }
  return all.sort((a, b) => severityRank[b.severity] - severityRank[a.severity])
}
export const actionableStatuses = (item: Item, template?: ObjectTemplate) => getItemStatuses(item, template).filter(s => severityRank[s.severity] >= severityRank.check)
export const mainStatus = (item: Item, template?: ObjectTemplate) => getItemStatuses(item, template)[0]
export const consumableProgress = (t: ConsumableTracker) => Math.min(100, Math.max(0, Math.round(daysBetween(t.startedAt) / daysFor(t.expectedLifeValue, t.expectedLifeUnit) * 100)))
export const nextMaintenanceDate = (t: MaintenanceTracker) => addInterval(t.lastCompletedAt, t.intervalValue, t.intervalUnit)
export const warrantyText = (value?: string) => value ? daysUntil(value) < 0 ? '已过期' : `还有 ${daysUntil(value)} 天` : '未设置'
export const heldDays = (item: Item) => item.purchaseDate ? Math.max(1, daysBetween(item.purchaseDate)) : 0
export const usageTracker = (item: Item) => item.trackers.find(t => t.type === 'usage')
export const usageCount = (item: Item, events?: ItemEvent[]) => events ? events.filter(e => e.itemId === item.id && e.type === 'usage').length + (usageTracker(item)?.usageCount ?? 0) : usageTracker(item)?.usageCount ?? 0
export const averageCost = (item: Item, mode: 'ownershipDays' | 'usageCount', events?: ItemEvent[]) => { if (!item.purchasePrice) return undefined; const divisor = mode === 'ownershipDays' ? heldDays(item) : usageCount(item, events); return divisor > 0 ? item.purchasePrice / divisor : undefined }

const relevantTypes = { consumable: ['restock'], recurringActivity: ['completed', 'maintenance'], durable: ['usage', 'maintenance'], renewal: ['renewed'] } as const
export function lifecycleAnalysis(item: Item, events: ItemEvent[]) {
  const relevant = events.filter(e => e.itemId === item.id && (relevantTypes[item.lifecycleType] as readonly string[]).includes(e.type)).sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))
  const intervals = relevant.slice(1).map((e, i) => Math.abs(daysBetween(relevant[i].occurredAt, e.occurredAt))).filter(v => v > 0); const costs = relevant.map(e => typeof e.metadata?.cost === 'number' ? e.metadata.cost : undefined).filter((v): v is number => v !== undefined)
  return { events: relevant, latestInterval: intervals.at(-1), averageInterval: intervals.length >= 1 && relevant.length >= 2 ? Math.round(intervals.reduce((a, b) => a + b, 0) / intervals.length) : undefined, latestCost: costs.at(-1), averageCost: costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : undefined, usageCount: events.filter(e => e.itemId === item.id && e.type === 'usage').length, lastMaintenance: events.filter(e => e.itemId === item.id && e.type === 'maintenance').sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0]?.occurredAt, expiryDates: relevant.map(e => typeof e.metadata?.expiryDate === 'string' ? e.metadata.expiryDate : undefined).filter((v): v is string => !!v) }
}
export function cycleRecommendation(item: Item, events: ItemEvent[], rules: LifecycleRules) {
  if (rules.kind !== 'consumable' && rules.kind !== 'recurringActivity') return undefined
  const analysis = lifecycleAnalysis(item, events); const relevant = analysis.events.slice(-6); if (relevant.length < 4) return undefined
  const intervals = relevant.slice(1).map((e, i) => Math.abs(daysBetween(relevant[i].occurredAt, e.occurredAt))).filter(v => v > 0).slice(-5); if (intervals.length < 3) return undefined
  const average = Math.round(intervals.reduce((a, b) => a + b, 0) / intervals.length); const current = daysFor(rules.cycleValue, rules.cycleUnit); const spread = Math.max(...intervals) - Math.min(...intervals); const stable = spread / average <= .5; const differs = Math.abs(average - current) / current > .1
  return { averageDays: average, sampleCount: intervals.length, suggested: stable && differs, stable }
}
export const isToday = (value: string) => value.slice(0, 10) === today()
