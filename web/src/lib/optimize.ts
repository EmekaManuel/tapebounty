/**
 * Local search for smaller equivalent NAND circuits (Cartesian genetic programming with neutral drift).
 * Every candidate is checked against all input rows, so the result is always functionally identical.
 */
import { placeOutputsLast, type Element } from './netlist.ts'

export function optimize(els: Element[], nIn: number, nOut: number, ms: number, rand: () => number = Math.random): Element[] {
  if (els.some((e) => e.op !== 'NAND') || els.length < nOut) return els
  const base = 2 + nIn
  const full = (1n << BigInt(1 << nIn)) - 1n
  const tt: bigint[] = [0n, full]
  for (let i = 0; i < nIn; i++) {
    let v = 0n
    for (let x = 0; x < 1 << nIn; x++) if ((x >> i) & 1) v |= 1n << BigInt(x)
    tt.push(v)
  }
  const n = els.length
  let A = els.map((e) => (e as { a: number }).a)
  let B = els.map((e) => (e as { b: number }).b)
  let roots = Array.from({ length: nOut }, (_, k) => base + n - nOut + k)
  const evaluate = (a: number[], b: number[], from: number, t: bigint[]) => {
    for (let i = from; i < n; i++) t[base + i] = full ^ (t[a[i]] & t[b[i]])
  }
  evaluate(A, B, 0, tt)
  let T = tt
  const want = roots.map((r) => T[r])
  const live = (a: number[], b: number[], rs: number[]) => {
    const seen = new Set<number>()
    const st = [...rs]
    while (st.length) {
      const s = st.pop()!
      if (s < base || seen.has(s)) continue
      seen.add(s)
      st.push(a[s - base], b[s - base])
    }
    return seen.size
  }
  let cost = live(A, B, roots)
  let best = els
  const until = Date.now() + ms
  for (let iter = 0; (iter & 63) !== 0 || Date.now() < until; iter++) {
    const a = A.slice()
    const b = B.slice()
    const rs = roots.slice()
    let lo = n
    for (let m = 1 + Math.floor(rand() * 4); m > 0; m--) {
      if (rand() < 0.1) rs[Math.floor(rand() * nOut)] = Math.floor(rand() * (base + n))
      else {
        const g = Math.floor(rand() * n)
        ;(rand() < 0.5 ? a : b)[g] = Math.floor(rand() * (base + g))
        lo = Math.min(lo, g)
      }
    }
    const t = T.slice()
    evaluate(a, b, lo, t)
    if (rs.some((r, k) => t[r] !== want[k])) continue
    const c = live(a, b, rs)
    if (c > cost) continue
    A = a
    B = b
    roots = rs
    T = t
    if (c < cost) {
      const placed = placeOutputsLast(a.map((x, i) => ({ op: 'NAND', a: x, b: b[i] })), base, rs)
      if (placed.length < best.length) best = placed
    }
    cost = c
  }
  return best
}
