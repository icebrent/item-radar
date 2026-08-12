import { lifecycleTypes, ruleSummary } from '../models/lifecycle'
import type { AppData, EventType, Item, ItemEvent, ItemStatus, LifecycleType } from '../models/types'
import { formatDate, formatMoney } from './date'
import { eventLabel, sortEventsByBusinessDateDesc } from './events'
import { actionableStatuses, getItemStatuses, lifecycleAnalysis, mainStatus, severityLabel } from './status'

export interface ItemRow { id: string; name: string; category: string; lifecycleLabel: string; statusTitle: string; statusReason: string; severity: string; severityLabel: string }
export const toItemRow = (item: Item, data: AppData): ItemRow => {
  const status = mainStatus(item, data.events, 'list')
  return { id: item.id, name: item.name, category: item.category, lifecycleLabel: lifecycleTypes[item.lifecycleType].name, statusTitle: status?.title ?? '状态正常', statusReason: status?.reason ?? '提醒设置和记录已保存', severity: status?.severity ?? 'normal', severityLabel: status ? severityLabel[status.severity] : '正常' }
}

export interface EventRow { id: string; itemId: string; itemName: string; type: EventType; label: string; date: string; dateLabel: string; description: string; costLabel: string }
export const toEventRow = (event: ItemEvent, data: AppData): EventRow => {
  const item = data.items.find(candidate => candidate.id === event.itemId)
  return { id: event.id, itemId: event.itemId, itemName: item?.name ?? '已删除物品', type: event.type, label: eventLabel(event.type), date: event.date, dateLabel: formatDate(event.date), description: event.description, costLabel: typeof event.metadata?.cost === 'number' && item ? formatMoney(event.metadata.cost, item.currency) : '' }
}
export const recentEvents = (data: AppData, limit = 3) => [...data.events].sort(sortEventsByBusinessDateDesc).slice(0, limit).map(event => toEventRow(event, data))

export interface RadarRow extends ItemStatus { itemName: string; category: string; categoryInitial: string; severityLabel: string }
export const radarRows = (data: AppData): RadarRow[] => data.items.flatMap(item => actionableStatuses(item, data.events, 'radar').map(status => ({ ...status, itemName: item.name, category: item.category, categoryInitial: item.category.slice(0, 1), severityLabel: severityLabel[status.severity] })))
export const lifecycleOptions = (['consumable', 'recurringActivity', 'durable', 'renewal'] as LifecycleType[]).map(value => ({ value, label: lifecycleTypes[value].name }))

export function detailView(item: Item, data: AppData) {
  const events = [...data.events].filter(event => event.itemId === item.id).sort(sortEventsByBusinessDateDesc).map(event => toEventRow(event, data))
  const statuses = getItemStatuses(item, data.events).map(status => ({ ...status, severityLabel: severityLabel[status.severity] }))
  const analysis = lifecycleAnalysis(item, data.events)
  const trend = item.lifecycleType === 'consumable' || item.lifecycleType === 'recurringActivity'
    ? (analysis.averageInterval === undefined ? '至少记录两次后显示间隔趋势' : `最近间隔 ${analysis.latestInterval ?? '—'} 天 · 平均 ${analysis.averageInterval} 天`)
    : item.lifecycleType === 'renewal'
      ? (analysis.averageCost === undefined ? '记录续期费用后显示费用趋势' : `平均续期费用 ${formatMoney(analysis.averageCost, item.currency)}`)
      : item.rules.kind === 'durable' && item.rules.valueMode === 'usageCount'
        ? `累计使用 ${analysis.usageCount} 次`
        : item.purchaseDate ? `已持有 ${Math.max(0, Math.floor((Date.now() - new Date(`${item.purchaseDate}T12:00:00`).getTime()) / 86400000))} 天` : '填写购买日期后显示持有趋势'
  return { id: item.id, name: item.name, category: item.category, lifecycleLabel: lifecycleTypes[item.lifecycleType].name, currency: item.currency, ruleSummary: ruleSummary(item.rules), purchaseDateLabel: formatDate(item.purchaseDate), purchasePriceLabel: item.purchasePrice === undefined ? '—' : formatMoney(item.purchasePrice, item.currency), model: item.lifecycleState?.model ?? '—', warrantyLabel: formatDate(item.lifecycleState?.warrantyEndsAt), notes: item.notes ?? '', statuses, events, trend }
}
