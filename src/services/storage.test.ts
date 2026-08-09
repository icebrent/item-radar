import { beforeEach, describe, expect, it, vi } from 'vitest'
import { freshData, isAppData, loadData, saveData } from './storage'

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() { return data.size },
    clear: () => data.clear(),
    getItem: key => data.get(key) ?? null,
    key: index => [...data.keys()][index] ?? null,
    removeItem: key => { data.delete(key) },
    setItem: (key, value) => { data.set(key, String(value)) },
  }
}

describe('item data storage contract', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()))

  it('starts empty with four built-in lifecycle templates and round-trips schema v3', () => {
    const initial = loadData()
    expect(initial.schemaVersion).toBe(3)
    expect(initial.items).toEqual([])
    expect(initial.events).toEqual([])
    expect(initial.templates).toHaveLength(4)
    saveData(initial)
    expect(loadData()).toEqual(initial)
  })

  it('rejects incompatible or internally inconsistent data', () => {
    expect(isAppData({ schemaVersion: 2, items: [], events: [], templates: [] })).toBe(false)
    const invalid = { ...freshData(), items: [{ id: 'bad', name: 'bad', lifecycleType: 'consumable', rules: { kind: 'renewal' } }] }
    expect(isAppData(invalid)).toBe(false)
  })
})
