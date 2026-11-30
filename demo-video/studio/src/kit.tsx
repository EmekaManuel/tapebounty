import { loadFont } from '@remotion/fonts'
import React, { createContext, useContext } from 'react'
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { FPS } from './timing'

for (const [family, file, style] of [['TBGeist', 'geist-latin-wght-normal', 'normal'], ['TBMono', 'geist-mono-latin-wght-normal', 'normal'], ['TBSerif', 'instrument-serif-latin-400-normal', 'normal'], ['TBSerif', 'instrument-serif-latin-400-italic', 'italic']] as const)
  loadFont({ family, url: staticFile(`fonts/${file}.woff2`), style, weight: family === 'TBSerif' ? '400' : '100 900' })

export const C = { paper: '#f8f7f4', white: '#fff', sunk: '#f1efea', line: '#e0ddd5', ink: '#141413', mute: '#57554f', subtle: '#69665e', orange: '#ef5a1a', hot: '#ff7334', green: '#1d7a4c', red: '#c2321f', night: '#0e0e0d' }
export const ease = Easing.bezier(0.22, 1, 0.36, 1)
export const inOut = Easing.bezier(0.65, 0, 0.35, 1)
export const useT = () => useCurrentFrame() / FPS
export const mix = (t: number, a: number, b: number, x = 0, y = 1, e = ease) => interpolate(t, [a, b], [x, y], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e })
export const serif: React.CSSProperties = { fontFamily: 'TBSerif', letterSpacing: '-0.02em', lineHeight: 1.04 }
export const mono: React.CSSProperties = { fontFamily: 'TBMono' }
export const sans: React.CSSProperties = { fontFamily: 'TBGeist', letterSpacing: '-0.015em' }

/** Fades and lifts content in, and optionally out. */
export const Rise: React.FC<{ at: number; out?: number; y?: number; d?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ at, out = 1e9, y = 26, d = 0.7, style, children }) => {
  const t = useT()
  const a = mix(t, at, at + d), b = mix(t, out, out + 0.35, 0, 1, inOut)
  return <div style={{ ...style, opacity: a * (1 - b), transform: `translateY(${(1 - a) * y - b * 16}px)` }}>{children}</div>
}
/** Line-by-line mask reveal for headlines. */
export const Line: React.FC<{ at: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ at, style, children }) => {
  const p = mix(useT(), at, at + 0.85)
  return <div style={{ overflow: 'hidden', fontSize: style?.fontSize, padding: '0.06em 0.08em 0.26em', margin: '0 -0.08em -0.26em' }}><div style={{ ...style, transform: `translateY(${(1 - p) * 150}%)` }}>{children}</div></div>
}
export const MARK = 'M1 4.5H17A6 6 0 0 1 17 16.5H15.5V28H8.5V16.5H1V12.75H5.5V8.25H1Z'
export const Mark: React.FC<{ size: number; color?: string; at?: number }> = ({ size, color = C.ink, at }) => {
  const t = useT()
  const draw = at === undefined ? 1 : mix(t, at, at + 1, 0, 1, inOut), fill = at === undefined ? 1 : mix(t, at + 0.7, at + 1.15), dot = at === undefined ? 1 : mix(t, at + 0.95, at + 1.35, 0, 1, Easing.out(Easing.back(2.2)))
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ overflow: 'visible' }}>
      <path d={MARK} fill={color} fillOpacity={fill} stroke={color} strokeWidth={0.5} strokeOpacity={fill > 0.98 ? 0 : 1} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
      <circle cx={27.7} cy={10.5} r={3.3 * dot} fill={C.orange} />
    </svg>
  )
}
export const Grid: React.FC<{ dark?: boolean; o?: number }> = ({ dark, o = 1 }) => {
  const t = useT()
  return <AbsoluteFill style={{ opacity: o, backgroundImage: `radial-gradient(${dark ? 'rgba(255,255,255,.09)' : 'rgba(20,20,19,.10)'} 1.3px, transparent 1.3px)`, backgroundSize: '40px 40px', backgroundPosition: `${t * -5}px ${t * -3}px`, maskImage: 'radial-gradient(ellipse at 50% 45%, #000 20%, transparent 85%)' }} />
}
/** Very soft moving light, so flat backgrounds still have depth. */
export const Glow: React.FC<{ color: string; x?: number; y?: number; r?: number }> = ({ color, x = 50, y = 45, r = 55 }) => {
  const t = useT()
  return <AbsoluteFill style={{ background: `radial-gradient(circle at ${x + Math.sin(t * 0.35) * 5}% ${y + Math.cos(t * 0.3) * 4}%, ${color}, transparent ${r}%)` }} />
}

// ---------------------------------------------------------------- real footage
const scenes = (require as any).context('../../assets/footage', true, /scene\.json$/)
type Scene = { frames: { f: string; t: number }[]; cursor: { t: number; x: number; y: number; click?: boolean }[]; labels: Record<string, number>; boxes: Record<string, { x: number; y: number; w: number; h: number }> }
const SC: Record<string, Scene> = Object.fromEntries(scenes.keys().map((k: string) => [k.split('/')[1], scenes(k)]))
export type Cue = [number, string | number]
/** Camera keyframe: [time, centre x, centre y, zoom] in app viewport pixels (1600x900). */
export type Cam = [number, number, number, number]
const keyed = (t: number, ks: number[][], i: number) => {
  let v = ks[0][i]
  for (let k = 1; k < ks.length; k++) v = t >= ks[k][0] ? ks[k][i] : t > ks[k][0] - 1.15 ? v + (ks[k][i] - v) * inOut((t - (ks[k][0] - 1.15)) / 1.15) : v
  return v
}
const VP = { w: 1600, h: 900 }
export const Footage: React.FC<{ scene: string; cues: Cue[]; cam: Cam[]; spot?: { box: string; from: number; to: number; pad?: number }[]; cursor?: boolean; width?: number; enter?: number; tilt?: boolean; top?: number; left?: number; children?: React.ReactNode }> = ({ scene, cues, cam, spot = [], cursor = true, width = 1560, enter = 0.7, tilt, top = 46, left = 180, children }) => {
  const t = useT()
  const s = SC[scene]
  const pts = cues.map(([a, l]) => { const v = typeof l === 'number' ? l : s.labels[l]; if (v === undefined) throw new Error(`${scene}: no label ${l}`); return [a, v] as const })
  let st = pts[0][1]
  for (let i = 0; i < pts.length; i++) {
    const n = pts[i + 1]
    if (t >= pts[i][0]) st = n ? pts[i][1] + (n[1] - pts[i][1]) * Math.min(1, (t - pts[i][0]) / Math.max(0.001, n[0] - pts[i][0])) : pts[i][1]
  }
  let fr = s.frames[0]
  for (const x of s.frames) if (x.t <= st + 0.002) fr = x; else break
  const k = width / VP.w, h = VP.h * k
  // Continuous slow push and drift: a held shot is never a still.
  const z = keyed(t, cam, 3) * (1.012 + t * 0.0075)
  const cx = Math.max(VP.w / 2 / z, Math.min(VP.w - VP.w / 2 / z, keyed(t, cam, 1) + Math.sin(t * 0.5) * 7))
  const cy = Math.max(VP.h / 2 / z, Math.min(VP.h - VP.h / 2 / z, keyed(t, cam, 2) + Math.cos(t * 0.42) * 5))
  const tf = `translate(${(VP.w / 2 - cx * z) * k}px, ${(VP.h / 2 - cy * z) * k}px) scale(${z})`
  let cur: { x: number; y: number } | undefined, ring = 0
  if (cursor && s.cursor.length) {
    const i = s.cursor.findIndex((c) => c.t > st)
    const prev = s.cursor[(i === -1 ? s.cursor.length : i) - 1] ?? { x: VP.w * 0.62, y: VP.h * 0.8, t: 0 }
    const next = i === -1 ? undefined : s.cursor[i]
    const p = next ? inOut(Math.max(0, Math.min(1, (st - Math.max(prev.t, next.t - 0.6)) / Math.min(0.6, next.t - prev.t || 1)))) : 0
    cur = { x: prev.x + ((next?.x ?? prev.x) - prev.x) * p, y: prev.y + ((next?.y ?? prev.y) - prev.y) * p }
    const c = [...s.cursor].reverse().find((e) => e.click && e.t <= st)
    if (c) ring = Math.max(0, 1 - (st - c.t) / 0.45)
  }
  const e = enter ? mix(t, 0, enter) : 1
  const sp = spot.find((x) => t >= x.from && t < x.to)
  const b = sp && s.boxes[sp.box]
  const so = sp ? mix(t, sp.from, sp.from + 0.4) * (1 - mix(t, sp.to - 0.3, sp.to)) : 0
  const pad = sp?.pad ?? 8
  return (
    <div style={{ position: 'absolute', left, top, width, height: h, perspective: 2400 }}>
      <div style={{ width, height: h, borderRadius: 16, overflow: 'hidden', background: C.paper, border: `1px solid ${C.line}`, boxShadow: '0 50px 120px rgba(20,20,19,.20), 0 6px 18px rgba(20,20,19,.07)', opacity: e, transform: tilt ? `translateY(${(1 - e) * 140}px) rotateX(${(1 - mix(t, 0, 2.4)) * 26}deg) scale(${0.9 + 0.1 * e})` : `translateY(${(1 - e) * 40}px) scale(${0.975 + 0.025 * e})` }}>
        <div style={{ width, height: h, transformOrigin: '0 0', transform: tf, position: 'relative' }}>
          <Img src={staticFile(`footage/${scene}/${fr.f}`)} style={{ width, height: h, display: 'block' }} />
          {b && <div style={{ position: 'absolute', left: (b.x - pad) * k, top: (b.y - pad) * k, width: (b.w + pad * 2) * k, height: (b.h + pad * 2) * k, borderRadius: 10, boxShadow: `0 0 0 4000px rgba(20,20,19,${0.1 * so}), 0 0 0 ${2.5 / z}px rgba(239,90,26,${so})` }} />}
          {cur && (
            <div style={{ position: 'absolute', left: cur.x * k, top: cur.y * k, transform: `scale(${1 / Math.sqrt(z)})`, transformOrigin: '0 0' }}>
              {ring > 0 && <div style={{ position: 'absolute', width: 70, height: 70, left: -35, top: -35, borderRadius: 99, border: `3px solid ${C.orange}`, opacity: ring, transform: `scale(${1.1 - ring * 0.8})` }} />}
              <svg width={32} height={38} viewBox="0 0 24 28" style={{ filter: 'drop-shadow(0 3px 5px rgba(0,0,0,.3))', transform: `scale(${1 - Math.max(0, ring - 0.6) * 0.45})`, transformOrigin: '0 0' }}><path d="M1 1 L1 21 L6.2 16.4 L9.6 24.6 L13.2 23.1 L9.8 15.2 L17 15.2 Z" fill="#141413" stroke="#fff" strokeWidth={1.7} strokeLinejoin="round" /></svg>
            </div>
          )}
        </div>
      </div>
      {children}
    </div>
  )
}
/** Lower third: one idea at a time. */
export const Caption: React.FC<{ items: [number, React.ReactNode, number?][]; note?: string }> = ({ items, note = 'Recorded on a local fork of X Layer mainnet, with TapeOut’s real contracts' }) => (
  <>
    {items.map(([a, c, b], i) => (
      <div key={i} style={{ position: 'absolute', left: 180, bottom: 44, width: 1100 }}>
        <Rise at={a} out={b ?? (items[i + 1] ? items[i + 1][0] - 0.3 : undefined)} y={14} d={0.5} style={{ ...serif, fontSize: 50, color: C.ink }}>{c}</Rise>
      </div>
    ))}
    <div style={{ position: 'absolute', right: 180, bottom: 56, width: 330, textAlign: 'right', ...mono, fontSize: 15, lineHeight: 1.45, color: C.subtle }}>{note}</div>
  </>
)

// ---------------------------------------------------------------- real schematics
export type Gate = { a: number; b: number }
export const parse = (hex: string): Gate[] => (hex.slice(2).match(/.{14}/g) ?? []).map((g) => ({ a: parseInt(g.slice(2, 8), 16), b: parseInt(g.slice(8, 14), 16) }))
export function layout(g: Gate[], nIn: number) {
  const n = new Map<number, { id: number; col: number; y: number; a?: number; b?: number }>()
  for (let i = 0; i < nIn; i++) n.set(2 + i, { id: 2 + i, col: 0, y: i })
  g.forEach((e, i) => n.set(2 + nIn + i, { id: 2 + nIn + i, col: 1 + Math.max(n.get(e.a)?.col ?? 0, n.get(e.b)?.col ?? 0), y: 0, ...e }))
  const cols: any[][] = []
  n.forEach((x) => (cols[x.col] ??= []).push(x))
  for (let c = 1; c < cols.length; c++) {
    const m = (x: any) => ((n.get(x.a)?.y ?? 0) + (n.get(x.b)?.y ?? 0)) / 2
    cols[c].sort((p, q) => m(p) - m(q))
    let prev = -Infinity
    for (const x of cols[c]) { x.y = Math.max(m(x), prev + 1); prev = x.y }
  }
  const ys = [...n.values()].map((x) => x.y)
  return { nodes: [...n.values()], byId: n, cols: cols.length, y0: Math.min(...ys), y1: Math.max(...ys) }
}
export const Schematic: React.FC<{ gates: Gate[]; nIn: number; w: number; h: number; from: number; to: number; stroke?: string; wire?: string; fill?: string; pulse?: boolean; gate?: number }> = ({ gates, nIn, w, h, from, to, stroke = C.ink, wire = '#b4b0a5', fill = C.white, pulse = true, gate = 1 }) => {
  const t = useT()
  const L = React.useMemo(() => layout(gates, nIn), [gates, nIn])
  const X = (c: number) => 20 + (c / Math.max(1, L.cols - 1)) * (w - 110)
  const Y = (y: number) => 24 + ((y - L.y0) / Math.max(1, L.y1 - L.y0)) * (h - 48)
  const s = Math.min(34, ((h - 48) / Math.max(1, L.y1 - L.y0)) * 0.62) * gate
  const span = (to - from) * 0.72
  return (
    <svg width={w} height={h} style={{ overflow: 'visible' }}>
      {L.nodes.flatMap((x) => x.a === undefined ? [] : [...new Set([x.a, x.b!])].filter((i) => i >= 2).map((i) => {
        const src = L.byId.get(i)!
        const x1 = X(src.col) + (src.col ? s * 1.28 : 0), y1 = Y(src.y), x2 = X(x.col), y2 = Y(x.y) + (x.a === x.b ? 0 : i === x.a ? -s * 0.25 : s * 0.25)
        const d = `M${x1},${y1} C${x1 + (x2 - x1) * 0.5},${y1} ${x2 - (x2 - x1) * 0.5},${y2} ${x2},${y2}`
        const a = from + ((x.col - 1) / L.cols) * span
        const p = ((t * 0.45 + i * 0.137 + x.id * 0.071) % 1)
        return [
          <path key={`${x.id}-${i}`} d={d} fill="none" stroke={wire} strokeWidth={1.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - mix(t, a, a + (to - from) * 0.28, 0, 1, inOut)} />,
          pulse && t > to ? <path key={`p${x.id}-${i}`} d={d} fill="none" stroke={C.orange} strokeWidth={2.2} pathLength={1} strokeDasharray="0.06 2" strokeDashoffset={-p * 1.1 + 0.06} opacity={0.85 * mix(t, to, to + 0.6)} /> : null,
        ]
      }))}
      {L.nodes.map((x) => {
        const a = from + (x.col / L.cols) * span, o = mix(t, a + 0.1, a + 0.45)
        if (x.a === undefined) return <circle key={x.id} cx={X(0)} cy={Y(x.y)} r={4.5 * o} fill={fill} stroke={stroke} strokeWidth={1.5} />
        return (
          <g key={x.id} opacity={o} transform={`translate(${X(x.col)},${Y(x.y)})`}>
            {x.a === x.b ? <path d={`M0,${-s * 0.42} L${s * 0.95},0 L0,${s * 0.42}Z`} fill={fill} stroke={stroke} strokeWidth={1.7} strokeLinejoin="round" /> : <path d={`M0,${-s / 2} h${s * 0.5} a${s / 2},${s / 2} 0 0 1 0,${s} h${-s * 0.5}Z`} fill={fill} stroke={stroke} strokeWidth={1.7} />}
            <circle cx={s * 1.13} cy={0} r={s * 0.135} fill={C.orange} />
          </g>
        )
      })}
    </svg>
  )
}

/** A whisper of grain, which also hides gradient banding in the encode. */
export const Grain: React.FC = () => { const fr = useCurrentFrame(); return <AbsoluteFill style={{ backgroundImage: `url(${staticFile('grain.png')})`, opacity: 0.03, mixBlendMode: 'soft-light', backgroundPosition: `${random(`gx${fr >> 1}`) * 512}px ${random(`gy${fr >> 1}`) * 512}px` }} /> }
