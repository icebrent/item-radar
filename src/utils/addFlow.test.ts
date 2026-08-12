import { describe, expect, it } from 'vitest'
import { existingItemStep, initialAddStep, newItemStep, previousAddStep } from './addFlow'

describe('two-step add flow', () => {
  it('starts with object selection and only enters a form after a choice', () => {
    expect(initialAddStep()).toEqual({ kind: 'choose' })
    expect(newItemStep()).toEqual({ kind: 'new' })
    expect(existingItemStep('item-1')).toEqual({ kind: 'existing', itemId: 'item-1' })
    expect(previousAddStep()).toEqual({ kind: 'choose' })
  })
})
