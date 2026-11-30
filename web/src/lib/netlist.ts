/**
 * TapeOut netlist toolkit.
 *
 * Encoding (TapeOut TAPEOUT.md section 4.1):
 *   NAND  : 00 a:u24 b:u24
 *   LATCH : 01 d:u24
 *   REF   : 02 cpu:20B id:u64 nIns:u8 nOut:u8 ins:u24*nIns
 * Signals 0 and 1 are constants, inputs start at 2, and every element appends its outputs.
 * Circuit outputs are the last nOut signals.
 */
import { bytesToHex, hexToBytes, type Hex } from 'viem'

export type Element =
  | { op: 'NAND'; a: number; b: number }
  | { op: 'LATCH'; d: number }
  | { op: 'REF'; cpu: Hex; id: bigint; ins: number[]; nOut: number }

export class NetlistError extends Error {}

// ------------------------------------------------------------------ binary

export function decode(hex: Hex): Element[] {
  const b = hexToBytes(hex)
  const out: Element[] = []
  const u24 = (i: number) => (b[i] << 16) | (b[i + 1] << 8) | b[i + 2]
  let i = 0
  while (i < b.length) {
    const op = b[i]
    if (op === 0) {
      if (i + 7 > b.length) throw new NetlistError(`truncated NAND at byte ${i}`)
      out.push({ op: 'NAND', a: u24(i + 1), b: u24(i + 4) })
      i += 7
    } else if (op === 1) {
      if (i + 4 > b.length) throw new NetlistError(`truncated LATCH at byte ${i}`)
      out.push({ op: 'LATCH', d: u24(i + 1) })
      i += 4
    } else if (op === 2) {
      if (i + 31 > b.length) throw new NetlistError(`truncated REF at byte ${i}`)
      const cpu = bytesToHex(b.slice(i + 1, i + 21))
      let id = 0n
      for (let k = 0; k < 8; k++) id = (id << 8n) | BigInt(b[i + 21 + k])
      const nIns = b[i + 29]
      const nOut = b[i + 30]
      const ins: number[] = []
      for (let k = 0; k < nIns; k++) ins.push(u24(i + 31 + 3 * k))
      out.push({ op: 'REF', cpu, id, ins, nOut })
      i += 31 + 3 * nIns
    } else {
      throw new NetlistError(`unknown opcode 0x${op.toString(16)} at byte ${i}`)
    }
  }
  return out
}

export function encode(els: Element[]): Hex {
  const bytes: number[] = []
  const u24 = (v: number) => bytes.push((v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff)
  for (const e of els) {
    if (e.op === 'NAND') {
      bytes.push(0)
      u24(e.a)
      u24(e.b)
    } else if (e.op === 'LATCH') {
      bytes.push(1)
      u24(e.d)
    } else {
      bytes.push(2, ...hexToBytes(e.cpu))
      for (let k = 7; k >= 0; k--) bytes.push(Number((e.id >> BigInt(8 * k)) & 0xffn))
      bytes.push(e.ins.length, e.nOut)
      e.ins.forEach(u24)
    }
  }
  return bytesToHex(new Uint8Array(bytes))
}

export function stats(els: Element[]) {
  let nand = 0,
    latch = 0,
    ref = 0
  for (const e of els) {
    if (e.op === 'NAND') nand++
    else if (e.op === 'LATCH') latch++
    else ref++
  }
  return { nand, latch, ref }
}

/** Checks structural rules TapeOut enforces at tape-out. */
export function validate(els: Element[], nIn: number, nOut: number) {
  let next = 2 + nIn
  els.forEach((e, idx) => {
    if (e.op === 'NAND') {
      if (e.a >= next || e.b >= next) throw new NetlistError(`element ${idx}: NAND refers to a future signal`)
      next++
    } else if (e.op === 'LATCH') {
      next++
    } else {
      if (e.ins.some((s) => s >= next)) throw new NetlistError(`element ${idx}: REF refers to a future signal`)
      next += e.nOut
    }
  })
  els.forEach((e, idx) => {
    if (e.op === 'LATCH' && e.d >= next) throw new NetlistError(`element ${idx}: LATCH d out of range`)
  })
  if (nOut === 0) throw new NetlistError('no outputs')
  if (next - nOut < 2) throw new NetlistError('too few signals for outputs')
  return { signals: next }
}

// ------------------------------------------------------------------ simulation

/** Simulates a combinational NAND-only netlist on one input value. Returns the output value as a bigint (LSB = output 0). */
export function simulate(els: Element[], nIn: number, nOut: number, x: bigint): bigint {
  const sig: number[] = [0, 1]
  for (let i = 0; i < nIn; i++) sig.push(Number((x >> BigInt(i)) & 1n))
  for (const e of els) {
    if (e.op !== 'NAND') throw new NetlistError('local simulation supports NAND-only netlists (REF/LATCH: verify on chain)')
    sig.push(sig[e.a] & sig[e.b] ? 0 : 1)
  }
  let out = 0n
  for (let k = 0; k < nOut; k++) if (sig[sig.length - nOut + k]) out |= 1n << BigInt(k)
  return out
}

// ------------------------------------------------------------------ text formats

/**
 * Parses any supported solution format into elements:
 *  1. hex bytes:          0x0000000200000300...
 *  2. gate list:          one `NAND a b` / `LATCH d` per line, where signals are numbers (raw ids),
 *                         i0..iN (inputs), or names given with `name = NAND a b`
 *  3. expressions:        `out0 = (i0 & i1) | ~i2` (see compileExpressions)
 */
export type Names = { inputs?: string[]; outputs?: string[] }

/** Turns a human label ("Has paid?") into an identifier usable in rules ("has_paid"). */
export function toIdentifier(label: string, fallback: string): string {
  const id = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (!id) return fallback
  if (RESERVED_WORDS.includes(id)) return `${id}_`
  return /^[0-9]/.test(id) ? `_${id}` : id
}

export function parseSolution(src: string, nIn: number, nOut: number, names?: Names): Element[] {
  const inputNames = names
  const s = src.trim()
  if (/^0x[0-9a-fA-F]*$/.test(s)) return decode(s as Hex)
  const lines = stripComments(s)
  const isGateList = lines.length > 0 && lines.every((l) => /^(\w+\s*=\s*)?(NAND|LATCH)\b/i.test(l))
  if (isGateList) return parseGateList(lines, nIn, nOut, inputNames)
  return compileExpressions(s, nIn, nOut, names)
}

function stripComments(s: string) {
  return s
    .split('\n')
    .map((l) => l.replace(/(#|\/\/).*$/, '').trim())
    .filter(Boolean)
}

function parseGateList(lines: string[], nIn: number, nOut: number, labels?: Names): Element[] {
  const names = new Map<string, number>()
  labels?.inputs?.forEach((n, i) => names.set(n, 2 + i))
  let next = 2 + nIn
  const ref = (t: string): number => {
    if (/^\d+$/.test(t)) return Number(t)
    const m = /^i(\d+)$/.exec(t)
    if (m) {
      const k = Number(m[1])
      if (k >= nIn) throw new NetlistError(`input ${t} out of range`)
      return 2 + k
    }
    const v = names.get(t)
    if (v === undefined) throw new NetlistError(`unknown signal "${t}"`)
    return v
  }
  const els: Element[] = []
  for (const line of lines) {
    const m = /^(?:(\w+)\s*=\s*)?(NAND|LATCH)\s+(\w+)(?:[\s,]+(\w+))?$/i.exec(line)
    if (!m) throw new NetlistError(`cannot parse "${line}"`)
    const [, name, op, a, b] = m
    if (op.toUpperCase() === 'NAND') {
      if (!b) throw new NetlistError(`NAND needs two inputs: "${line}"`)
      els.push({ op: 'NAND', a: ref(a), b: ref(b) })
    } else {
      els.push({ op: 'LATCH', d: ref(a) })
    }
    if (name) names.set(name, next)
    next++
  }
  // If every answer is named, the author's line order doesn't matter: place the answers last, in order.
  const roots = labels?.outputs?.map((n) => names.get(n))
  if (roots?.length === nOut && roots.every((r) => r !== undefined) && els.every((e) => e.op === 'NAND'))
    return roots.every((r, k) => r === 2 + nIn + els.length - nOut + k) ? els : placeOutputsLast(els, 2 + nIn, roots as number[])
  return els
}

// ------------------------------------------------------------------ expression compiler

type Tok = { t: 'id' | 'op' | 'num'; v: string }

/** Plain-English operators, so rules can read "member and (paid or invited)". */
const WORD_OPS: Record<string, string> = { and: '&', or: '|', not: '~', xor: '^' }
export const RESERVED_WORDS = Object.keys(WORD_OPS)

function tokenize(s: string): Tok[] {
  const out: Tok[] = []
  const re = /\s*(?:([A-Za-z_]\w*)|(\d+)|(\|\||&&|[~!&|^()]))/y
  let m: RegExpExecArray | null
  let pos = 0
  while (pos < s.length) {
    re.lastIndex = pos
    m = re.exec(s)
    if (!m) {
      if (/^\s*$/.test(s.slice(pos))) break
      throw new NetlistError(`unexpected "${s.slice(pos).trim()[0]}" in "${s}"`)
    }
    pos = re.lastIndex
    const word = m[1]?.toLowerCase()
    if (word && WORD_OPS[word]) out.push({ t: 'op', v: WORD_OPS[word] })
    else if (m[1]) out.push({ t: 'id', v: m[1] })
    else if (m[2]) out.push({ t: 'num', v: m[2] })
    else out.push({ t: 'op', v: m[3] === '||' ? '|' : m[3] === '&&' ? '&' : m[3] === '!' ? '~' : m[3] })
  }
  return out
}

/** Hash-consed NAND graph builder with constant folding and double-negation removal. */
class Graph {
  els: Element[] = []
  private memo = new Map<string, number>()
  /** For each NAND signal: its operands (to fold NOT(NOT x)). */
  private ops = new Map<number, [number, number]>()
  private base: number
  constructor(base: number) {
    this.base = base
  }

  nand(a: number, b: number): number {
    if (a === 0 || b === 0) return 1
    if (a === 1 && b === 1) return 0
    if (a === 1) return this.not(b)
    if (b === 1) return this.not(a)
    if (a > b) [a, b] = [b, a]
    const key = `${a},${b}`
    const hit = this.memo.get(key)
    if (hit !== undefined) return hit
    const id = this.base + this.els.length
    this.els.push({ op: 'NAND', a, b })
    this.memo.set(key, id)
    this.ops.set(id, [a, b])
    return id
  }
  not(a: number): number {
    if (a === 0) return 1
    if (a === 1) return 0
    const o = this.ops.get(a)
    if (o && o[0] === o[1]) return o[0] // NOT(NOT x) = x
    return this.nand(a, a)
  }
  and(a: number, b: number) {
    return this.not(this.nand(a, b))
  }
  or(a: number, b: number) {
    return this.nand(this.not(a), this.not(b))
  }
  xor(a: number, b: number) {
    if (a === b) return 0
    const n = this.nand(a, b)
    return this.nand(this.nand(a, n), this.nand(b, n))
  }
}

/**
 * Compiles boolean expressions to NAND.
 *   inputs: i0..i{nIn-1} (or a, b, c... for nIn <= 26)
 *   lines:  `name = expr`; outputs are `out` (when nOut = 1) or out0..out{nOut-1}
 *   ops:    ~ ! not, & && and, ^ xor, | || or, parentheses, constants 0/1
 * Precedence: ~  >  &  >  ^  >  |
 */
export function compileExpressions(src: string, nIn: number, nOut: number, names?: Names): Element[] {
  const base = 2 + nIn
  const g = new Graph(base)
  const env = new Map<string, number>()
  for (let i = 0; i < nIn; i++) {
    env.set(`i${i}`, 2 + i)
    if (nIn <= 26 && !names?.inputs) env.set(String.fromCharCode(97 + i), 2 + i)
    if (names?.inputs?.[i]) env.set(names.inputs[i], 2 + i)
  }

  const lines = stripComments(src.replace(/;/g, '\n'))
  for (const line of lines) {
    const m = /^([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(line)
    if (!m) throw new NetlistError(`Each line should look like "name = rule". Check: "${line}"`)
    const toks = tokenize(m[2])
    let p = 0
    const peek = () => toks[p]
    const eat = (v?: string) => {
      const t = toks[p++]
      if (!t || (v && t.v !== v)) throw new NetlistError(`syntax error in "${line}"`)
      return t
    }
    const prim = (): number => {
      const t = peek()
      if (!t) throw new NetlistError(`unexpected end of "${line}"`)
      if (t.v === '~') {
        eat()
        return g.not(prim())
      }
      if (t.v === '(') {
        eat('(')
        const v = orE()
        eat(')')
        return v
      }
      eat()
      if (t.t === 'num') {
        if (t.v !== '0' && t.v !== '1') throw new NetlistError(`only constants 0 and 1 are allowed`)
        return Number(t.v)
      }
      const v = env.get(t.v)
      if (v === undefined) throw new NetlistError(`"${t.v}" isn't an input name or an earlier line`)
      return v
    }
    const andE = (): number => {
      let v = prim()
      while (peek()?.v === '&') {
        eat()
        v = g.and(v, prim())
      }
      return v
    }
    const xorE = (): number => {
      let v = andE()
      while (peek()?.v === '^') {
        eat()
        v = g.xor(v, andE())
      }
      return v
    }
    const orE = (): number => {
      let v = xorE()
      while (peek()?.v === '|') {
        eat()
        v = g.or(v, xorE())
      }
      return v
    }
    const v = orE()
    if (p !== toks.length) throw new NetlistError(`unexpected "${toks[p].v}" in "${line}"`)
    env.set(m[1], v)
  }

  const roots = Array.from({ length: nOut }, (_, k) => {
    const candidates = [names?.outputs?.[k], `out${k}`, nOut === 1 ? 'out' : undefined].filter(Boolean) as string[]
    for (const c of candidates) {
      const v = env.get(c)
      if (v !== undefined) return v
    }
    throw new NetlistError(`Missing a line for the answer "${candidates[0]}", e.g. ${candidates[0]} = …`)
  })
  return placeOutputsLast(g.els, base, roots)
}

/**
 * TapeOut takes the LAST nOut signals as outputs, in order. This reorders gates so that each output
 * root is emitted last. If that isn't possible (the root is an input or constant, is shared, or is used by
 * later gates), it appends a 2-gate buffer instead.
 */
export function placeOutputsLast(els: Element[], base: number, roots: number[]): Element[] {
  const n = els.length
  // Keep only gates reachable from the outputs (dead-code elimination).
  const live = new Set<number>()
  const stack = [...roots]
  while (stack.length) {
    const s = stack.pop()!
    if (s < base || live.has(s)) continue
    live.add(s)
    const e = els[s - base] as { a: number; b: number }
    stack.push(e.a, e.b)
  }
  const usedBy = new Map<number, number>()
  for (let i = 0; i < n; i++) {
    const sigId = base + i
    if (!live.has(sigId)) continue
    const e = els[i] as { a: number; b: number }
    for (const x of new Set([e.a, e.b])) usedBy.set(x, (usedBy.get(x) ?? 0) + 1)
  }
  // A root used by two outputs can't be deferred: the second output needs it placed earlier.
  const deferrable = roots.map((r) => r >= base && !usedBy.get(r) && roots.indexOf(r) === roots.lastIndexOf(r))
  const deferred = new Set(roots.filter((_, k) => deferrable[k]))

  const remap = new Map<number, number>()
  for (let s = 0; s < base; s++) remap.set(s, s)
  const out: Element[] = []
  const emit = (oldSig: number) => {
    const e = els[oldSig - base] as { a: number; b: number }
    out.push({ op: 'NAND', a: remap.get(e.a)!, b: remap.get(e.b)! })
    remap.set(oldSig, base + out.length - 1)
  }
  for (let i = 0; i < n; i++) {
    const sigId = base + i
    if (live.has(sigId) && !deferred.has(sigId)) emit(sigId)
  }
  // Non-deferrable roots get a NOT-NOT buffer. Emit all the inverters first so the tail holds exactly
  // one final signal per output, in output order.
  const inv = new Map<number, number>()
  roots.forEach((r, k) => {
    if (deferrable[k]) return
    const src = remap.get(r)!
    out.push({ op: 'NAND', a: src, b: src })
    inv.set(k, base + out.length - 1)
  })
  roots.forEach((r, k) => {
    if (deferrable[k]) emit(r)
    else out.push({ op: 'NAND', a: inv.get(k)!, b: inv.get(k)! })
  })
  return out
}
