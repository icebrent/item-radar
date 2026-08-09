import { describe, expect, it } from 'vitest'
import { detailSourceFor } from './navigation'

describe('detail navigation context', () => {
  it('returns to the actual list-like source and treats creation as an Items task', () => {
    expect(detailSourceFor('radar')).toBe('radar')
    expect(detailSourceFor('items')).toBe('items')
    expect(detailSourceFor('history')).toBe('history')
    expect(detailSourceFor('add')).toBe('items')
  })
})
