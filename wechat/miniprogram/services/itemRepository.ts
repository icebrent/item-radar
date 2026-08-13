import { LEGACY_CATEGORY, type AppData, type CreateItemInput, type Item, type ItemEvent, type LifecycleRecordInput, type LifecycleRules } from '../models/types'
import { nowIso, uid } from '../utils/date'
import { eventDescription, eventMetadata, eventTypeFor, rebuildItemState } from '../utils/events'
import { persistence } from './storage'

const save = (data: AppData) => { persistence.save(data); return data }
const makeEvent = (item: Item, input: LifecycleRecordInput): ItemEvent => {
  const stamp = nowIso()
  const type = eventTypeFor(item, input)
  return { id: uid(), itemId: item.id, type, date: input.date, createdAt: stamp, updatedAt: stamp, description: eventDescription(type, input, item), metadata: eventMetadata(input, type) }
}

export const itemRepository = {
  load: () => persistence.load(),
  replaceData(data: AppData) { persistence.save(data) },
  createItem(input: CreateItemInput): string {
    const data = persistence.load()
    const currency = input.currency.trim()
    if (currency.length > 24 || ((input.purchasePrice !== undefined || input.initialRecord?.cost !== undefined) && !currency)) throw new Error('Invalid item currency')
    const stamp = nowIso()
    let item: Item = { id: uid(), name: input.name, currency, category: LEGACY_CATEGORY, templateId: input.template.id, lifecycleType: input.template.lifecycleType, rules: input.rules, unit: input.unit, purchaseDate: input.purchaseDate, purchasePrice: input.purchasePrice, notes: input.notes, lifecycleState: { model: input.model, warrantyEndsAt: input.warrantyEndsAt }, createdAt: stamp, updatedAt: stamp }
    const event = input.initialRecord ? makeEvent(item, input.initialRecord) : undefined
    if (event) item = rebuildItemState(item, [event])
    save({ ...data, items: [...data.items, item], events: event ? [event, ...data.events] : data.events })
    return item.id
  },
  addActivity(itemId: string, input: LifecycleRecordInput, options?: { itemCurrency?: string }): boolean {
    const data = persistence.load()
    const item = data.items.find(candidate => candidate.id === itemId)
    if (!item || (item.lifecycleType === 'renewal' && !input.expiryDate)) return false
    const currency = (options?.itemCurrency ?? item.currency).trim()
    if (currency.length > 24 || (input.cost !== undefined && !currency)) return false
    const event = makeEvent({ ...item, currency }, input)
    const events = [event, ...data.events]
    save({ ...data, events, items: data.items.map(candidate => candidate.id === itemId ? { ...rebuildItemState({ ...candidate, currency }, events), updatedAt: nowIso() } : candidate) })
    return true
  },
  updateItem(item: Item) {
    const data = persistence.load()
    const hasAmount = item.purchasePrice !== undefined || data.events.some(event => event.itemId === item.id && typeof event.metadata?.cost === 'number')
    if (item.currency.trim().length > 24 || (hasAmount && !item.currency.trim())) throw new Error('Invalid item currency')
    save({ ...data, items: data.items.map(candidate => candidate.id === item.id ? { ...item, currency: item.currency.trim(), updatedAt: nowIso() } : candidate) })
  },
  updateRules(itemId: string, rules: LifecycleRules) {
    const data = persistence.load()
    save({ ...data, items: data.items.map(item => item.id === itemId ? { ...item, rules, lifecycleState: rules.kind === 'renewal' ? { ...item.lifecycleState, autoRenew: rules.autoRenew } : item.lifecycleState, updatedAt: nowIso() } : item) })
  },
  updateEvent(eventId: string, input: LifecycleRecordInput, options?: { itemCurrency?: string }): boolean {
    const data = persistence.load()
    const existing = data.events.find(event => event.id === eventId)
    const item = data.items.find(candidate => candidate.id === existing?.itemId)
    if (!existing || !item || (existing.type === 'renewed' && !input.expiryDate)) return false
    const currency = (options?.itemCurrency ?? item.currency).trim()
    if (currency.length > 24 || (input.cost !== undefined && !currency)) return false
    const updated: ItemEvent = { ...existing, date: input.date, updatedAt: nowIso(), description: eventDescription(existing.type, input, { ...item, currency }), metadata: eventMetadata(input, existing.type) }
    const events = data.events.map(event => event.id === eventId ? updated : event)
    save({ ...data, events, items: data.items.map(candidate => candidate.id === item.id ? { ...rebuildItemState({ ...candidate, currency }, events), updatedAt: nowIso() } : candidate) })
    return true
  },
  deleteEvent(eventId: string) {
    const data = persistence.load()
    const target = data.events.find(event => event.id === eventId)
    if (!target) return
    const events = data.events.filter(event => event.id !== eventId)
    save({ ...data, events, items: data.items.map(item => item.id === target.itemId ? { ...rebuildItemState(item, events), updatedAt: nowIso() } : item) })
  },
  deleteItem(itemId: string) {
    const data = persistence.load()
    save({ ...data, items: data.items.filter(item => item.id !== itemId), events: data.events.filter(event => event.itemId !== itemId) })
  },
  clearAll() { persistence.save({ ...persistence.load(), items: [], events: [] }) },
}
