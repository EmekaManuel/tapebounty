import React from 'react'
import { AbsoluteFill, Audio, Composition, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { SCENES } from './scenes'
import { C, inOut, mix } from './kit'
import { FPS, SLOTS, TOTAL, V, at, f } from './timing'

const CUT = 0.6
/** Scenes overlap slightly. Footage continues through hard cuts; everything else slides in like a sheet of paper. */
const HARD = new Set(['seal', 'check'])
const Enter: React.FC<{ hard: boolean; children: React.ReactNode }> = ({ hard, children }) => {
  const t = useCurrentFrame() / FPS
  const p = hard ? 1 : mix(t, 0, CUT, 0, 1, inOut)
  return <AbsoluteFill style={{ transform: p < 1 ? `translateY(${(1 - p) * 100}%)` : undefined, boxShadow: p < 1 ? '0 -30px 80px rgba(0,0,0,.18)' : undefined }}>{children}</AbsoluteFill>
}
const abs = (id: string, w: string, n = 0) => SLOTS[id].start + at(id, w, n)
type Hit = [number, string, number]
const S = (id: string, d = 0) => SLOTS[id].start + d
const sfx: Hit[] = [
  ...Array.from({ length: 12 }, (_, i): Hit => [0.3 + i * 0.09, 'tick', 0.1]),
  [abs('hook1', 'sixty', 1) + 0.45, 'thud', 0.75], [S('hook2'), 'whoosh', 0.22], [abs('hook2', 'so'), 'thud', 0.5],
  [S('problem'), 'whoosh', 0.18], [abs('problem', 'hire') - 0.1, 'whoosh', 0.13], [abs('problem', 'run') - 0.1, 'whoosh', 0.13], [abs('problem', 'publish') - 0.1, 'whoosh', 0.13], [abs('problem', 'nothing'), 'error', 0.16],
  [S('reveal', 0.1), 'whoosh', 0.2], [S('reveal', 1.05), 'chime', 0.32], [abs('reveal', 'post') - 0.2, 'whoosh', 0.24],
  [abs('post', 'describe') - 0.2, 'click', 0.22], [abs('post', 'ninetyfour'), 'tick', 0.3], [abs('post', 'fifteen'), 'tick', 0.25],
  ...Array.from({ length: 16 }, (_, i): Hit => [S('solve', 1.15 + i * 0.16), 'key', 0.07]),
  [abs('solve', 'wrong'), 'error', 0.22], ...Array.from({ length: 14 }, (_, i): Hit => [abs('solve', 'get', 1) - 0.6 + i * 0.13, 'key', 0.07]), [abs('solve', 'get', 1) + 1.35, 'chime', 0.2],
  [abs('seal', 'fingerprint') - 0.45, 'click', 0.22], [abs('seal', 'so'), 'whoosh', 0.18], [abs('seal', 'late'), 'thud', 0.28],
  [abs('check', 'publish') + 0.35, 'click', 0.24], [abs('check', 'paid') - 0.15, 'chime', 0.36],
  [S('circuit'), 'whoosh', 0.14], [abs('race', 'fortyfour'), 'thud', 0.4], [abs('race', 'thirtysix'), 'thud', 0.45],
  [S('agent'), 'whoosh', 0.2], ...Array.from({ length: 20 }, (_, i): Hit => [S('agent', 0.5 + i * 0.075), 'key', 0.07]), [abs('agent', 'collects') + 0.45, 'chime', 0.36],
  [S('agent2'), 'whoosh', 0.14], [abs('agent2', 'race'), 'thud', 0.4],
  [abs('why', 'judges') - 0.2, 'tick', 0.2], [abs('why', 'oracle') - 0.2, 'tick', 0.2], ...Array.from({ length: 18 }, (_, i): Hit => [abs('why', 'tapeout') + i * 0.11, 'tick', 0.06]),
  [abs('biz', 'five') - 0.4, 'whoosh', 0.12], [abs('biz', 'gates') - 0.3, 'whoosh', 0.12], [S('close'), 'whoosh', 0.2], [abs('close', 'tapebounty'), 'thud', 0.5], [abs('close', 'pays'), 'chime', 0.4],
]
const duck = (t: number) => {
  let d = 0
  for (const s of Object.values(SLOTS)) d = Math.max(d, mix(t, s.voiceAt - 0.35, s.voiceAt, 0, 1, inOut) * (1 - mix(t, s.voiceAt + V[s.id].end, s.voiceAt + V[s.id].end + 0.7, 0, 1, inOut)))
  return (0.62 - 0.34 * d) * mix(t, 40, 75, 1, 0.66, inOut) * mix(t, 0, 0.8) * (1 - mix(t, TOTAL - 2.6, TOTAL - 0.1, 0, 1, inOut))
}
const Film: React.FC = () => (
  <AbsoluteFill style={{ background: C.night }}>
    {Object.values(SLOTS).map((s, i, all) => {
      const Scene = SCENES[s.id]
      const tail = i + 1 < all.length && !HARD.has(all[i + 1].id) ? CUT : 0
      return <Sequence key={s.id} name={s.id} from={f(s.start)} durationInFrames={f(s.start + s.dur + tail) - f(s.start)}><Enter hard={i === 0 || HARD.has(s.id)}><Scene /></Enter></Sequence>
    })}
    {Object.values(SLOTS).map((s) => <Sequence key={s.id} from={f(s.voiceAt)} layout="none"><Audio src={staticFile(`voice/${s.id}.mp3`)} /></Sequence>)}
    <Audio src={staticFile('audio/music.mp3')} volume={(fr) => duck(fr / FPS)} />
    {sfx.map(([t, n, v], i) => <Sequence key={i} from={Math.max(0, f(t))} durationInFrames={110} layout="none"><Audio src={staticFile(`audio/${n}.wav`)} volume={v} /></Sequence>)}
  </AbsoluteFill>
)
export const Root: React.FC = () => <Composition id="Film" component={Film} durationInFrames={f(TOTAL)} fps={FPS} width={1920} height={1080} />
