import { describe, expect, it } from 'vitest'
import { defaultRules } from '../miniprogram/models/lifecycle'
import { createPersistence, DEFAULT_NEW_ITEM_CURRENCY, freshData, isAppData, LEGACY_MIGRATION_CURRENCY, LEGACY_STORAGE_KEY, parseItemRadarImport, STORAGE_KEY, type StorageAdapter } from '../miniprogram/services/storage'
import { encodeBackupCode } from '../miniprogram/utils/backupCode'

const memoryAdapter = () => { const values = new Map<string, unknown>(); const adapter: StorageAdapter = { get: key => values.get(key), set: (key, value) => values.set(key, value), remove: key => values.delete(key) }; return { values, adapter } }
const legacyData = () => ({ schemaVersion: 3, items: [{ id: 'item-1', name: '保险', category: '其他', templateId: 'template-renewal', lifecycleType: 'renewal', rules: defaultRules('renewal'), purchasePrice: 10000.5, notes: '保留备注', lifecycleState: { expiryDate: '2027-01-01' }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-02-01T00:00:00.000Z' }], events: [{ id: 'event-1', itemId: 'item-1', type: 'renewed', date: '2026-02-01', createdAt: '2026-02-01T00:00:00.000Z', updatedAt: '2026-02-01T00:00:00.000Z', description: '续期', metadata: { cost: 19.99, expiryDate: '2027-01-01' } }], templates: freshData().templates })

describe('wechat storage adapter', () => {
  it('prevents v3 data from returning after clear even if v4 is lost', () => {
    const { values, adapter } = memoryAdapter()
    const persistence = createPersistence(adapter)
    values.set(LEGACY_STORAGE_KEY, legacyData())
    values.set('unrelated', 'keep')
    expect(persistence.load().items).toHaveLength(1)
    expect(values.has(LEGACY_STORAGE_KEY)).toBe(true)
    expect(persistence.clear().legacyCleared).toBe(true)
    expect(persistence.load().items).toEqual([])
    values.delete(STORAGE_KEY)
    expect(persistence.load().items).toEqual([])
    expect(values.get('unrelated')).toBe('keep')
  })
  it('retains the original on write failure and reports failed cleanup separately', () => {
    const { values, adapter } = memoryAdapter()
    values.set(LEGACY_STORAGE_KEY, legacyData())
    const original = createPersistence(adapter).load()
    const denied = () => { throw new Error('denied') }
    expect(() => createPersistence({ ...adapter, set: denied }).clear()).toThrow('denied')
    expect(values.get(STORAGE_KEY)).toEqual(original)
    expect(values.has(LEGACY_STORAGE_KEY)).toBe(true)
    expect(createPersistence({ ...adapter, remove: denied }).clear().legacyCleared).toBe(false)
    expect(createPersistence(adapter).load().items).toEqual([])
  })
  it('preserves the current archive on failed backup writes', () => {
    const { values, adapter } = memoryAdapter()
    const previous = freshData()
    values.set(STORAGE_KEY, previous)
    const persistence = createPersistence({ ...adapter, set: () => { throw new Error('quota') } })
    expect(() => persistence.save({ ...previous, events: [] })).toThrow('quota')
    expect(persistence.load()).toEqual(previous)
  })
  it('round-trips current v4 data', () => { const { values, adapter } = memoryAdapter(); const persistence = createPersistence(adapter); const initial = persistence.load(); expect(initial).toMatchObject({ schemaVersion: 4, items: [], events: [] }); persistence.save(initial); expect(values.get(STORAGE_KEY)).toEqual(initial); expect(persistence.load()).toEqual(initial) })
  it('migrates v3 once and preserves all domain data and numeric amounts', () => { const { values, adapter } = memoryAdapter(); const legacy = legacyData(); values.set(LEGACY_STORAGE_KEY, legacy); const persistence = createPersistence(adapter); const migrated = persistence.load(); expect(migrated.schemaVersion).toBe(4); expect(migrated.items[0]).toEqual({ ...legacy.items[0], currency: LEGACY_MIGRATION_CURRENCY }); expect(migrated.events).toEqual(legacy.events); expect(migrated.templates).toEqual(legacy.templates); expect(migrated.items[0].purchasePrice).toBe(10000.5); expect(migrated.events[0].metadata?.cost).toBe(19.99); expect(values.get(STORAGE_KEY)).toEqual(migrated); expect(persistence.load()).toEqual(migrated) })
  it('uses renminbi for new items without changing the legacy migration currency', () => { expect(DEFAULT_NEW_ITEM_CURRENCY).toBe('人民币'); expect(LEGACY_MIGRATION_CURRENCY).toBe('日元') })
  it('imports current backup codes', async () => { const current = { ...legacyData(), schemaVersion: 4 as const, items: [{ ...legacyData().items[0], currency: '日元' }] }; expect(await parseItemRadarImport(await encodeBackupCode(current))).toEqual({ ok: true, data: current }) })
  it('rejects invalid current data safely', () => { const { values, adapter } = memoryAdapter(); const persistence = createPersistence(adapter); values.set(STORAGE_KEY, { schemaVersion: 4 }); expect(persistence.load()).toMatchObject({ schemaVersion: 4, items: [], events: [] }); expect(() => persistence.save({ schemaVersion: 3 } as never)).toThrow('invalid local data'); expect(isAppData(freshData())).toBe(true) })
  it('requires currency only when an item has an amount, including zero', () => {
    const legacy = legacyData()
    const current = { ...legacy, schemaVersion: 4 as const, items: [{ ...legacy.items[0], currency: '', purchasePrice: undefined }], events: [] }
    expect(isAppData(current)).toBe(true)
    expect(isAppData({ ...current, items: [{ ...current.items[0], purchasePrice: 0 }] })).toBe(false)
    expect(isAppData({ ...current, events: [{ ...legacy.events[0], metadata: { cost: 0 } }] })).toBe(false)
    expect(isAppData({ ...current, items: [{ ...current.items[0], currency: '人民币' }], events: [{ ...legacy.events[0], metadata: { cost: 0 } }] })).toBe(true)
  })
  it('accepts purchased events in schema v4 without a migration', () => {
    const legacy = legacyData()
    const current = { ...legacy, schemaVersion: 4 as const, items: [{ ...legacy.items[0], currency: '人民币' }], events: [{ ...legacy.events[0], type: 'purchased' as const, description: '购买', metadata: { cost: 10000.5, notes: '首次购买' } }] }
    expect(isAppData(current)).toBe(true)
  })
})
