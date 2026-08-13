import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultRules as webDefaultRules, lifecycleIconName as webIconName, lifecycleOrder as webOrder, lifecycleTypes as webTypes, ruleSummary as webRuleSummary } from '../models/lifecycle'
import type { Item as WebItem, ItemEvent as WebEvent, LifecycleType } from '../models/types'
import { eventMetadata as webEventMetadata } from './events'
import { averageCost as webAverageCost, cycleRecommendation as webRecommendation, getItemStatuses as webStatuses, heldDays as webHeldDays, lifecycleAnalysis as webAnalysis } from './status'
import { defaultRules as wechatDefaultRules, lifecycleIconName as wechatIconName, lifecycleOrder as wechatOrder, lifecycleTypes as wechatTypes, ruleSummary as wechatRuleSummary } from '../../wechat/miniprogram/models/lifecycle'
import { buildLifecycleTrend as webTrend } from './trendData'
import { buildLifecycleTrend as wechatTrend } from '../../wechat/miniprogram/utils/trendData'
import { decodeBackupCode as webDecodeBackupCode, encodeBackupCode as webEncodeBackupCode } from './backupCode'
import { decodeBackupCode as wechatDecodeBackupCode, encodeBackupCode as wechatEncodeBackupCode } from '../../wechat/miniprogram/utils/backupCode'
import type { Item as WechatItem, ItemEvent as WechatEvent } from '../../wechat/miniprogram/models/types'
import { eventMetadata as wechatEventMetadata } from '../../wechat/miniprogram/utils/events'
import { averageCost as wechatAverageCost, cycleRecommendation as wechatRecommendation, getItemStatuses as wechatStatuses, heldDays as wechatHeldDays, lifecycleAnalysis as wechatAnalysis } from '../../wechat/miniprogram/utils/status'

const stamp = '2026-01-01T00:00:00.000Z'
const types: LifecycleType[] = ['consumable', 'recurringActivity', 'durable', 'renewal']
const analysisKeys = ['latestInterval', 'averageInterval', 'latestCost', 'averageCost', 'averageQuantity', 'quantitySamples', 'usageCount', 'lastMaintenance', 'expiryDates'] as const

const item = (type: LifecycleType): WebItem => ({
  id: `item-${type}`,
  name: webTypes[type].name,
  currency: '人民币',
  category: type === 'consumable' ? '耗材' : type === 'durable' ? '数码设备' : '其他',
  templateId: `template-${type}`,
  lifecycleType: type,
  rules: webDefaultRules(type),
  unit: type === 'consumable' ? '盒' : undefined,
  purchaseDate: type === 'durable' ? '2022-01-01' : undefined,
  purchasePrice: type === 'durable' ? 2400 : undefined,
  lifecycleState: type === 'durable'
    ? { warrantyEndsAt: '2027-01-01', model: 'M1' }
    : type === 'renewal' ? { expiryDate: '2026-08-20', autoRenew: false } : undefined,
  createdAt: stamp,
  updatedAt: stamp,
})

const event = (type: LifecycleType, id: string, date: string, metadata: Record<string, unknown> = {}): WebEvent => ({
  id,
  itemId: `item-${type}`,
  type: type === 'consumable' ? 'restock' : type === 'recurringActivity' ? 'completed' : type === 'renewal' ? 'renewed' : id.includes('maintenance') ? 'maintenance' : 'usage',
  date,
  description: id,
  metadata,
  createdAt: `${date}T00:00:00.000Z`,
  updatedAt: `${date}T00:00:00.000Z`,
})

const fixtures: Record<LifecycleType, WebEvent[]> = {
  consumable: [
    event('consumable', 'c1', '2026-01-01', { quantity: 2, cost: 10 }),
    event('consumable', 'c2', '2026-01-31', { quantity: 4, cost: 14 }),
    event('consumable', 'c3', '2026-03-02', { quantity: 3, cost: 12 }),
    event('consumable', 'c4', '2026-04-01', { quantity: 5, cost: 16 }),
  ],
  recurringActivity: [
    event('recurringActivity', 'r1', '2026-01-05', { cost: 80, serviceProvider: 'A' }),
    event('recurringActivity', 'r2', '2026-02-04', { cost: 90, serviceProvider: 'B' }),
    event('recurringActivity', 'r3', '2026-03-06', { cost: 100, serviceProvider: 'C' }),
    event('recurringActivity', 'r4', '2026-04-05', { cost: 110, serviceProvider: 'D' }),
  ],
  durable: [
    event('durable', 'usage-1', '2026-06-01'),
    event('durable', 'maintenance-1', '2026-07-01', { notes: '保养' }),
    event('durable', 'usage-2', '2026-08-01'),
  ],
  renewal: [
    event('renewal', 'n1', '2024-08-20', { expiryDate: '2025-08-20', cost: 100, autoRenew: false }),
    event('renewal', 'n2', '2025-08-20', { expiryDate: '2026-08-20', cost: 120, autoRenew: false }),
    event('renewal', 'n3', '2026-08-01', { expiryDate: '2027-08-20', cost: 140, autoRenew: true }),
  ],
}

describe('Web and WeChat lifecycle parity contract', () => {
  beforeEach(() => vi.setSystemTime(new Date('2026-08-07T12:00:00')))
  afterEach(() => vi.useRealTimers())

  it('keeps lifecycle metadata, defaults, visuals and summaries equivalent', () => {
    expect(wechatOrder).toEqual(webOrder)
    expect(wechatIconName).toEqual(webIconName)
    for (const type of types) {
      expect(wechatTypes[type]).toEqual(webTypes[type])
      expect(wechatDefaultRules(type)).toEqual(webDefaultRules(type))
      expect(wechatRuleSummary(wechatDefaultRules(type))).toBe(webRuleSummary(webDefaultRules(type)))
    }
  })

  it.each(types)('keeps %s trend data equivalent', type => {
    const webItem = item(type)
    const webEvents = fixtures[type]
    expect(wechatTrend(webItem as unknown as WechatItem, webEvents as unknown as WechatEvent[], '2026-08-12')).toEqual(webTrend(webItem, webEvents, '2026-08-12'))
  })

  it('round-trips the same backup code across Web and WeChat codecs', () => {
    const data = { schemaVersion: 4, items: types.map(type => item(type)), events: Object.values(fixtures).flat(), templates: webOrder.map(type => ({ type })) }
    const webCode = webEncodeBackupCode(data)
    const wechatCode = wechatEncodeBackupCode(data)
    expect(webCode).toBe(wechatCode)
    expect(webDecodeBackupCode(wechatCode)).toEqual({ ok: true, value: data })
    expect(wechatDecodeBackupCode(webCode)).toEqual({ ok: true, value: data })
    const [prefix, payload, checksum] = webCode.split('.')
    const replacement = payload[0] === 'A' ? 'B' : 'A'
    const damaged = `${prefix}.${replacement}${payload.slice(1)}.${checksum}`
    expect(webDecodeBackupCode(damaged)).toEqual({ ok: false, reason: 'checksum' })
    expect(wechatDecodeBackupCode(damaged)).toEqual({ ok: false, reason: 'checksum' })
  })

  it.each(types)('keeps %s status and lifecycle analysis equivalent', type => {
    const webItem = item(type)
    const webEvents = fixtures[type]
    const wechatItem = webItem as unknown as WechatItem
    const wechatEvents = webEvents as unknown as WechatEvent[]
    expect(wechatStatuses(wechatItem, wechatEvents).map(({ severity, title, reason }) => ({ severity, title, reason }))).toEqual(
      webStatuses(webItem, webEvents).map(({ severity, title, reason }) => ({ severity, title, reason })),
    )
    const webResult = webAnalysis(webItem, webEvents)
    const wechatResult = wechatAnalysis(wechatItem, wechatEvents)
    expect(Object.fromEntries(analysisKeys.map(key => [key, wechatResult[key]]))).toEqual(Object.fromEntries(analysisKeys.map(key => [key, webResult[key]])))
  })

  it.each(['consumable', 'recurringActivity'] as const)('keeps %s recommendations equivalent', type => {
    const webItem = item(type)
    const webEvents = fixtures[type]
    expect(wechatRecommendation(webItem as unknown as WechatItem, webEvents as unknown as WechatEvent[], wechatDefaultRules(type))).toEqual(
      webRecommendation(webItem, webEvents, webDefaultRules(type)),
    )
  })

  it('keeps durable held-day and value calculations equivalent', () => {
    const webItem = item('durable')
    const webEvents = fixtures.durable
    const wechatItem = webItem as unknown as WechatItem
    const wechatEvents = webEvents as unknown as WechatEvent[]
    expect(wechatHeldDays(wechatItem)).toBe(webHeldDays(webItem))
    expect(wechatAverageCost(wechatItem, 'ownershipDays', wechatEvents)).toBe(webAverageCost(webItem, 'ownershipDays', webEvents))
    expect(wechatAverageCost(wechatItem, 'usageCount', wechatEvents)).toBe(webAverageCost(webItem, 'usageCount', webEvents))
  })

  it.each(types)('does not let legacy category affect %s domain results', type => {
    const original = item(type)
    const changed = { ...original, category: original.category === '家电' ? '其他' as const : '家电' as const }
    expect(webAnalysis(changed, fixtures[type])).toEqual(webAnalysis(original, fixtures[type]))
    expect(webStatuses(changed, fixtures[type])).toEqual(webStatuses(original, fixtures[type]))
  })

  it('keeps event metadata fields scoped to their lifecycle event type', () => {
    const input = { date: '2026-08-12', quantity: 2, serviceProvider: 'A', expiryDate: '2027-08-12', autoRenew: false }
    expect(webEventMetadata(input, 'restock')).toEqual({ quantity: 2 })
    expect(wechatEventMetadata(input, 'restock')).toEqual({ quantity: 2 })
    expect(webEventMetadata(input, 'renewed')).toEqual({ expiryDate: '2027-08-12', autoRenew: false })
    expect(wechatEventMetadata(input, 'renewed')).toEqual({ expiryDate: '2027-08-12', autoRenew: false })
  })
})
