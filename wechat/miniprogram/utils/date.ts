import type { IntervalUnit } from '../models/types'

export const dateOnly = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const today = () => dateOnly(new Date())
export const nowIso = () => new Date().toISOString()
export const toDate = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`)
export function addInterval(value: string, amount: number, unit: IntervalUnit): string { const date = toDate(value); if (unit === 'day') date.setDate(date.getDate() + amount); if (unit === 'week') date.setDate(date.getDate() + amount * 7); if (unit === 'month') date.setMonth(date.getMonth() + amount); if (unit === 'year') date.setFullYear(date.getFullYear() + amount); return dateOnly(date) }
export function daysBetween(from: string, to = today()): number { return Math.floor((toDate(to).getTime() - toDate(from).getTime()) / 86400000) }
export function daysUntil(value: string): number { return -daysBetween(value) }
export function daysFor(value: number, unit: IntervalUnit): number { return unit === 'day' ? value : unit === 'week' ? value * 7 : unit === 'month' ? value * 30 : value * 365 }
export function formatDate(value?: string): string { if (!value) return '—'; const [year, month, day] = value.slice(0, 10).split('-'); return `${year}年${Number(month)}月${Number(day)}日` }
export const formatMoney = (value: number, currency: string) => `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 8 }).format(value)} ${currency}`
export const formatRoundedNumber = (value: number) => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 }).format(Math.round(value))
export const formatRoundedMoney = (value: number, currency: string) => `${formatRoundedNumber(value)} ${currency}`
export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
