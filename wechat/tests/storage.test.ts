import { describe, expect, it } from 'vitest'
import { createPersistence, freshData, isAppData, STORAGE_KEY, type StorageAdapter } from '../miniprogram/services/storage'

const memoryAdapter = () => { const values = new Map<string, unknown>(); const adapter: StorageAdapter = { get: key => values.get(key), set: (key, value) => values.set(key, value), remove: key => values.delete(key) }; return { values, adapter } }
describe('wechat storage adapter', () => {
  it('keeps wx APIs behind an adapter and round-trips schema v3', () => { const { values, adapter } = memoryAdapter(); const persistence = createPersistence(adapter); const initial = persistence.load(); expect(initial).toMatchObject({ schemaVersion: 3, items: [], events: [] }); expect(initial.templates).toHaveLength(4); persistence.save(initial); expect(values.get(STORAGE_KEY)).toEqual(initial); expect(persistence.load()).toEqual(initial) })
  it('rejects invalid data before persistence and falls back safely on invalid stored values', () => { const { values, adapter } = memoryAdapter(); const persistence = createPersistence(adapter); values.set(STORAGE_KEY, { schemaVersion: 2 }); expect(persistence.load()).toMatchObject({ schemaVersion: 3, items: [], events: [] }); expect(() => persistence.save({ schemaVersion: 2 } as never)).toThrow('invalid Item Radar data'); expect(isAppData(freshData())).toBe(true) })
})
