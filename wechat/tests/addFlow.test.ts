import { describe, expect, it } from 'vitest'
import { existingItemStep, initialAddStep, newItemStep, previousAddStep } from '../miniprogram/utils/addFlow'

describe('wechat two-step add flow', () => {
  it('starts with object selection and returns there from either form', () => {
    expect(initialAddStep()).toBe('choose')
    expect(newItemStep()).toBe('new')
    expect(existingItemStep()).toBe('existing')
    expect(previousAddStep()).toBe('choose')
  })
})
