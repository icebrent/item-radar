import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultRules } from '../miniprogram/models/lifecycle'

describe('wechat item repository currency writes', () => {
  const values = new Map<string, unknown>()

  beforeEach(() => {
    values.clear()
    vi.resetModules()
    vi.stubGlobal('wx', {
      getStorageSync: (key: string) => values.get(key),
      setStorageSync: (key: string, value: unknown) => values.set(key, value),
      removeStorageSync: (key: string) => values.delete(key),
    })
  })

  it('sets the item currency atomically when the first cost is recorded', async () => {
    const { itemRepository } = await import('../miniprogram/services/itemRepository')
    const data = itemRepository.load()
    const template = data.templates.find(value => value.lifecycleType === 'consumable')!
    const id = itemRepository.createItem({ name: '无金额物品', currency: '', template, rules: defaultRules('consumable'), unit: '份', initialRecord: { date: '2026-08-11' } })

    expect(itemRepository.addActivity(id, { date: '2026-08-12', cost: 0 })).toBe(false)
    expect(itemRepository.load().events).toHaveLength(1)

    expect(itemRepository.addActivity(id, { date: '2026-08-12', cost: 0 }, { itemCurrency: 'USD' })).toBe(true)
    const saved = itemRepository.load()
    expect(saved.items.find(item => item.id === id)?.currency).toBe('USD')
    expect(saved.items.find(item => item.id === id)?.category).toBe('其他')
    expect(saved.events[0].metadata).toEqual({ cost: 0 })
    expect(saved.events[0].metadata).not.toHaveProperty('currency')
  })

  it('creates one first lifecycle event for every lifecycle type', async () => {
    const { itemRepository } = await import('../miniprogram/services/itemRepository')
    const data = itemRepository.load()
    const inputs = {
      consumable: { date: '2026-08-01', quantity: 2, cost: 20, notes: '首次补货', action: 'usage' as const },
      recurringActivity: { date: '2026-08-02', serviceProvider: 'A', cost: 30, notes: '首次完成', action: 'usage' as const },
      durable: { date: '2026-08-03', cost: 2400.5, notes: '首次购买' },
      renewal: { date: '2026-08-04', expiryDate: '2027-08-04', cost: 40, notes: '首次续期', autoRenew: false, action: 'usage' as const },
    }

    for (const lifecycleType of ['consumable', 'recurringActivity', 'durable', 'renewal'] as const) {
      const template = data.templates.find(value => value.lifecycleType === lifecycleType)!
      itemRepository.createItem({
        name: lifecycleType,
        currency: '人民币',
        template,
        rules: defaultRules(lifecycleType),
        purchaseDate: lifecycleType === 'durable' ? inputs.durable.date : undefined,
        purchasePrice: lifecycleType === 'durable' ? inputs.durable.cost : undefined,
        notes: lifecycleType === 'durable' ? inputs.durable.notes : undefined,
        initialRecord: inputs[lifecycleType],
      })
    }

    const saved = itemRepository.load()
    expect(saved.events).toHaveLength(4)
    expect(Object.fromEntries(saved.events.map(event => [saved.items.find(item => item.id === event.itemId)?.lifecycleType, event.type]))).toEqual({
      consumable: 'restock',
      recurringActivity: 'completed',
      durable: 'purchased',
      renewal: 'renewed',
    })
    const purchase = saved.events.find(event => event.type === 'purchased')!
    expect(purchase.date).toBe('2026-08-03')
    expect(purchase.description).toBe('购买')
    expect(purchase.metadata).toEqual({ cost: 2400.5, notes: '首次购买' })
  })

  it('keeps the core purchase event read-only and synchronizes it from item edits', async () => {
    const { itemRepository } = await import('../miniprogram/services/itemRepository')
    const data = itemRepository.load()
    const template = data.templates.find(value => value.lifecycleType === 'durable')!
    const id = itemRepository.createItem({ name: '相机', currency: '人民币', template, rules: defaultRules('durable'), purchaseDate: '2026-01-15', purchasePrice: 2400, notes: '首次购买', initialRecord: { date: '2026-01-15', cost: 2400, notes: '首次购买' } })
    const created = itemRepository.load()
    const purchase = created.events.find(event => event.itemId === id && event.type === 'purchased')!

    expect(itemRepository.updateEvent(purchase.id, { date: '2026-02-01', cost: 2000 })).toBe(false)
    itemRepository.deleteEvent(purchase.id)
    expect(itemRepository.load().events.some(event => event.id === purchase.id)).toBe(true)

    const item = itemRepository.load().items.find(value => value.id === id)!
    itemRepository.updateItem({ ...item, purchaseDate: '2026-02-01', purchasePrice: 2000, notes: '更正购买信息' })
    const updated = itemRepository.load().events.find(event => event.id === purchase.id)!
    expect(updated).toMatchObject({ date: '2026-02-01', type: 'purchased', description: '购买', metadata: { cost: 2000, notes: '更正购买信息' } })
  })
})
