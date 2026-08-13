import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultRules } from '../models/lifecycle'
import { formatMoney } from '../utils/date'
import { DEFAULT_NEW_ITEM_CURRENCY, LEGACY_MIGRATION_CURRENCY, LEGACY_STORAGE_KEY, STORAGE_KEY, freshData, isAppData, loadData, migrateV3, parseItemRadarImport, saveData } from './storage'
import { encodeBackupCode } from '../utils/backupCode'

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return { get length() { return data.size }, clear: () => data.clear(), getItem: key => data.get(key) ?? null, key: index => [...data.keys()][index] ?? null, removeItem: key => { data.delete(key) }, setItem: (key, value) => { data.set(key, String(value)) } }
}

const legacyData = () => {
  const templates = freshData().templates
  return {
    schemaVersion: 3,
    items: [{ id: 'item-1', name: '保险', category: '其他', templateId: 'template-renewal', lifecycleType: 'renewal', rules: defaultRules('renewal'), purchasePrice: 10000.5, notes: '保留备注', lifecycleState: { expiryDate: '2027-01-01' }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-02-01T00:00:00.000Z' }],
    events: [{ id: 'event-1', itemId: 'item-1', type: 'renewed', date: '2026-02-01', createdAt: '2026-02-01T00:00:00.000Z', updatedAt: '2026-02-01T00:00:00.000Z', description: '续期', metadata: { cost: 19.99, expiryDate: '2027-01-01' } }],
    templates,
  }
}

describe('item data storage contract', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()))

  it('starts empty and round-trips current v4 data', () => {
    const initial = loadData()
    expect(initial).toMatchObject({ schemaVersion: 4, items: [], events: [] })
    expect(initial.templates).toHaveLength(4)
    saveData(initial)
    expect(loadData()).toEqual(initial)
  })

  it('migrates v3 storage to v4 without changing records, rules, timestamps, or amounts', () => {
    const legacy = legacyData()
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy))
    const migrated = loadData()
    expect(migrated.schemaVersion).toBe(4)
    expect(migrated.items[0]).toEqual({ ...legacy.items[0], currency: LEGACY_MIGRATION_CURRENCY })
    expect(migrated.events).toEqual(legacy.events)
    expect(migrated.templates).toEqual(legacy.templates)
    expect(migrated.items[0].purchasePrice).toBe(10000.5)
    expect(migrated.events[0].metadata?.cost).toBe(19.99)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual(migrated)
    expect(loadData()).toEqual(migrated)
  })

  it('uses renminbi for new items without changing the legacy migration currency', () => {
    expect(DEFAULT_NEW_ITEM_CURRENCY).toBe('人民币')
    expect(LEGACY_MIGRATION_CURRENCY).toBe('日元')
  })

  it('accepts v3 and v4 backups and rejects invalid files', () => {
    const legacy = legacyData()
    const migrated = migrateV3(legacy)!
    expect(parseItemRadarImport(JSON.stringify(legacy))).toEqual({ ok: true, data: migrated })
    expect(parseItemRadarImport(JSON.stringify(migrated))).toEqual({ ok: true, data: migrated })
    expect(parseItemRadarImport('{broken')).toEqual({ ok: false, reason: 'json' })
    expect(parseItemRadarImport(JSON.stringify({ schemaVersion: 4 }))).toEqual({ ok: false, reason: 'schema' })
    expect(parseItemRadarImport(encodeBackupCode(migrated))).toEqual({ ok: true, data: migrated })
  })

  it('requires currency only when an item has an amount and preserves useful decimals', () => {
    const migrated = migrateV3(legacyData())!
    const withoutAmounts = { ...migrated, items: [{ ...migrated.items[0], currency: '', purchasePrice: undefined }], events: [] }
    expect(isAppData(withoutAmounts)).toBe(true)
    expect(isAppData({ ...withoutAmounts, items: [{ ...withoutAmounts.items[0], purchasePrice: 0 }] })).toBe(false)
    expect(isAppData({ ...withoutAmounts, events: [{ ...migrated.events[0], metadata: { cost: 0 } }] })).toBe(false)
    expect(isAppData({ ...withoutAmounts, items: [{ ...withoutAmounts.items[0], currency: 'USD' }], events: [{ ...migrated.events[0], metadata: { cost: 0 } }] })).toBe(true)
    expect(formatMoney(12800, '日元')).toBe('12,800 日元')
    expect(formatMoney(19.99, 'USD')).toBe('19.99 USD')
  })

  it('accepts purchased events in schema v4 without a migration', () => {
    const current = migrateV3(legacyData())!
    const purchased = { ...current.events[0], type: 'purchased' as const, description: '购买', metadata: { cost: 10000.5, notes: '首次购买' } }
    expect(isAppData({ ...current, events: [purchased] })).toBe(true)
  })
})
