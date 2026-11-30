import { describe, expect, it } from 'vitest'
import { compileExpressions, validate, type Element } from './netlist'
import { optimize } from './optimize'
import { firstMismatch, tableFromNetlist } from './table'

const seeded = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 2 ** 32)

describe('optimize', () => {
  it('shrinks a wasteful circuit and never changes its function', () => {
    const els = compileExpressions('out = (a and b) or (a and not b and c) or (a and b and c)', 3, 1)
    const table = tableFromNetlist(els, 3, 1)
    const out = optimize(els, 3, 1, 1500, seeded(7))
    validate(out, 3, 1)
    expect(out.length).toBeLessThan(els.length)
    expect(firstMismatch(out, table, 3, 1)).toBe(-1)
  })
  it('preserves random multi-output circuits', () => {
    const rand = seeded(42)
    for (let k = 0; k < 25; k++) {
      const els: Element[] = Array.from({ length: 12 }, (_, i) => ({ op: 'NAND', a: Math.floor(rand() * (6 + i)), b: Math.floor(rand() * (6 + i)) }))
      const table = tableFromNetlist(els, 4, 3)
      const out = optimize(els, 4, 3, 40, rand)
      validate(out, 4, 3)
      expect(out.length).toBeLessThanOrEqual(els.length)
      expect(firstMismatch(out, table, 4, 3)).toBe(-1)
    }
  })
})
