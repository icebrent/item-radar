import type { Item, ItemEvent } from '../models/types'

export const hasAmount = (...values: Array<number | undefined>) => values.some(value => value !== undefined)
export const currencySupportsAmounts = (currency: string, ...values: Array<number | undefined>) => !hasAmount(...values) || currency.trim().length > 0
export const itemHasAmount = (item: Item, events: ItemEvent[]) => item.purchasePrice !== undefined || events.some(event => event.itemId === item.id && typeof event.metadata?.cost === 'number')
export const requiresCurrencyConfirmation = (item: Item, events: ItemEvent[], nextCurrency: string) => itemHasAmount(item, events) && nextCurrency.trim() !== item.currency
