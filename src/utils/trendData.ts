import type { Item, ItemEvent, ObjectTemplate } from '../models/types'
import { daysFor, today } from './date'

export interface TrendPoint {
  date: string
  xLabel: string
  value: number
  usageCount?: number
  expiryDate?: string
}

export interface ReadyTrend {
  state: 'ready'
  kind: 'interval' | 'usageCost' | 'ownershipCost' | 'renewalCost'
  title: string
  points: TrendPoint[]
  latest?: number
  average?: number
  referenceDays?: number
}

export interface EmptyTrend { state: 'empty'; message: string }
export type LifecycleTrend = ReadyTrend | EmptyTrend

const DAY_MS = 86_400_000
const insufficient = (): EmptyTrend => ({ state: 'empty', message: '至少需要2次记录才能生成趋势。' })
const shortDate = (value: string) => new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' }).format(new Date(`${value}T12:00:00`))
const average = (values: number[]) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)

function eventDate(event: ItemEvent): string | undefined {
  const value = event.occurredAt.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const time = Date.parse(`${value}T00:00:00Z`)
  return Number.isFinite(time) ? value : undefined
}

function dayNumber(value: string): number { return Date.parse(`${value}T00:00:00Z`) / DAY_MS }

function matchingEvents(item: Item, events: ItemEvent[], types: Set<ItemEvent['type']>) {
  return events.flatMap(event => {
    if (event.itemId !== item.id || !types.has(event.type)) return []
    const date = eventDate(event)
    return date ? [{ event, date }] : []
  }).sort((a, b) => a.event.occurredAt.localeCompare(b.event.occurredAt))
}

function intervalTrend(item: Item, template: ObjectTemplate | undefined, events: ItemEvent[]): LifecycleTrend {
  const recurring = item.lifecycleType === 'recurringActivity'
  const matches = matchingEvents(item, events, recurring ? new Set(['completed', 'maintenance']) : new Set(['restock']))
  const points = matches.slice(1).map((current, index) => ({
    date: current.date,
    xLabel: shortDate(current.date),
    value: Math.max(0, Math.round(dayNumber(current.date) - dayNumber(matches[index].date))),
  }))
  if (matches.length < 2) return insufficient()
  const rules = template?.defaultRules
  const referenceDays = rules?.kind === 'consumable' || rules?.kind === 'recurringActivity' ? daysFor(rules.cycleValue, rules.cycleUnit) : undefined
  return { state: 'ready', kind: 'interval', title: recurring ? '完成间隔' : '补货间隔', points, latest: points.at(-1)?.value, average: average(points.map(point => point.value)), referenceDays }
}

function usageCostTrend(item: Item, events: ItemEvent[]): LifecycleTrend {
  if (item.purchasePrice === undefined || !Number.isFinite(item.purchasePrice)) return { state: 'empty', message: '填写购买价格后可查看价值变化。' }
  const matches = matchingEvents(item, events, new Set(['usage']))
  const points = matches.map(({ date }, index) => ({ date, xLabel: shortDate(date), value: Math.round(item.purchasePrice! / (index + 1)), usageCount: index + 1 }))
  return points.length < 2 ? insufficient() : { state: 'ready', kind: 'usageCost', title: '每次使用成本', points }
}

function addYears(value: string, years: number): string {
  const date = new Date(`${value}T12:00:00`)
  date.setFullYear(date.getFullYear() + years)
  return date.toISOString().slice(0, 10)
}

function ownershipCostTrend(item: Item, currentDate: string): LifecycleTrend {
  if (item.purchasePrice === undefined || !Number.isFinite(item.purchasePrice)) return { state: 'empty', message: '填写购买价格后可查看价值变化。' }
  if (!item.purchaseDate) return { state: 'empty', message: '填写购买日期后可查看价值变化。' }
  const heldDays = Math.max(0, Math.floor(dayNumber(currentDate) - dayNumber(item.purchaseDate)))
  const nodes = new Map<number, { date: string; xLabel: string }>()
  ;[[30, '30天'], [90, '90天'], [180, '半年'], [365, '365天']].forEach(([days, label]) => {
    const count = Number(days)
    if (count <= heldDays) nodes.set(count, { date: new Date((dayNumber(item.purchaseDate!) + count) * DAY_MS).toISOString().slice(0, 10), xLabel: String(label) })
  })
  for (let year = 1; ; year += 1) {
    const date = addYears(item.purchaseDate, year)
    const days = Math.round(dayNumber(date) - dayNumber(item.purchaseDate))
    if (days > heldDays) break
    nodes.set(days, { date, xLabel: year === 1 ? '1年' : `${year}年` })
  }
  if (heldDays > 0) nodes.set(heldDays, { date: currentDate, xLabel: '现在' })
  const points = [...nodes.entries()].sort(([a], [b]) => a - b).map(([days, node]) => ({ ...node, value: Math.round(item.purchasePrice! / days) }))
  return points.length < 2 ? insufficient() : { state: 'ready', kind: 'ownershipCost', title: '每日持有成本', points }
}

function renewalCostTrend(item: Item, events: ItemEvent[]): LifecycleTrend {
  const points = matchingEvents(item, events, new Set(['renewed'])).flatMap(({ event, date }) => {
    const cost = event.metadata?.cost
    if (typeof cost !== 'number' || !Number.isFinite(cost)) return []
    const expiryDate = typeof event.metadata?.expiryDate === 'string' ? event.metadata.expiryDate : undefined
    return [{ date, xLabel: shortDate(date), value: cost, expiryDate }]
  })
  if (points.length < 2) return { state: 'empty', message: '记录至少2次续期费用后可查看趋势。' }
  return { state: 'ready', kind: 'renewalCost', title: '续期费用', points, latest: points.at(-1)?.value, average: average(points.map(point => point.value)) }
}

export function buildLifecycleTrend(item: Item, template: ObjectTemplate | undefined, events: ItemEvent[], currentDate = today()): LifecycleTrend {
  if (item.lifecycleType === 'consumable' || item.lifecycleType === 'recurringActivity') return intervalTrend(item, template, events)
  if (item.lifecycleType === 'renewal') return renewalCostTrend(item, events)
  const valueMode = template?.defaultRules.kind === 'durable' ? template.defaultRules.valueMode : 'ownershipDays'
  return valueMode === 'usageCount' ? usageCostTrend(item, events) : ownershipCostTrend(item, currentDate)
}
