import { formatMoney, formatRoundedMoney, formatRoundedNumber } from './date'
import type { ReadyTrend } from './trendData'

export function formatTrendPointValue(kind: ReadyTrend['kind'], value: number, currency: string): string {
  if (kind === 'interval') return `${formatRoundedNumber(value)}天`
  if (kind === 'renewalCost') return formatMoney(value, currency)
  return formatRoundedMoney(value, currency)
}

export function formatTrendAxisValue(kind: ReadyTrend['kind'], value: number, currency: string): string {
  if (kind === 'interval') return `${formatRoundedNumber(value)}天`
  const formatted = new Intl.NumberFormat('zh-CN', { notation: 'compact', maximumFractionDigits: 0 }).format(Math.round(value))
  return `${formatted} ${currency}`
}

export function summarizeTrend(trend: ReadyTrend, currency: string): string {
  if (trend.latest === undefined || trend.average === undefined) return ''
  if (trend.kind === 'interval') return `最近一次间隔：${formatRoundedNumber(trend.latest)}天 · 平均间隔：${formatRoundedNumber(trend.average)}天`
  return `最近一次费用：${formatMoney(trend.latest, currency)} · 平均费用：${formatRoundedMoney(trend.average, currency)}`
}
