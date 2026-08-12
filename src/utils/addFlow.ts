export type AddStep = { kind: 'choose' } | { kind: 'new' } | { kind: 'existing'; itemId: string }
export const initialAddStep = (): AddStep => ({ kind: 'choose' })
export const newItemStep = (): AddStep => ({ kind: 'new' })
export const existingItemStep = (itemId: string): AddStep => ({ kind: 'existing', itemId })
export const previousAddStep = (): AddStep => initialAddStep()
