import type { IntervalUnit } from '../models/types'

export const today = () => new Date().toISOString().slice(0, 10)
export const nowIso = () => new Date().toISOString()
export const toDate = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`)
export const dateOnly = (date: Date) => date.toISOString().slice(0, 10)

export function addInterval(value: string, amount: number, unit: IntervalUnit): string {
  const date = toDate(value)
  if (unit === 'day') date.setDate(date.getDate() + amount)
  if (unit === 'week') date.setDate(date.getDate() + amount * 7)
  if (unit === 'month') date.setMonth(date.getMonth() + amount)
  if (unit === 'year') date.setFullYear(date.getFullYear() + amount)
  return dateOnly(date)
}

export function daysBetween(from: string, to = today()): number {
  return Math.floor((toDate(to).getTime() - toDate(from).getTime()) / 86400000)
}

export function daysUntil(value: string): number { return -daysBetween(value) }
export function daysFor(value: number, unit: IntervalUnit): number {
  return unit === 'day' ? value : unit === 'week' ? value * 7 : unit === 'month' ? value * 30 : value * 365
}
export function formatDate(value?: string): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' }).format(toDate(value))
}
export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}
export const unitLabel = (unit: IntervalUnit) => ({ day: '天', week: '周', month: '个月', year: '年' }[unit])
export const currency = (value: number) => `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 }).format(value)} 日元`
export const uid = () => crypto.randomUUID()
