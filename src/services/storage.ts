import type { AppData } from '../models/types'

const KEY = 'item-radar:data:v1'

export function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<AppData>
  const trackerTypes = new Set(['maintenance', 'consumable', 'warranty', 'usage', 'value', 'replacement'])
  return data.version === 1 && Array.isArray(data.items) && Array.isArray(data.events) && !!data.settings
    && typeof data.settings.defaultRemindBeforeDays === 'number'
    && typeof data.settings.defaultUnusedWarningDays === 'number'
    && data.items.every(i => !!i && typeof i.id === 'string' && typeof i.name === 'string' && typeof i.category === 'string'
      && Array.isArray(i.trackers) && i.trackers.every(t => !!t && typeof t.id === 'string' && trackerTypes.has(t.type)))
    && data.events.every(e => !!e && typeof e.id === 'string' && typeof e.itemId === 'string' && typeof e.type === 'string' && typeof e.occurredAt === 'string' && typeof e.description === 'string')
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isAppData(parsed)) return parsed
    }
  } catch { /* fall through to fresh empty data */ }
  const fresh: AppData = {
    version: 1,
    items: [],
    events: [],
    settings: { defaultRemindBeforeDays: 7, defaultUnusedWarningDays: 60 },
  }
  saveData(fresh)
  return fresh
}

export function saveData(data: AppData) { localStorage.setItem(KEY, JSON.stringify(data)) }
export function clearData() { localStorage.removeItem(KEY) }

export function downloadData(data: AppData) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `item-radar-${new Date().toISOString().slice(0, 10)}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}
