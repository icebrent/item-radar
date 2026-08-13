import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultRules } from '../models/lifecycle'
import type { Item, ItemEvent } from '../models/types'
import { eventMetadata, rebuildItemState, sortEventsByBusinessDateDesc, syncPurchasedEvent } from './events'
import { formatMoney } from './date'
import { actionableStatuses, getItemStatuses, lifecycleAnalysis } from './status'
import { buildLifecycleTrend } from './trendData'
import { currencySupportsAmounts, requiresCurrencyConfirmation } from './money'

const stamp = '2026-08-07T00:00:00.000Z'
const baseItem = (overrides: Partial<Item> = {}): Item => ({
  id: 'item-1',
  name: '测试物品',
  currency: '日元',
  category: '其他',
  templateId: 'template-consumable',
  lifecycleType: 'consumable',
  rules: defaultRules('consumable'),
  createdAt: stamp,
  updatedAt: stamp,
  ...overrides,
})
const record = (id: string, date: string, type: ItemEvent['type'] = 'restock', metadata?: Record<string, unknown>): ItemEvent => ({
  id,
  itemId: 'item-1',
  type,
  date,
  createdAt: `${date}T00:00:00.000Z`,
  updatedAt: `${date}T00:00:00.000Z`,
  description: id,
  metadata,
})

describe('item lifecycle domain behavior', () => {
  beforeEach(() => vi.setSystemTime(new Date('2026-08-07T12:00:00')))
  afterEach(() => vi.useRealTimers())

  it('keeps first-record, near-cycle and overdue cycle states distinct', () => {
    const item = baseItem()
    expect(getItemStatuses(item, [])[0].title).toBe('等待首次记录')
    expect(getItemStatuses(item, [record('near', '2026-07-11')])[0].severity).toBe('cycleSoon')
    expect(getItemStatuses(item, [record('due', '2026-07-08')])[0].severity).toBe('cycleDue')
  })

  it('keeps warranty warnings detail-only', () => {
    const item = baseItem({
      lifecycleType: 'durable',
      templateId: 'template-durable',
      rules: defaultRules('durable'),
      purchaseDate: '2026-01-01',
      lifecycleState: { warrantyEndsAt: '2026-08-10' },
    })

    expect(getItemStatuses(item, [])[0].title).toBe('保修即将结束')
    expect(actionableStatuses(item, [], 'radar')).toEqual([])
    expect(actionableStatuses(item, [], 'detail')).toHaveLength(1)
  })

  it('rebuilds renewal state from the latest remaining business event', () => {
    const item = baseItem({
      lifecycleType: 'renewal',
      templateId: 'template-renewal',
      rules: defaultRules('renewal'),
    })
    const older = record('older', '2026-01-01', 'renewed', { expiryDate: '2027-01-01', autoRenew: false })
    const latest = record('latest', '2026-06-01', 'renewed', { expiryDate: '2027-06-01', autoRenew: true })

    expect(rebuildItemState(item, [latest, older]).lifecycleState).toMatchObject({
      lastActionAt: '2026-06-01',
      expiryDate: '2027-06-01',
      autoRenew: true,
    })
    expect(rebuildItemState(item, [older]).lifecycleState).toMatchObject({
      lastActionAt: '2026-01-01',
      expiryDate: '2027-01-01',
      autoRenew: false,
    })
  })

  it('sorts display history by business date and produces interval analytics', () => {
    const events = [record('older', '2026-01-01'), record('latest', '2026-03-01'), record('middle', '2026-02-01')]
    expect([...events].sort(sortEventsByBusinessDateDesc).map((event) => event.id)).toEqual(['latest', 'middle', 'older'])

    const analysis = lifecycleAnalysis(baseItem(), events)
    expect(analysis.latestInterval).toBe(28)
    expect(analysis.averageInterval).toBe(29.5)

    expect(buildLifecycleTrend(baseItem(), events)).toMatchObject({
      state: 'ready',
      kind: 'interval',
      latest: 28,
      average: 29.5,
    })
  })

  it('keeps currency on the item while event costs remain plain numbers', () => {
    expect(eventMetadata({ date: '2026-08-07', cost: 19.99 })).toEqual({ cost: 19.99 })
    expect(formatMoney(19.99, baseItem({ currency: 'USD' }).currency)).toBe('19.99 USD')
    expect(formatMoney(260, baseItem({ currency: '人民币' }).currency)).toBe('260 人民币')
    const priced = baseItem({ purchasePrice: 10000 })
    expect(requiresCurrencyConfirmation(priced, [], '人民币')).toBe(true)
    expect(requiresCurrencyConfirmation(priced, [], '日元')).toBe(false)
    expect(requiresCurrencyConfirmation(baseItem(), [], 'USD')).toBe(false)
    const ownCost = record('own', '2026-08-01', 'restock', { cost: 10 })
    const otherCost = { ...record('other', '2026-08-02', 'restock', { cost: 999 }), itemId: 'item-2' }
    expect(lifecycleAnalysis(baseItem(), [ownCost, otherCost]).averageCost).toBe(10)
  })

  it('allows an empty currency only until an amount is recorded', () => {
    expect(currencySupportsAmounts('')).toBe(true)
    expect(currencySupportsAmounts('', 0)).toBe(false)
    expect(currencySupportsAmounts('USD', 0)).toBe(true)
  })

  it('keeps purchase history synchronized without changing durable activity statistics', () => {
    const item = baseItem({ lifecycleType: 'durable', templateId: 'template-durable', rules: defaultRules('durable'), purchaseDate: '2026-01-15', purchasePrice: 2400, notes: '首次购买' })
    const purchased = record('purchase', '2026-01-15', 'purchased', { cost: 2400, notes: '首次购买' })
    const usage = record('usage', '2026-02-01', 'usage')
    const maintenance = record('maintenance', '2026-03-01', 'maintenance')
    const analysis = lifecycleAnalysis(item, [purchased, usage, maintenance])
    expect(analysis.events.map(event => event.type)).toEqual(['usage', 'maintenance'])
    expect(analysis.usageCount).toBe(1)
    expect(analysis.lastMaintenance).toBe('2026-03-01')

    const changed = { ...item, purchaseDate: '2026-01-20', purchasePrice: 2000, notes: '更正购买信息' }
    expect(syncPurchasedEvent(purchased, changed, '2026-08-13T00:00:00.000Z')).toMatchObject({ date: '2026-01-20', type: 'purchased', description: '购买', metadata: { cost: 2000, notes: '更正购买信息' } })
  })
})
