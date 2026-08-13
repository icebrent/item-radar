import { lifecycleIconText, lifecycleTypes, ruleSummary } from '../models/lifecycle'
import type { AppData, EventType, Item, ItemEvent, ItemStatus, LifecycleType } from '../models/types'
import { formatDate, formatMoney } from './date'
import { eventLabel, sortEventsByBusinessDateDesc } from './events'
import { actionableStatuses, averageCost, getItemStatuses, heldDays, lifecycleAnalysis, mainStatus, severityLabel } from './status'

export interface ItemRow { id: string; name: string; lifecycleLabel: string; lifecycleIcon: string; statusTitle: string; statusReason: string; severity: string; severityLabel: string }
export const toItemRow = (item: Item, data: AppData): ItemRow => {
  const status = mainStatus(item, data.events, 'list')
  return { id: item.id, name: item.name, lifecycleLabel: lifecycleTypes[item.lifecycleType].name, lifecycleIcon: lifecycleIconText[item.lifecycleType], statusTitle: status?.title ?? '状态正常', statusReason: status?.reason ?? '提醒设置和记录已保存', severity: status?.severity ?? 'normal', severityLabel: status ? severityLabel[status.severity] : '正常' }
}

export interface EventRow {
  id: string
  itemId: string
  itemName: string
  type: EventType
  label: string
  date: string
  dateLabel: string
  description: string
  quantityLabel: string
  serviceProviderLabel: string
  expiryDateLabel: string
  costLabel: string
  autoRenewLabel: string
  notesLabel: string
}
export const toEventRow = (event: ItemEvent, data: AppData): EventRow => {
  const item = data.items.find(candidate => candidate.id === event.itemId)
  const quantity = typeof event.metadata?.quantity === 'number' ? event.metadata.quantity : undefined
  return {
    id: event.id,
    itemId: event.itemId,
    itemName: item?.name ?? '已删除物品',
    type: event.type,
    label: eventLabel(event.type),
    date: event.date,
    dateLabel: formatDate(event.date),
    description: event.description,
    quantityLabel: quantity === undefined ? '' : `${formatNumber(quantity)}${item?.unit ?? ''}`,
    serviceProviderLabel: typeof event.metadata?.serviceProvider === 'string' ? event.metadata.serviceProvider : '',
    expiryDateLabel: typeof event.metadata?.expiryDate === 'string' ? formatDate(event.metadata.expiryDate) : '',
    costLabel: typeof event.metadata?.cost === 'number' && item ? formatMoney(event.metadata.cost, item.currency) : '',
    autoRenewLabel: item?.lifecycleType === 'renewal' && typeof event.metadata?.autoRenew === 'boolean' ? (event.metadata.autoRenew ? '是' : '否') : '',
    notesLabel: typeof event.metadata?.notes === 'string' ? event.metadata.notes : '',
  }
}
export const recentEvents = (data: AppData, limit = 3) => [...data.events].sort(sortEventsByBusinessDateDesc).slice(0, limit).map(event => toEventRow(event, data))

export interface RadarRow extends ItemStatus { itemName: string; lifecycleIcon: string; severityLabel: string }
export const radarRows = (data: AppData): RadarRow[] => data.items.flatMap(item => actionableStatuses(item, data.events, 'radar').map(status => ({ ...status, itemName: item.name, lifecycleIcon: lifecycleIconText[item.lifecycleType], severityLabel: severityLabel[status.severity] })))
export const lifecycleOptions = (['consumable', 'recurringActivity', 'durable', 'renewal'] as LifecycleType[]).map(value => ({ value, label: lifecycleTypes[value].name }))

interface DetailRow { label: string; value: string }
const moneyOr = (value: number | undefined, currency: string, empty: string) => value === undefined ? empty : formatMoney(value, currency)

function informationRows(item: Item): DetailRow[] {
  const rows: DetailRow[] = [
    { label: '物品类型', value: lifecycleTypes[item.lifecycleType].name },
    { label: '货币', value: item.currency || '未设置' },
  ]
  if (item.lifecycleType === 'consumable') rows.push({ label: '数量单位', value: item.unit || '未设置' })
  if (item.lifecycleType === 'durable') {
    if (item.purchaseDate) rows.push({ label: '购买日期', value: formatDate(item.purchaseDate) })
    if (item.purchasePrice !== undefined) rows.push({ label: '购买价格', value: formatMoney(item.purchasePrice, item.currency) })
    if (item.lifecycleState?.model) rows.push({ label: '型号', value: item.lifecycleState.model })
    if (item.lifecycleState?.warrantyEndsAt) rows.push({ label: '保修截止日期', value: formatDate(item.lifecycleState.warrantyEndsAt) })
  }
  if (item.lifecycleType === 'renewal') {
    if (item.lifecycleState?.expiryDate) rows.push({ label: '当前到期日期', value: formatDate(item.lifecycleState.expiryDate) })
    rows.push({ label: '是否自动续期', value: item.lifecycleState?.autoRenew ? '是' : '否' })
  }
  if (item.notes) rows.push({ label: '备注', value: item.notes })
  return rows
}

function statisticsRows(item: Item, data: AppData): DetailRow[] {
  const analysis = lifecycleAnalysis(item, data.events)
  if (item.lifecycleType === 'durable') {
    const mode = item.rules.kind === 'durable' ? item.rules.valueMode : 'ownershipDays'
    return [
      { label: '已持有天数', value: item.purchaseDate ? `${heldDays(item)} 天` : '还没有购买日期' },
      { label: '使用次数', value: `${analysis.usageCount} 次` },
      { label: mode === 'usageCount' ? '平均每次使用成本' : '平均每天成本', value: moneyOr(averageCost(item, mode, data.events), item.currency, '记录还不够') },
      { label: '最近维护日期', value: analysis.lastMaintenance ? formatDate(analysis.lastMaintenance) : '还没有维护记录' },
    ]
  }
  const rows: DetailRow[] = [
    { label: item.lifecycleType === 'consumable' ? '最近一次补货间隔' : item.lifecycleType === 'renewal' ? '最近一次续期间隔' : '最近一次间隔', value: analysis.latestInterval === undefined ? '记录还不够' : `${analysis.latestInterval} 天` },
    { label: item.lifecycleType === 'consumable' ? '平均补货间隔' : item.lifecycleType === 'renewal' ? '平均续期间隔' : '平均间隔', value: analysis.averageInterval === undefined ? '记录还不够' : `${analysis.averageInterval} 天` },
  ]
  if (item.lifecycleType === 'consumable') rows.push({ label: '平均每次补货量', value: analysis.averageQuantity === undefined ? '还没有数量记录' : `${formatNumber(analysis.averageQuantity)}${item.unit ?? ''}（${analysis.quantitySamples}次）` })
  rows.push(
    { label: '最近一次费用', value: moneyOr(analysis.latestCost, item.currency, '还没有费用记录') },
    { label: item.lifecycleType === 'renewal' ? '平均续期费用' : '平均每次费用', value: moneyOr(analysis.averageCost, item.currency, '还没有费用记录') },
  )
  if (item.lifecycleType === 'renewal') rows.push({ label: '历次到期日期', value: analysis.expiryDates.length ? analysis.expiryDates.map(formatDate).join('、') : '还没有到期记录' })
  return rows
}

function trendText(item: Item, data: AppData) {
  const analysis = lifecycleAnalysis(item, data.events)
  if (item.lifecycleType === 'consumable' || item.lifecycleType === 'recurringActivity') {
    const latest = analysis.latestInterval === undefined ? '最近间隔：记录还不够' : `最近间隔：${analysis.latestInterval} 天`
    const average = analysis.averageInterval === undefined ? '平均间隔：记录还不够' : `平均间隔：${analysis.averageInterval} 天`
    return `${latest} · ${average} · 当前规则：${ruleSummary(item.rules)}`
  }
  if (item.lifecycleType === 'renewal') {
    const latest = moneyOr(analysis.latestCost, item.currency, '还没有费用记录')
    const average = moneyOr(analysis.averageCost, item.currency, '还没有费用记录')
    return `最近一次续期费用：${latest} · 平均续期费用：${average} · 当前规则：${ruleSummary(item.rules)}`
  }
  const mode = item.rules.kind === 'durable' ? item.rules.valueMode : 'ownershipDays'
  const cost = moneyOr(averageCost(item, mode, data.events), item.currency, '记录还不够')
  return mode === 'usageCount' ? `累计使用：${analysis.usageCount} 次 · 平均每次使用成本：${cost} · 当前规则：${ruleSummary(item.rules)}` : `${item.purchaseDate ? `已持有：${heldDays(item)} 天` : '还没有购买日期'} · 平均每天成本：${cost} · 当前规则：${ruleSummary(item.rules)}`
}

export function detailView(item: Item, data: AppData) {
  return {
    id: item.id,
    name: item.name,
    lifecycleLabel: lifecycleTypes[item.lifecycleType].name,
    lifecycleIcon: lifecycleIconText[item.lifecycleType],
    ruleSummary: ruleSummary(item.rules),
    informationRows: informationRows(item),
    statisticsRows: statisticsRows(item, data),
    statuses: getItemStatuses(item, data.events).map(status => ({ ...status, severityLabel: severityLabel[status.severity] })),
    events: [...data.events].filter(event => event.itemId === item.id).sort(sortEventsByBusinessDateDesc).map(event => toEventRow(event, data)),
    trend: trendText(item, data),
  }
}

const formatNumber = (value: number) => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value)
