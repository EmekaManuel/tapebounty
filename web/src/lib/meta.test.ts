import { describe, expect, it } from 'vitest'
import { decodeMeta } from './meta'

const uri = (v: unknown) => `data:application/json;base64,${btoa(unescape(encodeURIComponent(JSON.stringify(v))))}`

describe('untrusted metadata', () => {
  it.each([null, 1, 'x', [], { title: {} }, { title: ['a'], description: { a: 1 }, inputLabels: 'no', outputLabels: [{}, 1, null], spec: 'x' }, { spec: { kind: {}, source: [] } }])('survives %j', (v) => {
    const m = decodeMeta(uri(v))
    expect(typeof m.title).toBe('string')
    expect(m.title.length).toBeGreaterThan(0)
    expect(typeof m.description).toBe('string')
    for (const l of [...(m.inputLabels ?? []), ...(m.outputLabels ?? [])]) expect(typeof l).toBe('string')
    if (m.spec) expect(typeof m.spec.source).toBe('string')
  })
  it('bounds size and strips control and bidi characters', () => {
    const m = decodeMeta(uri({ title: '\u202eevil\u0007' + 'a'.repeat(9999), description: 'b'.repeat(99999) }))
    expect(m.title.startsWith('evil')).toBe(true)
    expect(m.title.length).toBeLessThanOrEqual(120)
    expect(m.description.length).toBe(2000)
  })
  it.each(['', 'ipfs://x', 'data:application/json;base64,!!!', 'data:application/json;base64,eyI='])('survives %s', (u) => {
    expect(typeof decodeMeta(u).title).toBe('string')
  })
})
