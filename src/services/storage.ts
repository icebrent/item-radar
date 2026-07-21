import { builtInTemplates } from '../models/lifecycle'
import type { AppData } from '../models/types'

const KEY_V3 = 'item-radar:data:v3'

export function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<AppData>
  return data.schemaVersion === 3 && Array.isArray(data.items) && Array.isArray(data.events) && Array.isArray(data.templates)
    && data.items.every(item => !!item && typeof item.id === 'string' && typeof item.name === 'string' && !!item.rules && item.rules.kind === item.lifecycleType)
    && data.events.every(event => !!event && typeof event.id === 'string' && typeof event.itemId === 'string' && typeof event.date === 'string' && typeof event.createdAt === 'string')
}

export function freshData(): AppData {
  return { schemaVersion: 3, items: [], events: [], templates: builtInTemplates() }
}

export function normalizeData(data: AppData): AppData {
  return { schemaVersion: 3, items: data.items, events: data.events, templates: data.templates }
}

export function loadData(): AppData {
  const raw = localStorage.getItem(KEY_V3)
  if (!raw) return freshData()
  try { const parsed = JSON.parse(raw); return isAppData(parsed) ? normalizeData(parsed) : freshData() }
  catch { return freshData() }
}

export function saveData(data: AppData) { localStorage.setItem(KEY_V3, JSON.stringify(data)) }
export function clearData() { localStorage.removeItem(KEY_V3) }
export function downloadData(data: AppData) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a')
  anchor.href = url; anchor.download = `item-radar-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); URL.revokeObjectURL(url)
}
