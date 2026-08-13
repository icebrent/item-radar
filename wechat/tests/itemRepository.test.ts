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
    const id = itemRepository.createItem({ name: '无金额物品', currency: '', template, rules: defaultRules('consumable'), unit: '份' })

    expect(itemRepository.addActivity(id, { date: '2026-08-12', cost: 0 })).toBe(false)
    expect(itemRepository.load().events).toHaveLength(0)

    expect(itemRepository.addActivity(id, { date: '2026-08-12', cost: 0 }, { itemCurrency: 'USD' })).toBe(true)
    const saved = itemRepository.load()
    expect(saved.items.find(item => item.id === id)?.currency).toBe('USD')
    expect(saved.items.find(item => item.id === id)?.category).toBe('其他')
    expect(saved.events[0].metadata).toEqual({ cost: 0 })
    expect(saved.events[0].metadata).not.toHaveProperty('currency')
  })
})
