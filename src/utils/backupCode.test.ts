import { afterEach, describe, expect, it, vi } from 'vitest'
import { gzip } from 'pako'
import { freshData, isAppData, parseItemRadarImport, saveData, STORAGE_KEY } from '../services/storage'
import { builtInTemplates, defaultRules } from '../models/lifecycle'
import { base64UrlEncode, fallbackCodec, MAX_JSON_BYTES, MAX_BACKUP_CODE_CHARS } from './backupCore'
import { decodeBackupCode, decodeBackupFile, encodeBackupCode, encodeBackupFile } from './backupCode'
import { decodeBackupCode as wxDecode, encodeBackupCode as wxEncode } from '../../wechat/miniprogram/utils/backupCode'

const stamp = '2026-10-11T00:00:00.000Z'
function sample() {
  return { ...freshData(), templates: builtInTemplates(stamp), items: [{ id: 'i1', name: 'コーヒー豆 / 家庭 ☕😀', currency: '人民币', category: '耗材' as const, templateId: 'template-consumable', lifecycleType: 'consumable' as const, rules: defaultRules('consumable'), unit: '袋', notes: '中文・日本語\n"\\', createdAt: stamp, updatedAt: stamp }], events: [{ id: 'e1', itemId: 'i1', type: 'restock' as const, date: '2026-10-11', description: '補充・补货', metadata: { cost: 19.99, quantity: 2, notes: 'テスト' }, createdAt: stamp, updatedAt: stamp }] }
}
function envelope(overrides: Record<string, unknown> = {}) {
  return { format: 'AULOS_BACKUP', version: 1, app: 'item-radar', schemaVersion: 4, exportedAt: stamp, data: sample(), ...overrides }
}
const pack = (value: unknown) => 'B1I.' + base64UrlEncode(gzip(new TextEncoder().encode(JSON.stringify(value))))

describe('Backup Format V1', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('restores real multilingual business data across native and fallback codecs', async () => {
    const data = sample()
    expect(isAppData(data)).toBe(true)
    const before = JSON.stringify(data)
    const code = await encodeBackupCode(data)
    expect(code).toMatch(/^B1I\.[A-Za-z0-9_-]+$/)
    expect(await wxDecode(code)).toEqual({ ok: true, value: data })
    expect(await decodeBackupCode(await wxEncode(data))).toEqual({ ok: true, value: data })
    expect(await parseItemRadarImport(code)).toEqual({ ok: true, data })
    expect(JSON.stringify(data)).toBe(before)
  })
  it('falls back when native streams are missing or reject gzip', async () => {
    const nativeCode = await encodeBackupCode(sample())
    vi.stubGlobal('CompressionStream', undefined)
    vi.stubGlobal('DecompressionStream', undefined)
    expect(await decodeBackupCode(nativeCode)).toEqual({ ok: true, value: sample() })
    expect(await wxDecode(await encodeBackupCode(sample()))).toEqual({ ok: true, value: sample() })
    vi.stubGlobal('CompressionStream', class { constructor() { throw new Error('unsupported') } })
    expect(await wxDecode(await encodeBackupCode(sample()))).toEqual({ ok: true, value: sample() })
  })
  it('runs in the mini-program without TextEncoder or TextDecoder', async () => {
    const code = await encodeBackupCode(sample())
    vi.stubGlobal('TextEncoder', undefined)
    vi.stubGlobal('TextDecoder', undefined)
    expect(await wxDecode(code)).toEqual({ ok: true, value: sample() })
    expect(await wxDecode(await wxEncode(sample()))).toEqual({ ok: true, value: sample() })
  })
  it('uses the same envelope for gzip files and codes', async () => {
    const bytes = await encodeBackupFile(sample())
    expect([...bytes.slice(0, 3)]).toEqual([31, 139, 8])
    expect(JSON.parse(new TextDecoder().decode(await fallbackCodec.decompress(bytes)))).toMatchObject(envelope({ exportedAt: expect.any(String) }))
    expect(await parseItemRadarImport(bytes)).toEqual({ ok: true, data: sample() })
  })
  it.each(['IR1.old.checksum', '{}', 'B2I.abc', 'B1G.abc', 'B1I.a', 'B1I.abc=', 'B1I.abc.def'])('rejects unsupported input %s', async input => {
    expect((await decodeBackupCode(input)).ok).toBe(false)
    expect((await wxDecode(input)).ok).toBe(false)
  })
  it.each([{ app: 'garden-radar' }, { format: 'wrong' }, { version: 2 }, { exportedAt: '2026-02-30T00:00:00.000Z' }, { exportedAt: null }, { schemaVersion: 3 }, { data: { schemaVersion: 3 } }])('rejects incompatible envelopes %j', async override => {
    expect((await decodeBackupCode(pack(envelope(override)))).ok).toBe(false)
    expect((await wxDecode(pack(envelope(override)))).ok).toBe(false)
  })
  it('rejects invalid business schemas after envelope validation', async () => {
    expect(await parseItemRadarImport(pack(envelope({ data: { schemaVersion: 4 } })))).toEqual({ ok: false, reason: 'schema' })
    const data = sample()
    data.events[0].itemId = 'missing'
    expect(await parseItemRadarImport(pack(envelope({ data })))).toEqual({ ok: false, reason: 'schema' })
  })
  it('rejects invalid amounts, quantities, cycle ranges and template relationships', async () => {
    const data = sample()
    const invalid = [
      { ...data, events: [{ ...data.events[0], metadata: { cost: -1 } }] },
      { ...data, events: [{ ...data.events[0], metadata: { quantity: 0 } }] },
      { ...data, events: [{ ...data.events[0], metadata: { cost: '19.99' } }] },
      { ...data, items: [{ ...data.items[0], purchasePrice: -1 }] },
      { ...data, items: [{ ...data.items[0], rules: { ...data.items[0].rules, cycleValue: 0 } }] },
      { ...data, items: [{ ...data.items[0], templateId: 'template-durable' }] },
    ]
    for (const archive of invalid) expect(await parseItemRadarImport(pack(envelope({ data: archive })))).toEqual({ ok: false, reason: 'schema' })
  })
  it('rejects truncated gzip, CRC and original-length corruption in both implementations', async () => {
    const bytes = await encodeBackupFile(sample())
    const crc = bytes.slice(); crc[crc.length - 8] ^= 1
    const size = bytes.slice(); size[size.length - 4] ^= 1
    for (const invalid of [bytes.slice(0, -1), bytes.slice(0, -10), crc, size]) {
      expect((await decodeBackupFile(invalid)).ok).toBe(false)
      expect((await wxDecode('B1I.' + base64UrlEncode(invalid))).ok).toBe(false)
    }
  })
  it('stops oversized input and decompression in native and fallback paths', async () => {
    expect(await decodeBackupCode('B1I.' + 'a'.repeat(MAX_BACKUP_CODE_CHARS))).toEqual({ ok: false, reason: 'size' })
    const bytes = gzip(new Uint8Array(MAX_JSON_BYTES + 1))
    expect(await decodeBackupFile(bytes)).toEqual({ ok: false, reason: 'size' })
    expect(await wxDecode('B1I.' + base64UrlEncode(bytes))).toEqual({ ok: false, reason: 'size' })
    await expect(encodeBackupCode({ ...sample(), notes: '中'.repeat(MAX_JSON_BYTES / 2) })).rejects.toThrow('size')
  })
  it('round-trips a large valid business archive', async () => {
    const data = sample()
    data.items[0].notes = '中日文😀'.repeat(50000)
    expect(await wxDecode(await encodeBackupCode(data))).toEqual({ ok: true, value: data })
  })
  it('preserves stored data when parsing or saving fails', async () => {
    const previous = sample()
    const raw = JSON.stringify(previous)
    vi.stubGlobal('localStorage', { getItem: () => raw, setItem: () => { throw new Error('quota') } })
    expect(() => saveData(freshData())).toThrow('quota')
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw)
    expect((await parseItemRadarImport('B1I.broken')).ok).toBe(false)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw)
  })
})
