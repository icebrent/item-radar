import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultRules } from '../miniprogram/models/lifecycle'
import { DEFAULT_NEW_ITEM_CURRENCY } from '../miniprogram/services/storage'
import { createNewItemDraft, initialRecordForNewItem } from '../miniprogram/utils/addItemDraft'

describe('wechat new item draft lifecycle', () => {
  beforeEach(() => vi.setSystemTime(new Date('2026-08-13T12:00:00')))
  afterEach(() => vi.useRealTimers())

  it('starts fresh after creating an item and entering the new-item flow again', () => {
    const creatingA = createNewItemDraft()
    Object.assign(creatingA, {
      name: 'A',
      currency: 'USD',
      recordCurrency: 'EUR',
      type: 'renewal',
      rules: defaultRules('renewal'),
      unit: '箱',
      rulesOpen: true,
      error: 'old error',
      errorField: 'name',
      form: {
        ...creatingA.form,
        date: '2026-01-02',
        cost: '99.5',
        notes: 'old notes',
        quantity: '3',
        serviceProvider: 'old provider',
        expiryDate: '2027-01-02',
        autoRenew: true,
        warrantyEndsAt: '2028-01-02',
        model: 'old model',
        purchasePrice: '299.5',
        action: 'maintenance',
      },
    })

    const afterSuccessfulCreate = createNewItemDraft()
    const nextNewItemEntry = createNewItemDraft()

    expect(afterSuccessfulCreate).toEqual(nextNewItemEntry)
    expect(nextNewItemEntry).toMatchObject({
      name: '',
      currency: DEFAULT_NEW_ITEM_CURRENCY,
      recordCurrency: '',
      type: 'consumable',
      rules: defaultRules('consumable'),
      unit: '份',
      rulesOpen: false,
      error: '',
      errorField: '',
      form: {
        date: '2026-08-13',
        cost: '',
        notes: '',
        quantity: '',
        serviceProvider: '',
        expiryDate: '',
        autoRenew: false,
        warrantyEndsAt: '',
        model: '',
        purchasePrice: '',
        action: 'usage',
      },
    })
    expect(nextNewItemEntry.form).not.toBe(afterSuccessfulCreate.form)
    expect(nextNewItemEntry.rules).not.toBe(afterSuccessfulCreate.rules)
  })

  it('maps a durable purchase date, price and notes to its first lifecycle record', () => {
    const draft = createNewItemDraft()
    draft.form.date = '2026-01-15'
    draft.form.purchasePrice = '2400.5'
    draft.form.notes = '首次购买'
    expect(initialRecordForNewItem('durable', draft.form)).toEqual({ date: '2026-01-15', cost: 2400.5, notes: '首次购买' })
  })
})
