import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultRules as webDefaultRules, lifecycleIconName as webIconName, lifecycleOrder as webOrder, lifecycleTypes as webTypes, ruleSummary as webRuleSummary } from '../models/lifecycle'
import type { Item as WebItem, ItemEvent as WebEvent, LifecycleType } from '../models/types'
import { createItemEvent as webCreateItemEvent, eventMetadata as webEventMetadata } from './events'
import { filterEventsByLifecycle as webFilterEvents } from './events'
import { averageCost as webAverageCost, cycleRecommendation as webRecommendation, getItemStatuses as webStatuses, heldDays as webHeldDays, lifecycleAnalysis as webAnalysis } from './status'
import { defaultRules as wechatDefaultRules, lifecycleIconName as wechatIconName, lifecycleOrder as wechatOrder, lifecycleTypes as wechatTypes, ruleSummary as wechatRuleSummary } from '../../wechat/miniprogram/models/lifecycle'
import { buildLifecycleTrend as webTrend } from './trendData'
import { buildLifecycleTrend as wechatTrend } from '../../wechat/miniprogram/utils/trendData'
import { formatTrendAxisValue as webTrendAxis, formatTrendPointValue as webTrendPoint, summarizeTrend as webTrendSummary } from './trendPresentation'
import { formatTrendAxisValue as wechatTrendAxis, formatTrendPointValue as wechatTrendPoint, summarizeTrend as wechatTrendSummary } from '../../wechat/miniprogram/utils/trendPresentation'
import { decodeBackupCode as webDecodeBackupCode, encodeBackupCode as webEncodeBackupCode } from './backupCode'
import { decodeBackupCode as wechatDecodeBackupCode, encodeBackupCode as wechatEncodeBackupCode } from '../../wechat/miniprogram/utils/backupCode'
import type { Item as WechatItem, ItemEvent as WechatEvent } from '../../wechat/miniprogram/models/types'
import { createItemEvent as wechatCreateItemEvent, eventMetadata as wechatEventMetadata } from '../../wechat/miniprogram/utils/events'
import { filterEventsByLifecycle as wechatFilterEvents } from '../../wechat/miniprogram/utils/events'
import { formatRoundedMoney as webRoundedMoney, formatRoundedNumber as webRoundedNumber } from './date'
import { formatRoundedMoney as wechatRoundedMoney, formatRoundedNumber as wechatRoundedNumber } from '../../wechat/miniprogram/utils/date'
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
  type: type === 'consumable' ? 'restock' : type === 'recurringActivity' ? 'completed' : type === 'renewal' ? 'renewed' : id.includes('purchase') ? 'purchased' : id.includes('maintenance') ? 'maintenance' : 'usage',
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
    event('durable', 'purchase-1', '2026-01-01', { cost: 2400, notes: '首次购买' }),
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

  it.each(types)('filters %s history by the owning item lifecycle', type => {
    const items = types.map(item)
    const events = Object.values(fixtures).flat()
    const expectedIds = fixtures[type].map(event => event.id)
    expect(webFilterEvents(events, items, type).map(event => event.id)).toEqual(expectedIds)
    expect(wechatFilterEvents(events as unknown as WechatEvent[], items as unknown as WechatItem[], type).map(event => event.id)).toEqual(expectedIds)
  })

  it('keeps durable usage and maintenance together in one history category', () => {
    const eventTypes = webFilterEvents(fixtures.durable, [item('durable')], 'durable').map(event => event.type)
    expect(eventTypes).toEqual(['purchased', 'usage', 'maintenance', 'usage'])
  })

  it('returns a sortable history copy without mutating AppData event order', () => {
    const events = [...fixtures.consumable].reverse()
    const originalIds = events.map(event => event.id)
    webFilterEvents(events, [item('consumable')], 'all').sort((a, b) => a.id.localeCompare(b.id))
    expect(events.map(event => event.id)).toEqual(originalIds)
  })

  it('rounds display-only average values without changing source precision', () => {
    const preciseEvents = [
      event('consumable', 'precise-1', '2026-01-01'),
      event('consumable', 'precise-2', '2026-01-02'),
      event('consumable', 'precise-3', '2026-01-04'),
    ]
    const preciseItem = item('consumable')
    expect(webAnalysis(preciseItem, preciseEvents).averageInterval).toBe(1.5)
    expect(wechatAnalysis(preciseItem as unknown as WechatItem, preciseEvents as unknown as WechatEvent[]).averageInterval).toBe(1.5)
    expect(webTrend(preciseItem, preciseEvents)).toMatchObject({ state: 'ready', average: 1.5 })
    expect(wechatTrend(preciseItem as unknown as WechatItem, preciseEvents as unknown as WechatEvent[])).toMatchObject({ state: 'ready', average: 1.5 })
    expect(webRoundedNumber(webAnalysis(preciseItem, preciseEvents).averageInterval!)).toBe('2')
    expect(wechatRoundedNumber(wechatAnalysis(preciseItem as unknown as WechatItem, preciseEvents as unknown as WechatEvent[]).averageInterval!)).toBe('2')
    expect(webRoundedNumber(2.5)).toBe('3')
    expect(wechatRoundedNumber(2.5)).toBe('3')
    expect(webRoundedMoney(19.51, 'USD')).toBe('20 USD')
    expect(wechatRoundedMoney(19.51, 'USD')).toBe('20 USD')
  })

  it('rounds derived trend values while preserving trend precision and original costs', () => {
    const intervalTrend = { state: 'ready' as const, kind: 'interval' as const, title: '补货间隔', points: [], latest: 2, average: 1.5 }
    const renewalTrend = { state: 'ready' as const, kind: 'renewalCost' as const, title: '续期费用', points: [], latest: 19.99, average: 19.505 }
    const expectations = [
      [webTrendSummary(intervalTrend, 'USD'), '最近一次间隔：2天 · 平均间隔：2天'],
      [webTrendSummary(renewalTrend, 'USD'), '最近一次费用：19.99 USD · 平均费用：20 USD'],
      [webTrendPoint('usageCost', 100 / 3, 'USD'), '33 USD'],
      [webTrendPoint('ownershipCost', 100 / 3, 'USD'), '33 USD'],
      [webTrendPoint('renewalCost', 19.99, 'USD'), '19.99 USD'],
      [webTrendAxis('interval', 1.5, 'USD'), '2天'],
    ]
    expect(expectations.map(([actual]) => actual)).toEqual(expectations.map(([, expected]) => expected))
    expect(wechatTrendSummary(intervalTrend, 'USD')).toBe(webTrendSummary(intervalTrend, 'USD'))
    expect(wechatTrendSummary(renewalTrend, 'USD')).toBe(webTrendSummary(renewalTrend, 'USD'))
    expect(wechatTrendPoint('usageCost', 100 / 3, 'USD')).toBe(webTrendPoint('usageCost', 100 / 3, 'USD'))
    expect(wechatTrendPoint('ownershipCost', 100 / 3, 'USD')).toBe(webTrendPoint('ownershipCost', 100 / 3, 'USD'))
    expect(wechatTrendPoint('renewalCost', 19.99, 'USD')).toBe(webTrendPoint('renewalCost', 19.99, 'USD'))
    expect(wechatTrendAxis('interval', 1.5, 'USD')).toBe(webTrendAxis('interval', 1.5, 'USD'))
    expect(intervalTrend.average).toBe(1.5)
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

  it.each(types)('creates the same first %s lifecycle event across clients', type => {
    const webItem = item(type)
    const input = type === 'consumable'
      ? { date: '2026-08-12', quantity: 2, cost: 20, notes: '首次补货', action: 'usage' as const }
      : type === 'recurringActivity'
        ? { date: '2026-08-12', serviceProvider: 'A', cost: 20, notes: '首次完成', action: 'usage' as const }
        : type === 'renewal'
          ? { date: '2026-08-12', expiryDate: '2027-08-12', cost: 20, notes: '首次续期', autoRenew: false, action: 'usage' as const }
          : { date: '2026-01-15', cost: 2400, notes: '首次购买' }
    const webEvent = webCreateItemEvent(webItem, input, 'event-1', stamp)
    const wechatEvent = wechatCreateItemEvent(webItem as unknown as WechatItem, input, 'event-1', stamp)
    expect(wechatEvent).toEqual(webEvent)
    expect(webEvent.type).toBe(type === 'consumable' ? 'restock' : type === 'recurringActivity' ? 'completed' : type === 'renewal' ? 'renewed' : 'purchased')
  })

  it('does not count a durable purchase as usage, maintenance or value-trend input', () => {
    const durable = item('durable')
    const analysis = webAnalysis(durable, fixtures.durable)
    expect(analysis.events.map(event => event.type)).toEqual(['usage', 'maintenance', 'usage'])
    expect(analysis.usageCount).toBe(2)
    expect(analysis.lastMaintenance).toBe('2026-07-01')
    expect(analysis.averageCost).toBeUndefined()
    expect(webTrend(durable, fixtures.durable, '2026-08-12')).toEqual(wechatTrend(durable as unknown as WechatItem, fixtures.durable as unknown as WechatEvent[], '2026-08-12'))
  })
})
