import { describe, expect, it } from 'vitest'
import { escapeLike, escapeLikeInOr } from '@/lib/escape-like'

describe('escape-like', () => {
  it('escapa comodines con barra simple para filtros .or()', () => {
    expect(escapeLikeInOr('100%_test\\a')).toBe('100\\%\\_test\\\\a')
  })

  it('escapa comodines con barra doble para filtros .ilike() directos', () => {
    expect(escapeLike('50%_ok\\x')).toBe('50\\\\%\\\\_ok\\\\\\x')
  })
})
