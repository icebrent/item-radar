import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultRules } from '../miniprogram/models/lifecycle'
import type { Item, ItemEvent } from '../miniprogram/models/types'
import { eventMetadata, rebuildItemState, sortEventsByBusinessDateDesc } from '../miniprogram/utils/events'
import { formatMoney } from '../miniprogram/utils/date'
import { toEventRow } from '../miniprogram/utils/viewModels'
import { currencySupportsAmounts, requiresCurrencyConfirmation } from '../miniprogram/utils/money'
import { actionableStatuses, getItemStatuses, lifecycleAnalysis } from '../miniprogram/utils/status'

const stamp = '2026-08-07T00:00:00.000Z'
const item = (overrides: Partial<Item> = {}): Item => ({ id: 'item-1', name: '测试物品', currency: '日元', category: '其他', templateId: 'template-consumable', lifecycleType: 'consumable', rules: defaultRules('consumable'), createdAt: stamp, updatedAt: stamp, ...overrides })
const event = (id: string, date: string, type: ItemEvent['type'] = 'restock', metadata?: Record<string, unknown>): ItemEvent => ({ id, itemId: 'item-1', type, date, createdAt: `${date}T00:00:00.000Z`, updatedAt: `${date}T00:00:00.000Z`, description: id, metadata })

describe('wechat lifecycle parity', () => {
  beforeEach(() => vi.setSystemTime(new Date('2026-08-07T12:00:00')))
  afterEach(() => vi.useRealTimers())
  it('keeps first, near-cycle and overdue states distinct', () => { expect(getItemStatuses(item(), [])[0].title).toBe('等待首次记录'); expect(getItemStatuses(item(), [event('near', '2026-07-11')])[0].severity).toBe('cycleSoon'); expect(getItemStatuses(item(), [event('due', '2026-07-08')])[0].severity).toBe('cycleDue') })
  it('keeps warranty warnings out of Radar and rebuilds renewal state', () => { const durable = item({ lifecycleType: 'durable', templateId: 'template-durable', rules: defaultRules('durable'), purchaseDate: '2026-01-01', lifecycleState: { warrantyEndsAt: '2026-08-10' } }); expect(actionableStatuses(durable, [], 'radar')).toEqual([]); const renewal = item({ lifecycleType: 'renewal', templateId: 'template-renewal', rules: defaultRules('renewal') }); const renewed = event('renewed', '2026-06-01', 'renewed', { expiryDate: '2027-06-01', autoRenew: true }); expect(rebuildItemState(renewal, [renewed]).lifecycleState).toMatchObject({ expiryDate: '2027-06-01', autoRenew: true }) })
  it('sorts by business date and calculates interval statistics', () => { const events = [event('older', '2026-01-01'), event('latest', '2026-03-01'), event('middle', '2026-02-01')]; expect([...events].sort(sortEventsByBusinessDateDesc).map(value => value.id)).toEqual(['latest', 'middle', 'older']); expect(lifecycleAnalysis(item(), events)).toMatchObject({ latestInterval: 28, averageInterval: 29.5 }) })
  it('inherits item currency without duplicating it on an event', () => { const usdItem = item({ currency: 'USD' }); const cnyItem = item({ id: 'item-2', currency: '人民币' }); const costEvent = event('cost', '2026-08-07', 'restock', { cost: 19.99 }); const cnyEvent = { ...event('cny', '2026-08-08', 'restock', { cost: 260 }), itemId: 'item-2' }; const data = { schemaVersion: 4 as const, items: [usdItem, cnyItem], events: [costEvent, cnyEvent], templates: [] }; expect(eventMetadata({ date: '2026-08-07', cost: 19.99 })).toEqual({ cost: 19.99 }); expect(toEventRow(costEvent, data).costLabel).toBe('19.99 USD'); expect(toEventRow(cnyEvent, data).costLabel).toBe('260 人民币'); expect(lifecycleAnalysis(usdItem, data.events).averageCost).toBe(19.99); expect(requiresCurrencyConfirmation(usdItem, [costEvent], '人民币')).toBe(true); expect(requiresCurrencyConfirmation(usdItem, [costEvent], 'USD')).toBe(false); expect(requiresCurrencyConfirmation(item({ currency: 'USD' }), [], '人民币')).toBe(false) })
  it('allows an empty currency only until an amount is recorded', () => { expect(currencySupportsAmounts('')).toBe(true); expect(currencySupportsAmounts('', 0)).toBe(false); expect(currencySupportsAmounts('USD', 0)).toBe(true) })
})
