import type { Item, ItemEvent, LifecycleRecordInput } from '../models/types'

export const eventLabel = (type: ItemEvent['type']) => ({ maintenance: '完成维护', restock: '补货', completed: '已完成', renewed: '续期', usage: '使用一次' }[type])

export function eventDescription(type: ItemEvent['type'], input: LifecycleRecordInput, item: Item) {
  if (type === 'restock') return input.quantity === undefined ? '记录补货' : `补货 ${input.quantity}${item.unit ?? ''}`
  if (type === 'completed') return input.serviceProvider ? `已完成 · ${input.serviceProvider}` : '已完成'
  if (type === 'renewed') return input.expiryDate ? `续期 · 新到期日 ${input.expiryDate}` : '续期'
  return type === 'maintenance' ? '完成维护' : '使用一次'
}

export function eventTypeFor(item: Item, input: LifecycleRecordInput): ItemEvent['type'] {
  if (item.lifecycleType === 'consumable') return 'restock'
  if (item.lifecycleType === 'recurringActivity') return 'completed'
  if (item.lifecycleType === 'renewal') return 'renewed'
  return input.action === 'maintenance' ? 'maintenance' : 'usage'
}

export function eventMetadata(input: LifecycleRecordInput, type?: ItemEvent['type']) {
  const metadata: Record<string, unknown> = {}
  if ((type === undefined || type === 'restock') && input.quantity !== undefined) metadata.quantity = input.quantity
  if (input.cost !== undefined) metadata.cost = input.cost
  if (input.notes) metadata.notes = input.notes
  if ((type === undefined || type === 'completed') && input.serviceProvider) metadata.serviceProvider = input.serviceProvider
  if ((type === undefined || type === 'renewed') && input.expiryDate) metadata.expiryDate = input.expiryDate
  if ((type === undefined || type === 'renewed') && input.autoRenew !== undefined) metadata.autoRenew = input.autoRenew
  return metadata
}

export function eventInput(event: ItemEvent): LifecycleRecordInput {
  return {
    date: event.date,
    quantity: typeof event.metadata?.quantity === 'number' ? event.metadata.quantity : undefined,
    cost: typeof event.metadata?.cost === 'number' ? event.metadata.cost : undefined,
    notes: typeof event.metadata?.notes === 'string' ? event.metadata.notes : undefined,
    serviceProvider: typeof event.metadata?.serviceProvider === 'string' ? event.metadata.serviceProvider : undefined,
    expiryDate: typeof event.metadata?.expiryDate === 'string' ? event.metadata.expiryDate : undefined,
    autoRenew: typeof event.metadata?.autoRenew === 'boolean' ? event.metadata.autoRenew : undefined,
    action: event.type === 'maintenance' ? 'maintenance' : event.type === 'usage' ? 'usage' : undefined,
  }
}

export function sortEvents(a: ItemEvent, b: ItemEvent) {
  return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
}

export function sortEventsByBusinessDateDesc(a: ItemEvent, b: ItemEvent) {
  return sortEvents(b, a)
}

export function rebuildItemState(item: Item, events: ItemEvent[]): Item {
  const relevant = events.filter(event => event.itemId === item.id).sort(sortEvents)
  const actionTypes: ItemEvent['type'][] = item.lifecycleType === 'consumable' ? ['restock'] : item.lifecycleType === 'recurringActivity' ? ['completed'] : item.lifecycleType === 'renewal' ? ['renewed'] : ['usage', 'maintenance']
  const latestAction = relevant.filter(event => actionTypes.includes(event.type)).at(-1)
  const latestRenewal = relevant.filter(event => event.type === 'renewed').at(-1)
  return {
    ...item,
    lifecycleState: {
      ...item.lifecycleState,
      lastActionAt: latestAction?.date,
      expiryDate: latestRenewal && typeof latestRenewal.metadata?.expiryDate === 'string' ? latestRenewal.metadata.expiryDate : item.lifecycleType === 'renewal' ? undefined : item.lifecycleState?.expiryDate,
      autoRenew: latestRenewal && typeof latestRenewal.metadata?.autoRenew === 'boolean' ? latestRenewal.metadata.autoRenew : item.rules.kind === 'renewal' ? item.rules.autoRenew : item.lifecycleState?.autoRenew,
    },
  }
}
