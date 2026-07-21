import type { ConsumableTracker, Item, ItemStatus, MaintenanceTracker, Severity, Tracker, WarrantyTracker } from '../models/types'
import { addInterval, daysBetween, daysFor, daysUntil, today } from './date'

export const severityRank: Record<Severity, number> = { overdue: 6, urgent: 5, soon: 4, check: 3, normal: 1, completed: 0 }
export const severityLabel: Record<Severity, string> = { overdue: '已逾期', urgent: '需要立即处理', soon: '近期需要处理', check: '值得检查', normal: '正常', completed: '已完成' }

const status = (item: Item, tracker: Tracker, severity: Severity, title: string, reason: string, suggestedAction: string): ItemStatus => ({
  id: `${item.id}-${tracker.id}-${title}`, itemId: item.id, trackerId: tracker.id, type: tracker.type, severity, title, reason, suggestedAction,
})

function maintenance(item: Item, t: MaintenanceTracker): ItemStatus {
  const next = addInterval(t.lastCompletedAt, t.intervalValue, t.intervalUnit)
  const left = daysUntil(next)
  if (left < 0) return status(item, t, 'overdue', `${t.name}已逾期`, `原定于 ${next} 完成，已逾期 ${Math.abs(left)} 天。`, '已完成')
  if (left <= t.remindBeforeDays) return status(item, t, 'soon', `近期需要${t.name}`, `距离下次${t.name}还有 ${left} 天。`, '已完成')
  return status(item, t, 'normal', `${t.name}正常`, `距离下次${t.name}还有 ${left} 天。`, '查看详情')
}

function consumable(item: Item, t: ConsumableTracker): ItemStatus[] {
  const total = Math.max(1, daysFor(t.expectedLifeValue, t.expectedLifeUnit))
  const progress = Math.max(0, daysBetween(t.startedAt) / total)
  const remain = Math.max(0, Math.round((1 - progress) * 100))
  const result: ItemStatus[] = []
  if (progress >= 1) result.push(status(item, t, 'urgent', `${t.name}可能已经用完`, `预计使用周期已达到 100%，备用数量为 ${t.spareCount}。`, '已更换'))
  else if (progress >= .8 && t.spareCount === 0) result.push(status(item, t, 'urgent', `需要补货`, `${t.name}预计剩余 ${remain}%，家里没有备用。`, '已补货'))
  else if (progress >= .8) result.push(status(item, t, 'soon', `${t.name}即将更换`, `预计剩余 ${remain}%，现有备用 ${t.spareCount}。`, '已更换'))
  if (t.spareCount < t.minimumSpareCount && !result.some(s => s.title === '需要补货')) result.push(status(item, t, 'soon', `${t.name}备用不足`, `备用数量 ${t.spareCount}，低于最低数量 ${t.minimumSpareCount}。`, '已补货'))
  if (!result.length) result.push(status(item, t, 'normal', `${t.name}余量正常`, `预计剩余 ${remain}%，现有备用 ${t.spareCount}。`, '查看详情'))
  return result
}

function deadline(item: Item, t: WarrantyTracker, value: string, label: string): ItemStatus {
  const left = daysUntil(value)
  if (left < 0) return status(item, t, 'overdue', `${label}已过期`, `${label}已于 ${value} 结束。`, '查看详情')
  if (left <= t.remindBeforeDays) return status(item, t, 'soon', `${label}即将到期`, `距离${label}还有 ${left} 天。`, '查看详情')
  return status(item, t, 'normal', `${label}有效`, `距离${label}还有 ${left} 天。`, '查看详情')
}

export function getItemStatuses(item: Item): ItemStatus[] {
  const all: ItemStatus[] = []
  for (const t of item.trackers) {
    if (t.type === 'maintenance') all.push(maintenance(item, t))
    if (t.type === 'consumable') all.push(...consumable(item, t))
    if (t.type === 'warranty') {
      if (t.returnEndsAt) all.push(deadline(item, t, t.returnEndsAt, '退货期限'))
      if (t.warrantyEndsAt) all.push(deadline(item, t, t.warrantyEndsAt, '保修期限'))
    }
    if (t.type === 'usage' && t.lastUsedAt) {
      const idle = daysBetween(t.lastUsedAt)
      all.push(idle > t.unusedWarningDays
        ? status(item, t, 'check', '很久未使用', `已经 ${idle} 天没有使用，超过设置的 ${t.unusedWarningDays} 天。`, '使用一次')
        : status(item, t, 'normal', '近期有使用', `距离上次使用 ${idle} 天。`, '使用一次'))
    }
    if (t.type === 'replacement' && item.purchaseDate) {
      const end = addInterval(item.purchaseDate, t.expectedLifeValue, t.expectedLifeUnit)
      const left = daysUntil(end)
      const remindDays = t.expectedLifeUnit === 'year' ? t.remindBeforeValue * 365 : t.remindBeforeValue * 30
      if (left < 0) all.push(status(item, t, 'check', '建议考虑更换', `预计使用寿命已超过 ${Math.abs(left)} 天。`, '查看详情'))
      else if (left <= remindDays) all.push(status(item, t, 'check', '接近预计寿命', `距离预计寿命还有 ${left} 天。`, '查看详情'))
      else all.push(status(item, t, 'normal', '使用寿命正常', `距离预计寿命还有 ${left} 天。`, '查看详情'))
    }
  }
  return all.sort((a, b) => severityRank[b.severity] - severityRank[a.severity])
}

export const actionableStatuses = (item: Item) => getItemStatuses(item).filter(s => severityRank[s.severity] >= severityRank.check)
export const mainStatus = (item: Item) => getItemStatuses(item)[0]
export const consumableProgress = (t: ConsumableTracker) => Math.min(100, Math.max(0, Math.round(daysBetween(t.startedAt) / daysFor(t.expectedLifeValue, t.expectedLifeUnit) * 100)))
export const nextMaintenanceDate = (t: MaintenanceTracker) => addInterval(t.lastCompletedAt, t.intervalValue, t.intervalUnit)
export const warrantyText = (value?: string) => value ? daysUntil(value) < 0 ? '已过期' : `还有 ${daysUntil(value)} 天` : '未设置'
export const heldDays = (item: Item) => item.purchaseDate ? Math.max(1, daysBetween(item.purchaseDate)) : 0
export const usageTracker = (item: Item) => item.trackers.find(t => t.type === 'usage')
export const averageCost = (item: Item, mode: 'ownershipDays' | 'usageCount') => {
  if (!item.purchasePrice) return undefined
  const divisor = mode === 'ownershipDays' ? heldDays(item) : usageTracker(item)?.usageCount ?? 0
  return divisor > 0 ? item.purchasePrice / divisor : undefined
}
export const isToday = (value: string) => value.slice(0, 10) === today()
