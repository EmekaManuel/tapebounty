import { describe, expect, it } from 'vitest'
import { compileExpressions, decode, encode, parseSolution, simulate, stats, toIdentifier, type Element } from './netlist'
import { firstMismatch, inputBytes, tableFromFunction, tableFromNetlist } from './table'

describe('binary format', () => {
  it('round-trips the on-chain BBBFi circuit #1 netlist', () => {
    const hex = '0x00000002000003000000060000060000000400000500000008000008000000070000090000000a00000a' as const
    const els = decode(hex)
    expect(els).toHaveLength(6)
    expect(encode(els)).toBe(hex)
    // only 0x0f -> 1
    for (let x = 0; x < 16; x++) expect(simulate(els, 4, 1, BigInt(x))).toBe(x === 15 ? 1n : 0n)
  })

  it('round-trips LATCH and REF', () => {
    const els: Element[] = [
      { op: 'LATCH', d: 2 },
      { op: 'REF', cpu: '0x9de448a1ce9537d24199b3b5355239d73aa6f591', id: 1n, ins: [2, 3, 4, 5], nOut: 1 },
    ]
    expect(decode(encode(els))).toEqual(els)
  })
})

describe('expression compiler', () => {
  const check = (src: string, nIn: number, nOut: number, f: string) => {
    const els = compileExpressions(src, nIn, nOut)
    expect(firstMismatch(els, tableFromFunction(f, nIn, nOut), nIn, nOut)).toBe(-1)
    return els
  }

  it('xor is 4 gates', () => {
    expect(check('out = a ^ b', 2, 1, 'x === 1 || x === 2')).toHaveLength(4)
  })

  it('majority of 3', () => {
    const els = check('out = (a & b) | (b & c) | (a & c)', 3, 1, 'bits[0]+bits[1]+bits[2] >= 2')
    expect(els.length).toBeLessThanOrEqual(8)
  })

  it('8-bit parity is 28 gates', () => {
    const els = check('out = i0 ^ i1 ^ i2 ^ i3 ^ i4 ^ i5 ^ i6 ^ i7', 8, 1, 'bits.reduce((a,b)=>a^b,0)')
    expect(stats(els).nand).toBe(28)
  })

  it('multi-output half adder, outputs in order', () => {
    check('out0 = a ^ b; out1 = a & b', 2, 2, '[bits[0]^bits[1], bits[0]&bits[1]]')
  })

  it('output that is a plain input or shared gate gets buffered', () => {
    check('t = a & b; out0 = t; out1 = ~t; out2 = c', 3, 3, '[bits[0]&bits[1], 1-(bits[0]&bits[1]), bits[2]]')
  })

  it('buffered output after a deferred one stays in order', () => {
    check('out0 = a ^ b; out1 = a', 2, 2, '[bits[0]^bits[1], bits[0]]')
  })

  it('two outputs sharing one gate', () => {
    check('out0 = a ^ b; out1 = a ^ b', 2, 2, '[bits[0]^bits[1], bits[0]^bits[1]]')
  })

  it('double negation folds away', () => {
    expect(compileExpressions('out = ~~(a & b)', 2, 1)).toHaveLength(2)
  })

  it('2-bit comparator a>b', () => {
    // inputs: a = i0 + 2*i1, b = i2 + 2*i3
    check(
      'out = (i1 & ~i3) | (~(i1 ^ i3) & i0 & ~i2)',
      4,
      1,
      '(x & 3) > (x >> 2)',
    )
  })
})

describe('named inputs and plain-word operators', () => {
  it('compiles "allow = member and (paid or invited)"', () => {
    const names = { inputs: ['member', 'paid', 'invited'], outputs: ['allow'] }
    const els = compileExpressions('allow = member and (paid or invited)', 3, 1, names)
    const table = tableFromFunction('member && (paid || invited)', 3, 1, names.inputs)
    expect(firstMismatch(els, table, 3, 1)).toBe(-1)
  })
  it('toIdentifier makes safe names', () => {
    expect(toIdentifier('Has paid?', 'i0')).toBe('has_paid')
    expect(toIdentifier('3rd vote', 'i2')).toBe('_3rd_vote')
    expect(toIdentifier('or', 'i0')).toBe('or_')
    expect(toIdentifier('!!', 'i4')).toBe('i4')
  })
})

describe('gate-list format', () => {
  it('accepts the bounty’s own input and answer names, in any line order', () => {
    const names = { inputs: ['a0', 'b0'], outputs: ['sum', 'carry'] }
    const els = parseSolution('n = NAND a0 b0\ncarry = NAND n n\nx = NAND a0 n\ny = NAND b0 n\nsum = NAND x y', 2, 2, names)
    expect(firstMismatch(els, tableFromFunction('[bits[0]^bits[1], bits[0]&bits[1]]', 2, 2), 2, 2)).toBe(-1)
  })
  it('parses names and inputs', () => {
    const els = parseSolution('n = NAND i0 i1\nx = NAND i0 n\ny = NAND i1 n\nNAND x y', 2, 1)
    expect(encode(els)).toBe(encode(compileExpressions('out = a ^ b', 2, 1)))
    expect(firstMismatch(els, tableFromNetlist(els, 2, 1), 2, 1)).toBe(-1)
  })
})

describe('packing', () => {
  it('input bytes are little-endian', () => {
    expect(inputBytes(0x2ab, 12)).toBe('0xab02')
  })
})
