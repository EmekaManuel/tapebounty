/**
 * Draws a TapeOut NAND netlist as a schematic.
 * Layout: inputs on the left, gates in columns by logic depth (ordered by the barycenter of their inputs to
 * reduce crossings), outputs on the right. NAND(x, x) is drawn as an inverter.
 */
import { useMemo } from 'react'
import type { Element } from '../lib/netlist'
import { useT } from '../i18n/context'

const COL_W = 92
const ROW_H = 52
const GATE_H = 28
const GATE_W = 30
const LABEL_W = 92
const OUT_W = 84
const PAD = 16

type Node = { id: number; kind: 'input' | 'nand' | 'not'; a?: number; b?: number; col: number; y: number }

export function CircuitDiagram({
  els,
  nIn,
  nOut,
  inputLabels,
  outputLabels,
  animate,
  maxGates = 80,
}: {
  els: Element[]
  nIn: number
  nOut: number
  inputLabels: string[]
  outputLabels: string[]
  animate?: boolean
  maxGates?: number
}) {
  const t = useT()
  const layout = useMemo(() => {
    if (els.some((e) => e.op !== 'NAND') || els.length > maxGates) return undefined
    const base = 2 + nIn
    const nodes = new Map<number, Node>()
    for (let i = 0; i < nIn; i++) nodes.set(2 + i, { id: 2 + i, kind: 'input', col: 0, y: 0 })
    const level = (s: number) => (s < 2 ? 0 : nodes.get(s)!.col)
    els.forEach((e, i) => {
      if (e.op !== 'NAND') return
      const id = base + i
      nodes.set(id, { id, kind: e.a === e.b ? 'not' : 'nand', a: e.a, b: e.b, col: 1 + Math.max(level(e.a), level(e.b)), y: 0 })
    })
    const cols: Node[][] = []
    nodes.forEach((n) => (cols[n.col] ??= []).push(n))
    for (let c = 0; c < cols.length; c++) cols[c] ??= []

    // Inputs keep their order. Each later column is sorted by the mean y of its inputs.
    cols[0].sort((p, q) => p.id - q.id).forEach((n, i) => (n.y = i))
    for (let c = 1; c < cols.length; c++) {
      const bary = (n: Node) => {
        const ys = [n.a!, n.b!].filter((s) => s >= 2).map((s) => nodes.get(s)!.y)
        return ys.length ? ys.reduce((x, y) => x + y, 0) / ys.length : 0
      }
      cols[c].sort((p, q) => bary(p) - bary(q) || p.id - q.id)
      // Spread the column around its barycenters, keeping one row of spacing.
      let prev = -Infinity
      cols[c].forEach((n) => {
        n.y = Math.max(bary(n), prev + 1)
        prev = n.y
      })
    }
    const minY = Math.min(...[...nodes.values()].map((n) => n.y))
    nodes.forEach((n) => (n.y -= minY))
    const rows = Math.max(...[...nodes.values()].map((n) => n.y)) + 1
    const outputs = Array.from({ length: nOut }, (_, k) => base + els.length - nOut + k)
    return { nodes, cols: cols.length, rows, outputs }
  }, [els, nIn, nOut, maxGates])

  if (!layout) return <p className="t-small t-muted">{t.circuitDiagram.tooLarge(els.length)}</p>

  const { nodes, cols, rows, outputs } = layout
  const width = LABEL_W + (cols - 1) * COL_W + GATE_W + 10 + OUT_W + PAD
  const height = Math.max(rows, nOut) * ROW_H + PAD * 2
  const cy = (n: Node) => PAD + n.y * ROW_H + ROW_H / 2
  const gx = (n: Node) => LABEL_W + (n.col - 1) * COL_W + 24
  // Where a signal leaves its source.
  const srcPoint = (s: number): [number, number] => {
    const n = nodes.get(s)!
    if (n.kind === 'input') return [LABEL_W - 8, cy(n)]
    return [gx(n) + GATE_W + 8, cy(n)]
  }
  const wire = (x1: number, y1: number, x2: number, y2: number) => {
    const dx = Math.max(16, (x2 - x1) / 2)
    return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`
  }

  const fanout = new Map<number, number>()
  nodes.forEach((n) => {
    if (n.kind === 'input') return
    for (const s of new Set([n.a!, n.b!])) fanout.set(s, (fanout.get(s) ?? 0) + 1)
  })
  outputs.forEach((o) => fanout.set(o, (fanout.get(o) ?? 0) + 1))

  const wires: string[] = []
  const consts: { x: number; y: number; v: number }[] = []
  nodes.forEach((n) => {
    if (n.kind === 'input') return
    const x = gx(n)
    const y = cy(n)
    const pins: [number, number][] = n.kind === 'not' ? [[n.a!, y]] : [[n.a!, y - 7], [n.b!, y + 7]]
    for (const [s, py] of pins) {
      if (s < 2) {
        consts.push({ x: x - 14, y: py, v: s })
        continue
      }
      const [sx, sy] = srcPoint(s)
      wires.push(wire(sx, sy, x, py))
    }
  })
  const outX = width - OUT_W - PAD + 8
  outputs.forEach((o, k) => {
    const [sx, sy] = srcPoint(o)
    const ty = PAD + (k + (Math.max(rows, nOut) - nOut) / 2) * ROW_H + ROW_H / 2
    wires.push(wire(sx, sy, outX, ty))
  })

  return (
    <svg className={`circuit ${animate ? 'circuit--animate' : ''}`} viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label={t.circuitDiagram.ariaLabel(els.length)}>
      <g className="circuit__wires" fill="none">
        {wires.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      {animate && (
        <g className="circuit__pulses" fill="none">
          {wires.map((d, i) => (
            <path key={i} d={d} style={{ animationDelay: `${(i % 7) * 0.35}s` }} />
          ))}
        </g>
      )}
      {[...fanout.entries()].filter(([, c]) => c > 1).map(([s]) => {
        const [x, y] = srcPoint(s)
        return <circle key={`j${s}`} cx={x} cy={y} r={2.5} className="circuit__junction" />
      })}
      {[...nodes.values()].filter((n) => n.kind === 'input').map((n, i) => (
        <g key={n.id}>
          <text x={LABEL_W - 16} y={cy(n)} className="circuit__label" textAnchor="end" dominantBaseline="middle">
            {inputLabels[i] ?? `i${i}`}
          </text>
          <circle cx={LABEL_W - 8} cy={cy(n)} r={3} className="circuit__terminal" />
        </g>
      ))}
      {[...nodes.values()].filter((n) => n.kind !== 'input').map((n) => {
        const x = gx(n)
        const y = cy(n) - GATE_H / 2
        return (
          <g key={n.id} className="circuit__gate">
            {n.kind === 'nand' ? (
              <path d={`M${x},${y} h${GATE_W / 2} a${GATE_H / 2},${GATE_H / 2} 0 0 1 0,${GATE_H} h${-GATE_W / 2} z`} />
            ) : (
              <path d={`M${x},${y + 2} L${x + GATE_W - 2},${y + GATE_H / 2} L${x},${y + GATE_H - 2} z`} />
            )}
            <circle cx={x + GATE_W + 4} cy={y + GATE_H / 2} r={3.5} className="circuit__bubble" />
          </g>
        )
      })}
      {consts.map((c, i) => (
        <text key={`c${i}`} x={c.x} y={c.y} className="circuit__const" textAnchor="middle" dominantBaseline="middle">
          {c.v}
        </text>
      ))}
      {outputs.map((_, k) => {
        const ty = PAD + (k + (Math.max(rows, nOut) - nOut) / 2) * ROW_H + ROW_H / 2
        return (
          <g key={`o${k}`}>
            <circle cx={outX} cy={ty} r={3} className="circuit__terminal circuit__terminal--out" />
            <text x={outX + 10} y={ty} className="circuit__label circuit__label--out" dominantBaseline="middle">
              {outputLabels[k] ?? `out${k}`}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
