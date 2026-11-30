/**
 * Truth tables in BountyBoard format: 2**nIn rows of ceil(nOut/8) bytes. Row x holds the expected output
 * for input value x, packed LSB-first (output k is bit k), which matches TapeOut eval() output.
 */
import { bytesToHex, hexToBytes, type Hex } from 'viem'
import { simulate, type Element } from './netlist.ts'

/** Builds a table from per-row answers (outputs[row] = output value). Used by the Yes/No grid editor. */
export function tableFromRows(values: bigint[], nOut: number): Uint8Array {
  const t = new Uint8Array(values.length * rowBytes(nOut))
  values.forEach((v, x) => t.set(packRow(v, nOut), x * rowBytes(nOut)))
  return t
}

export const rowBytes = (nOut: number) => Math.ceil(nOut / 8)
export const inBytes = (nIn: number) => Math.ceil(nIn / 8)
export const MAX_TABLE_BYTES = 24_575

/** LSB-first input bytes for input value x, as TapeOut eval() expects. */
export function inputBytes(x: number, nIn: number): Hex {
  const b = new Uint8Array(inBytes(nIn))
  for (let j = 0; j < b.length; j++) b[j] = (x >> (8 * j)) & 0xff
  return bytesToHex(b)
}

export function packRow(v: bigint, nOut: number): number[] {
  const out: number[] = []
  for (let j = 0; j < rowBytes(nOut); j++) out.push(Number((v >> BigInt(8 * j)) & 0xffn))
  // Mask the unused high bits of the last byte.
  const rem = nOut % 8
  if (rem) out[out.length - 1] &= (1 << rem) - 1
  return out
}

export function rowValue(table: Uint8Array, x: number, nOut: number): bigint {
  const rb = rowBytes(nOut)
  let v = 0n
  for (let j = 0; j < rb; j++) v |= BigInt(table[x * rb + j]) << BigInt(8 * j)
  return v & ((1n << BigInt(nOut)) - 1n)
}

/** Accepts boolean | number | bigint | (0|1|boolean)[] (index k = output k). */
function toBig(r: unknown, x: number): bigint {
  if (typeof r === 'boolean') return r ? 1n : 0n
  if (typeof r === 'number') {
    if (!Number.isInteger(r) || r < 0) throw new Error(`f(${x}) returned ${r}; expected a non-negative integer`)
    return BigInt(r)
  }
  if (typeof r === 'bigint') return r
  if (Array.isArray(r)) return r.reduce<bigint>((acc, bit, k) => (bit ? acc | (1n << BigInt(k)) : acc), 0n)
  throw new Error(`f(${x}) returned ${typeof r}; expected boolean, number, bigint or bit array`)
}

/**
 * Builds a table from a JS function body. The function receives
 *   x    : the input value (number)
 *   bits : the input bits as an array of 0/1 (bits[0] = input 0)
 * and returns the output value or a bit array.
 */
export function tableFromFunction(src: string, nIn: number, nOut: number, inputNames?: string[]): Uint8Array {
  const body = /\breturn\b/.test(src) ? src : `return (${src})`
  const named = (inputNames ?? []).map((n, i) => [n, i] as const).filter(([n]) => /^[A-Za-z_]\w*$/.test(n))
  const names = named.map(([n]) => n)
  // The requester's own code, run in the requester's own browser. Named inputs are passed as parameters.
  const fn = new Function('x', 'bits', ...names, body) as (x: number, bits: number[], ...v: number[]) => unknown
  const rows = 1 << nIn
  const t = new Uint8Array(rows * rowBytes(nOut))
  for (let x = 0; x < rows; x++) {
    const bits = Array.from({ length: nIn }, (_, i) => (x >> i) & 1)
    const v = toBig(fn(x, bits, ...named.map(([, i]) => bits[i])), x)
    t.set(packRow(v, nOut), x * rowBytes(nOut))
  }
  return t
}

export function tableFromNetlist(els: Element[], nIn: number, nOut: number): Uint8Array {
  const rows = 1 << nIn
  const t = new Uint8Array(rows * rowBytes(nOut))
  for (let x = 0; x < rows; x++) t.set(packRow(simulate(els, nIn, nOut, BigInt(x)), nOut), x * rowBytes(nOut))
  return t
}

/** Local pre-check: returns the first failing row, or -1 if every row matches. */
export function firstMismatch(els: Element[], table: Uint8Array, nIn: number, nOut: number): number {
  const rows = 1 << nIn
  for (let x = 0; x < rows; x++) {
    if (simulate(els, nIn, nOut, BigInt(x)) !== rowValue(table, x, nOut)) return x
  }
  return -1
}

export const tableHex = (t: Uint8Array): Hex => bytesToHex(t)
export const tableFromHex = (h: Hex) => hexToBytes(h)

export function toBits(v: bigint, n: number): string {
  let s = ''
  for (let k = n - 1; k >= 0; k--) s += (v >> BigInt(k)) & 1n ? '1' : '0'
  return s
}
