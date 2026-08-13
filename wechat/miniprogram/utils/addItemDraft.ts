import { defaultRules } from '../models/lifecycle'
import type { LifecycleRecordInput, LifecycleRules, LifecycleType } from '../models/types'
import { DEFAULT_NEW_ITEM_CURRENCY } from '../services/storage'
import { today } from './date'

export interface AddItemForm {
  date: string
  cost: string
  notes: string
  quantity: string
  serviceProvider: string
  expiryDate: string
  autoRenew: boolean
  warrantyEndsAt: string
  model: string
  purchasePrice: string
  action: 'usage' | 'maintenance'
}

export interface NewItemDraft {
  name: string
  currency: string
  recordCurrency: string
  type: LifecycleType
  rules: LifecycleRules
  unit: string
  form: AddItemForm
  rulesOpen: boolean
  error: string
  errorField: string
}

export const createBlankAddItemForm = (): AddItemForm => ({
  date: today(),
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
})

export const createNewItemDraft = (): NewItemDraft => ({
  name: '',
  currency: DEFAULT_NEW_ITEM_CURRENCY,
  recordCurrency: '',
  type: 'consumable',
  rules: defaultRules('consumable'),
  unit: '份',
  form: createBlankAddItemForm(),
  rulesOpen: false,
  error: '',
  errorField: '',
})

export const initialRecordForNewItem = (type: LifecycleType, form: AddItemForm): LifecycleRecordInput => type === 'durable'
  ? {
      date: form.date,
      cost: form.purchasePrice === '' ? undefined : Number(form.purchasePrice),
      notes: form.notes.trim() || undefined,
    }
  : {
      date: form.date,
      cost: form.cost === '' ? undefined : Number(form.cost),
      notes: form.notes.trim() || undefined,
      quantity: form.quantity === '' ? undefined : Number(form.quantity),
      serviceProvider: form.serviceProvider.trim() || undefined,
      expiryDate: form.expiryDate || undefined,
      autoRenew: form.autoRenew,
      action: form.action,
    }
