import React from 'react'
import { AbsoluteFill, Easing, Sequence, random } from 'remotion'
import records from '../../assets/footage/final-netlist.json'
import agentLog from '../../assets/footage/cli-agent.json'
import { C, Caption, Footage, Glow, Grain, Grid, Line, Mark, Rise, Schematic, ease, inOut, mix, mono, parse, sans, serif, useT } from './kit'
import { SLOTS, at, f } from './timing'

const FINAL = parse(records[2].netlist)
const Abs: React.FC<{ x?: number; y?: number; r?: number; b?: number; w?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x, y, r, b, w, style, children }) => <div style={{ position: 'absolute', left: x, top: y, right: r, bottom: b, width: w, ...style }}>{children}</div>
const Paper: React.FC<{ children: React.ReactNode }> = ({ children }) => <AbsoluteFill style={{ background: C.paper }}><Grid o={0.6} />{children}</AbsoluteFill>
const Drift: React.FC<{ k?: number; children: React.ReactNode }> = ({ k = 0.0042, children }) => { const t = useT(); return <AbsoluteFill style={{ transform: `scale(${1 + t * k})`, transformOrigin: '50% 48%' }}>{children}</AbsoluteFill> }
const Night: React.FC<{ children: React.ReactNode }> = ({ children }) => <AbsoluteFill style={{ background: C.night, color: '#eceae4' }}><Glow color="rgba(239,90,26,.10)" y={60} r={60} /><Grid dark o={0.8} />{children}<Grain /></AbsoluteFill>

// ------------------------------------------------------------ 1. hook
const COLS = 12, PER = 5
const pos = Array.from({ length: 60 }, (_, i) => ({ c: Math.floor(i / PER), x: 190 + Math.floor(i / PER) * 135, y: 180 + (i % PER) * 165 + (Math.floor(i / PER) % 2 ? 42 : 0) + (random(`j${i}`) - 0.5) * 50 }))
const Field: React.FC<{ wires: number; gates: (i: number) => number }> = ({ wires, gates }) => {
  const t = useT()
  const step = Math.floor(t < 1.6 ? t * 2 : 3 + (t - 1.6) * 7)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute' }}>
      {pos.flatMap((p, i) => [0, 1].map((k) => {
        const g = Math.floor((step + i * 0.61) / 1) // each gate re-wires on its own beat
        const from = p.c === 0 ? { x: 40, y: 130 + Math.floor(random(`i${i}${k}${g}`) * 8) * 118 } : pos[Math.floor(random(`w${i}${k}${g}`) * p.c * PER)]
        const x1 = from.x + (p.c ? 46 : 0), y2 = p.y + (k ? 10 : -10), mx = (x1 + p.x) / 2
        return <path key={`${i}${k}`} d={`M${x1},${from.y} C${mx},${from.y} ${mx},${y2} ${p.x},${y2}`} fill="none" stroke={random(`c${i}${k}${g}`) < 0.07 ? C.hot : 'rgba(236,234,228,.22)'} strokeWidth={1.4} opacity={wires * gates(i)} />
      }))}
      {pos.map((p, i) => (
        <g key={i} transform={`translate(${p.x},${p.y}) scale(${gates(i)})`} opacity={gates(i)}>
          <path d="M0,-18 h16 a18,18 0 0 1 0,36 h-16z" fill={C.night} stroke="rgba(236,234,228,.75)" strokeWidth={2} />
          <circle cx={39} cy={0} r={5} fill={C.orange} />
        </g>
      ))}
    </svg>
  )
}
export const Hook1: React.FC = () => {
  const t = useT()
  const s = at('hook1', 'more'), end = at('hook1', 'sixty', 1)
  const n = Math.round(mix(t, s + 0.3, end + 0.5, 1, 160, inOut))
  const push = 1 + t * 0.018
  return (
    <Night>
      <AbsoluteFill style={{ transform: `scale(${push})`, filter: t > s ? `blur(${mix(t, s, s + 0.8, 0, 2.5)}px)` : undefined, opacity: 1 - mix(t, s, s + 0.8, 0, 0.62) }}><Field wires={mix(t, 1.1, 2)} gates={(i) => mix(t, 0.25 + i * 0.018, 0.75 + i * 0.018, 0, 1, Easing.out(Easing.back(1.6)))} /></AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: mix(t, s, s + 0.5) }}>
        <div style={{ ...serif, fontSize: 430, lineHeight: 1, display: 'flex', alignItems: 'flex-start' }}>
          <span>10</span><span style={{ width: 300, marginLeft: 12, marginTop: -6, fontSize: 200, color: C.hot, fontVariantNumeric: 'tabular-nums' }}>{n}</span>
        </div>
        <Rise at={at('hook1', 'ways')} style={{ ...serif, fontSize: 58, color: '#cfcbc1', marginTop: 8 }}>ways to wire 60 gates</Rise>
        <Rise at={at('hook1', 'ways') + 0.4} style={{ ...mono, fontSize: 21, color: '#a8a59c', marginTop: 26 }}>60 NAND gates, 8 inputs: about 10^168 ordered netlists</Rise>
      </AbsoluteFill>
    </Night>
  )
}
export const Hook2: React.FC = () => {
  const t = useT()
  const so = at('hook2', 'so')
  return (
    <Night>
      <AbsoluteFill style={{ opacity: 0.22 * (1 - mix(t, 0.6, 1.8)) }}><Field wires={1} gates={() => 1} /></AbsoluteFill>
      <Abs x={310} y={150} style={{ opacity: 1 - mix(t, so - 0.1, so + 0.5, 0, 0.8), transform: `scale(${1 + t * 0.012})`, transformOrigin: '50% 50%' }}>
        <Schematic gates={FINAL} nIn={8} w={1300} h={760} from={0.2} to={2.2} stroke="#eceae4" wire="rgba(236,234,228,.4)" fill={C.night} />
      </Abs>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <Line at={so} style={{ ...serif, fontSize: 168 }}>Who gets paid</Line>
        <Line at={so + 0.35} style={{ ...serif, fontSize: 168, fontStyle: 'italic', color: C.hot }}>to find it?</Line>
      </AbsoluteFill>
    </Night>
  )
}

// ------------------------------------------------------------ 2. problem
export const Problem: React.FC = () => {
  const t = useT()
  const [hire, run, pub, hard] = [at('problem', 'hire'), at('problem', 'run'), at('problem', 'publish'), at('problem', 'hard')]
  const nothing = at('problem', 'nothing'), copy = at('problem', 'copy')
  const card = (a: number, n: number): React.CSSProperties => ({ position: 'absolute', left: 150 + n * 550, top: 270, width: 510, height: 590, background: C.white, border: `1px solid ${C.line}`, borderRadius: 16, padding: 44, boxSizing: 'border-box', boxShadow: '0 30px 80px rgba(20,20,19,.08)', opacity: mix(t, a - 0.15, a + 0.4), transform: `translateY(${(1 - mix(t, a - 0.15, a + 0.6)) * 60}px)` })
  const head: React.CSSProperties = { ...serif, fontSize: 54 }, sub: React.CSSProperties = { ...sans, fontSize: 25, color: C.mute, marginTop: 14, lineHeight: 1.35 }
  const every = at('problem', 'every')
  return (
    <Paper><Drift k={0.0026}>
      <Rise at={0} d={0.01} y={0} out={every - 0.35} style={{ position: 'absolute', left: 150, top: 400 }}>
        <Line at={0.1} style={{ ...serif, fontSize: 128 }}>On TapeOut, logic lives</Line>
        <Line at={at('problem', 'lives')} style={{ ...serif, fontSize: 128, fontStyle: 'italic', color: C.mute }}>on chain, as circuits.</Line>
      </Rise>
      <Rise at={every - 0.05} out={hire - 0.55} style={{ position: 'absolute', left: 150, top: 330, width: 1620 }}>
        <div style={{ ...serif, fontSize: 112 }}>Every gate costs something.</div>
        <div style={{ ...serif, fontSize: 112, fontStyle: 'italic', color: C.mute, opacity: mix(t, at('problem', 'paying') - 0.1, hard) }}>Paying for a better circuit is hard.</div>
        <svg width={1620} height={120} style={{ marginTop: 50 }}>{Array.from({ length: 26 }, (_, i) => <g key={i} transform={`translate(${i * 62 + 4},50) scale(${mix(t, every + 0.2 + i * 0.045, every + 0.6 + i * 0.045, 0, 1, Easing.out(Easing.back(1.8)))})`}><path d="M0,-17 h14 a17,17 0 0 1 0,34 h-14z" fill={C.white} stroke={C.ink} strokeWidth={2} /><circle cx={36} r={5} fill={C.orange} /></g>)}</svg>
      </Rise>
      <div style={card(hire, 0)}>
        <div style={head}>Hire someone</div><div style={sub}>You take their word that it works.</div>
        <div style={{ marginTop: 70, display: 'flex', gap: 22, alignItems: 'center' }}><div style={{ width: 84, height: 84, borderRadius: 99, background: C.sunk, border: `1px solid ${C.line}` }} /><div style={{ ...sans, background: C.sunk, padding: '24px 30px', borderRadius: 16, fontSize: 29, opacity: mix(t, at('problem', 'word') - 0.1, at('problem', 'word') + 0.3) }}>“Trust me, it works.”</div></div>
        <Rise at={at('problem', 'works') + 0.1} style={{ ...mono, fontSize: 21, color: C.red, marginTop: 92 }}>no proof</Rise>
      </div>
      <div style={card(run, 1)}>
        <div style={head}>Run a contest</div><div style={sub}>Everyone who got you most of the way earns nothing.</div>
        <div style={{ marginTop: 44, display: 'flex', flexDirection: 'column', gap: 20 }}>
          {[92, 66, 46, 40].map((w, i) => { const a = at('problem', 'everyone') + i * 0.22; return <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18 }}><div style={{ height: 30, width: w * 2.8 * mix(t, a, a + 0.6), borderRadius: 4, background: i === 3 ? C.orange : C.ink, opacity: i === 3 ? 1 : 1 - 0.7 * mix(t, nothing - 0.2, nothing + 0.3) }} /><span style={{ ...mono, fontSize: 22, color: i === 3 ? C.ink : C.red, opacity: mix(t, i === 3 ? nothing - 0.6 : nothing - 0.1, nothing + 0.3) }}>{i === 3 ? 'all' : 'nothing'}</span></div> })}
        </div>
      </div>
      <div style={card(pub, 2)}>
        <div style={head}>Publish it</div><div style={sub}>Anyone can copy it.</div>
        <div style={{ position: 'relative', height: 260, marginTop: 70 }}>
          {[3, 2, 1, 0].map((i) => { const a = mix(t, copy - 0.1 + i * 0.12, copy + 0.4 + i * 0.12); return <div key={i} style={{ position: 'absolute', left: 36 + i * 52 * a, top: i * 22 * a, width: 220, height: 150, background: C.white, border: `2px solid ${i ? C.line : C.ink}`, borderRadius: 12, opacity: i ? a : 1, display: 'grid', placeItems: 'center' }}><svg width={110} height={64}><path d="M10,10 h26 a22,22 0 0 1 0,44 h-26z" fill="none" stroke={i ? '#b4b0a5' : C.ink} strokeWidth={3} /><circle cx={72} cy={32} r={8} fill={i ? '#cfcbc1' : C.orange} /></svg></div> })}
        </div>
      </div>
      <Rise at={hire - 0.2} style={{ position: 'absolute', left: 150, top: 130, ...serif, fontSize: 74 }}>Three ways to pay for it. <i style={{ color: C.mute }}>Three ways to lose.</i></Rise>
    </Drift></Paper>
  )
}

// ------------------------------------------------------------ 3. reveal
export const Reveal: React.FC = () => {
  const t = useT()
  const post = at('reveal', 'post'), name = at('reveal', 'tapebounty')
  const out = mix(t, post - 0.15, post + 0.4, 0, 1, inOut)
  return (
    <Paper>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 46, opacity: 1 - out, transform: `scale(${1 + out * 0.08})` }}>
        <Mark size={230} at={-0.15} />
        <div style={{ overflow: 'hidden', padding: '20px 10px 30px 0' }}><div style={{ ...sans, fontSize: 190, fontWeight: 600, letterSpacing: '-0.04em', transform: `translateX(${(1 - mix(t, name - 0.25, name + 0.55)) * -105}%)` }}>TapeBounty</div></div>
      </AbsoluteFill>
      {t > post - 0.1 && <Shift by={post - 0.1}><Footage scene="home" tilt cursor={false} enter={1} cues={[[0, 'top'], [2.6, 2.05], [4.6, 'list'], [20, 'list']]} cam={[[0, 800, 450, 1], [2.2, 1074, 400, 1.35], [3.6, 800, 450, 1]]} /></Shift>}
      <Caption items={[[post + 0.1, 'Post the logic. Lock the reward.', at('reveal', 'contract') - 0.3], [at('reveal', 'contract'), <>Every answer, in <i>every possible case.</i></>]]} note={t > post ? 'The real app, on a local fork of X Layer mainnet. Hero panel is an illustrative example' : ''} />
    </Paper>
  )
}
const Shift: React.FC<{ by: number; children: React.ReactNode }> = ({ by, children }) => <Sequence from={f(by)} layout="none">{children}</Sequence>

// ------------------------------------------------------------ 4. demo
export const Post: React.FC = () => {
  const [desc, ans, works, n94, lock, set] = [at('post', 'describe'), at('post', 'tapebounty'), at('post', 'works'), at('post', 'ninetyfour'), at('post', 'lock'), at('post', 'set')]
  return (
    <Paper>
      <Footage scene="post" cues={[[0, 'start'], [desc - 0.1, 'template'], [desc + 3, 'template'], [ans - 0.9, 'inputs'], [ans - 0.4, 'inputs'], [ans + 0.2, 'answers'], [ans + 1, 'table'], [works - 0.4, 7.95], [works + 0.4, 'reward'], [works + 1.1, 14.5], [n94 - 0.5, 'race'], [n94 + 0.1, 15.7], [set - 0.2, 15.9], [set + 1.1, 'target'], [60, 'target']]}
        cam={[[0, 800, 450, 1], [desc + 0.3, 600, 640, 1.5], [ans - 0.6, 800, 450, 1], [ans + 1.3, 620, 480, 1.35], [works + 0.3, 800, 450, 1], [n94 + 0.2, 600, 300, 1.62], [lock + 0.6, 890, 320, 1.5], [set + 0.4, 700, 300, 1.55]]} />
      <Caption items={[[0.5, 'No circuit knowledge needed.'], [desc + 0.2, <>Describe the rule <i>in plain words.</i></>], [ans, 'It becomes an answer table: 32 cases.'], [n94 - 0.75, <>A simple version takes <span style={{ color: C.orange }}>94 gates.</span></>], [lock, <>Lock 4 BEM. <i>Target: 15 gates.</i></>]]} />
    </Paper>
  )
}
export const Solve: React.FC = () => {
  const [wrong, right, pays] = [at('solve', 'get'), at('solve', 'get', 1), at('solve', 'exactly')]
  return (
    <Paper>
      <Footage scene="solve" cues={[[0, 'start'], [1.0, 1.0], [wrong + 0.1, 'wrong'], [right - 0.9, 'wrong'], [right + 1.3, 'right'], [20, 'right']]}
        cam={[[0, 800, 450, 1], [1.5, 610, 370, 1.5]]} spot={[{ box: 'wrong', from: wrong + 0.15, to: right - 1 }, { box: 'right', from: right + 1.4, to: 30 }]} />
      <Caption items={[[0.4, 'Write logic. Test it in the browser.'], [wrong, <>Wrong? <i style={{ color: C.red }}>You know before you spend.</i></>], [right + 0.2, <>Right, at 20 gates. <span style={{ color: C.orange }}>Pays 2.4 BEM.</span></>]]} />
    </Paper>
  )
}
export const Seal: React.FC = () => {
  const t = useT()
  const [fp, age, so] = [at('seal', 'fingerprint'), at('seal', 'age'), at('seal', 'so')]
  return (
    <Paper>
      <Footage scene="solve" enter={0} cues={[[0, 'right'], [fp - 0.3, 11.2], [age - 0.6, 'sealed'], [age, 'waiting'], [20, 'waiting']]} cam={[[0, 610, 370, 1.5], [fp - 0.4, 800, 450, 1.35], [age, 600, 260, 1.5]]} spot={[{ box: 'waiting', from: age + 0.2, to: so - 0.1 }]}>
        <Rise at={so - 0.05} y={30} style={{ position: 'absolute', right: 60, bottom: 70, width: 760, background: C.white, borderRadius: 16, border: `1px solid ${C.line}`, padding: '34px 44px', boxSizing: 'border-box', boxShadow: '0 30px 90px rgba(20,20,19,.25)' }}>
          {[['Author', C.ink, 0, 1], ['Copier', C.red, 0.62, 1]].map(([n, c, s], i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '120px 1fr', alignItems: 'center', height: 70, ...sans, fontSize: 25 }}>{n as string}
              <div style={{ position: 'relative', height: 10, background: C.sunk, borderRadius: 9 }}><div style={{ position: 'absolute', left: `${(s as number) * 100}%`, width: `${(i ? 0.38 : 0.62) * 100 * mix(t, so + 0.3 + i * 0.9, so + 1.2 + i * 0.9, 0, 1, inOut)}%`, height: 10, borderRadius: 9, background: c as string }} />{!i && <div style={{ position: 'absolute', left: '62%', top: -13, width: 4, height: 110, background: C.orange, opacity: mix(t, so + 1.1, so + 1.3) }} />}</div>
            </div>
          ))}
          <div style={{ ...mono, fontSize: 18, color: C.subtle, marginTop: 14, display: 'flex', justifyContent: 'space-between' }}><span>sealed wait</span><span style={{ color: C.orange }}>author publishes</span><span>copier still waiting</span></div>
        </Rise>
      </Footage>
      <Caption items={[[0.3, 'Seal it first.'], [age - 0.2, <>The fingerprint must age <i>before anyone can reveal.</i></>], [so + 0.1, <>Copiers are <span style={{ color: C.orange }}>already too late.</span></>]]} />
    </Paper>
  )
}
export const Check: React.FC = () => {
  const [pub, ev, one, all, spot] = [at('check', 'publish'), at('check', 'eval'), at('check', 'one'), at('check', 'all'), at('check', 'paid')]
  return (
    <Paper>
      <Footage scene="solve" enter={0} cues={[[0, 'ready'], [pub + 0.6, 20.9], [ev - 0.2, 27], [one, 34], [all, 41], [spot - 0.2, 'paid'], [20, 'paid']]} cam={[[0, 600, 260, 1.5], [pub + 1.2, 800, 450, 1.7]]} />
      <Caption items={[[0.2, <>Ten minutes later: <i>publish.</i></>], [at('check', 'contract'), <>TapeOut’s own <span style={{ color: C.orange }}>eval()</span> on every case.</>], [one, 'One wrong output, and it fails.'], [all, <>All correct? <i>Paid on the spot.</i></>]]} note="Local fork of X Layer mainnet. Sealed wait fast-forwarded and network waits trimmed" />
    </Paper>
  )
}
export const CircuitScene: React.FC = () => {
  const it = at('circuit', "it's")
  return (
    <Paper>
      <Footage scene="solve" enter={0.6} cues={[[0, 45.2], [0.7, 'circuit'], [20, 'circuit']]} cursor={false} cam={[[0, 800, 450, 1], [1.3, 610, 250, 2.35], [it + 2.4, 760, 330, 1.35]]} />
      <Caption items={[[0.3, <>Not an illustration.</>], [it, <>The circuit that was just verified: <span style={{ color: C.orange }}>20 gates, not 94.</span></>]]} />
    </Paper>
  )
}

// ------------------------------------------------------------ 5. record race
export const Race: React.FC = () => {
  const t = useT()
  const [every, a, b, small] = [at('race', 'every'), at('race', 'fortyfour'), at('race', 'thirtysix'), at('race', 'and')]
  const steps = [{ g: 80, at: every }, { g: 44, at: a, paid: records[0].paid, saved: 36 }, { g: 36, at: b, paid: records[1].paid, saved: 8 }]
  const X = (i: number) => 250 + i * 500, Y = (g: number) => 300 + ((80 - g) / 48) * 520
  return (
    <Paper><Drift k={0.0034}>
      <Rise at={0.2} style={{ position: 'absolute', left: 150, top: 84, ...serif, fontSize: 86 }}>Every improvement <i style={{ color: C.orange }}>gets paid.</i></Rise>
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        {[70, 60, 50, 40].map((g) => <g key={g} opacity={mix(t, 0.4, 1)}><line x1={150} x2={1770} y1={Y(g)} y2={Y(g)} stroke={C.line} strokeWidth={1.5} /><text x={150} y={Y(g) - 10} style={mono} fontSize={18} fill={C.subtle}>{g} gates</text></g>)}
        {steps.slice(1).map((s, i) => <path key={i} d={`M${X(i) + 80},${Y(steps[i].g)} H${X(i + 1)} V${Y(s.g)}`} fill="none" stroke={C.ink} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - mix(t, s.at - 0.5, s.at + 0.35, 0, 1, inOut)} />)}
      </svg>
      {steps.map((s, i) => (
        <div key={i}>
          <Rise at={i ? s.at + 0.1 : 0.25} y={16} style={{ position: 'absolute', left: X(i) - 80, top: Y(s.g) - 50, width: 180, height: 100, background: i ? C.orange : C.ink, color: '#fff', borderRadius: 14, display: 'grid', placeItems: 'center', ...serif, fontSize: 70, boxShadow: '0 20px 50px rgba(20,20,19,.2)' }}>{s.g}</Rise>
          {s.paid && <Rise at={s.at + 0.45} style={{ position: 'absolute', left: X(i) - 80, top: Y(s.g) + 64, width: 420 }}><div style={{ ...serif, fontSize: 52 }}>{s.paid.toFixed(2)} BEM</div><div style={{ ...mono, fontSize: 20, color: C.mute }}>paid for {s.saved} gates saved</div></Rise>}
        </div>
      ))}
      <Rise at={small} style={{ position: 'absolute', right: 150, top: 150, width: 520, background: C.white, border: `1px solid ${C.line}`, borderRadius: 16, padding: 38, boxSizing: 'border-box', boxShadow: '0 30px 80px rgba(20,20,19,.12)' }}>
        <div style={{ ...mono, fontSize: 19, color: C.subtle }}>paid per gate saved</div>
        {steps.slice(1).map((s, i) => { const v = s.paid! / s.saved!; const p = mix(t, small + 0.3 + i * 0.5, small + 1.1 + i * 0.5); return <div key={i} style={{ marginTop: 24 }}><div style={{ ...sans, fontSize: 23, display: 'flex', justifyContent: 'space-between' }}><span>{i ? '44 → 36' : '80 → 44'}</span><b style={{ ...mono, fontWeight: 500 }}>{(v * p).toFixed(2)} BEM</b></div><div style={{ height: 14, marginTop: 10, borderRadius: 4, width: `${(v / 0.3) * 100 * p}%`, background: i ? C.orange : C.ink }} /></div> })}
      </Rise>
      <Abs x={150} b={48} style={{ ...mono, fontSize: 17, color: C.subtle }}>Race #0, “Shrink the 4-bit adder”. Figures read from the contract on the local fork, after the 5% fee</Abs>
    </Drift></Paper>
  )
}

// ------------------------------------------------------------ 6. agent
const LOG = agentLog.map((l) => l.s)
export const Agent: React.FC = () => {
  const t = useT()
  const cmd = 'agent run 0 --agent "claude -p …" --submit'
  const typed = cmd.slice(0, Math.floor(mix(t, 0.5, 2.0, 0, cmd.length, (x) => x)))
  const when = [at('agent', 'circuit') + 0.3, at('agent', 'smaller') + 0.2, at('agent', 'seals') + 0.1, at('agent', 'seals') + 0.45, at('agent', 'publishes'), at('agent', 'publishes') + 0.4, at('agent', 'publishes') + 0.75, at('agent', 'collects') - 0.1, at('agent', 'collects') + 0.15, at('agent', 'collects') + 0.45]
  return (
    <Night><Drift k={0.003}>
      <Rise at={0.2} style={{ position: 'absolute', left: 180, top: 84, ...serif, fontSize: 86 }}>AI agents <i style={{ color: C.hot }}>compete too.</i></Rise>
      <div style={{ position: 'absolute', left: 180, top: 236, width: 1010, height: 690, borderRadius: 16, background: '#161615', border: '1px solid #34322e', boxShadow: '0 60px 140px rgba(0,0,0,.55)', opacity: mix(t, 0.1, 0.7), transform: `translateY(${(1 - mix(t, 0.1, 0.9)) * 60}px)` }}>
        <div style={{ height: 52, borderBottom: '1px solid #2a2926', display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 24 }}>{[0, 1, 2].map((i) => <i key={i} style={{ width: 13, height: 13, borderRadius: 9, background: '#3a3935' }} />)}<span style={{ ...mono, fontSize: 17, color: '#75726a', marginLeft: 14 }}>tapebounty / web</span></div>
        <div style={{ ...mono, fontSize: 24, lineHeight: 2.1, padding: '20px 34px', color: '#cfcbc1' }}>
          <div><span style={{ color: C.hot }}>$ </span><span style={{ color: '#fff' }}>{typed}</span>{t < when[0] && <span style={{ opacity: Math.floor(t * 2.4) % 2 ? 1 : 0.15, color: C.hot }}>▍</span>}</div>
          {LOG.map((s, i) => { const o = mix(t, when[i], when[i] + 0.2); return <div key={i} style={{ opacity: o, height: o ? 51 : 0, overflow: 'hidden', color: /^RECORD/.test(s) ? C.hot : i === 0 ? '#fff' : undefined, fontWeight: /^RECORD/.test(s) ? 600 : 400 }}>{s}</div> })}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 1230, top: 236, width: 510, height: 690, opacity: mix(t, at('agent', 'proposes') - 0.2, at('agent', 'proposes') + 0.3) }}>
        <div style={{ ...mono, fontSize: 19, color: '#928f86' }}>the circuit Claude proposed</div>
        <div style={{ marginTop: 26 }}><Schematic gates={FINAL} nIn={8} w={560} h={520} gate={0.62} from={at('agent', 'proposes')} to={at('agent', 'computer') + 0.4} stroke="#eceae4" wire="rgba(236,234,228,.38)" fill={C.night} /></div>
        <Rise at={at('agent', 'circuit') + 0.5} style={{ ...serif, fontSize: 74, marginTop: 14 }}>36 → <span style={{ color: C.hot }}>32 gates</span></Rise>
      </div>
      <Abs x={180} b={48} style={{ ...mono, fontSize: 17, color: '#928f86' }}>Real output from a real Claude run against the contracts on the local fork. Waits trimmed, command shortened</Abs>
    </Drift></Night>
  )
}
export const Agent2: React.FC = () => (
  <Paper>
    <Footage scene="finish" cursor={false} enter={0.5} cues={[[0, 'top'], [20, 'top']]} cam={[[0, 800, 450, 1], [1.5, 760, 500, 1.35]]} spot={[{ box: 'aside', from: at('agent2', 'target') + 0.3, to: 30 }]} />
    <Caption items={[[0.2, <><span style={{ color: C.orange }}>32 gates.</span> Target reached.</>], [at('agent2', 'race'), <>Race over. <i>10 BEM, fully paid.</i></>]]} />
  </Paper>
)

// ------------------------------------------------------------ 7. why it matters
export const Why: React.FC = () => {
  const t = useT()
  const [j, o, tape, pay, rec] = [at('why', 'judges'), at('why', 'oracle'), at('why', 'tapeout'), at('why', 'payouts'), at('why', 'every')]
  const done = Math.floor(mix(t, tape - 0.1, pay - 0.2, 0, 256, inOut))
  const parts: [string, number, string][] = [['80 → 44', records[0].paid, C.ink], ['44 → 36', records[1].paid, '#57554f'], ['36 → 32', records[2].paid, C.orange], ['5% fee', 10 - records.reduce((s, r) => s + r.paid, 0), '#cfcbc1']]
  return (
    <Paper><Drift k={0.0034}>
      <Abs x={150} y={130}>
        <Line at={j - 0.25} style={{ ...serif, fontSize: 104 }}>No judges.</Line>
        <Line at={o - 0.3} style={{ ...serif, fontSize: 104 }}>No oracle.</Line>
        <Line at={tape - 0.1} style={{ ...serif, fontSize: 104, fontStyle: 'italic', color: C.orange }}>TapeOut decides.</Line>
      </Abs>
      <Rise at={0} style={{ position: 'absolute', right: 150, top: 136, width: 640 }}>
        <svg width={640} height={370}>{Array.from({ length: 256 }, (_, i) => <circle key={i} cx={10 + (i % 32) * 20} cy={10 + Math.floor(i / 32) * 40} r={6.5} fill={i < done ? C.orange : C.white} stroke={i < done ? C.orange : '#cfcbc1'} strokeWidth={1.5} />)}</svg>
        <div style={{ ...mono, fontSize: 22, color: C.mute }}><span style={{ color: C.ink }}>eval()</span> checked {done} of 256 cases</div>
      </Rise>
      <Rise at={pay - 0.2} style={{ position: 'absolute', left: 150, top: 640, width: 1620 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', ...serif, fontSize: 50 }}><span>Payouts always add up to the full reward.</span><span style={{ opacity: mix(t, at('why', 'full'), at('why', 'full') + 0.3) }}>10 BEM</span></div>
        <div style={{ display: 'flex', height: 84, marginTop: 24, borderRadius: 10, overflow: 'hidden' }}>{parts.map(([n, v, c], i) => <div key={n} style={{ width: `${v * 10 * mix(t, pay + i * 0.3, pay + 0.7 + i * 0.3, 0, 1, inOut)}%`, background: c }} />)}</div>
        <div style={{ display: 'flex', marginTop: 16, ...mono, fontSize: 20, color: C.mute }}>{parts.map(([n, v], i) => <div key={n} style={{ width: `${v * 10}%`, whiteSpace: 'nowrap', opacity: mix(t, pay + 0.4 + i * 0.3, pay + 0.8 + i * 0.3), ...(i === 3 ? { display: 'flex', justifyContent: 'flex-end' } : {}) }}>{n}{i < 3 && ` · ${v.toFixed(2)}`}</div>)}</div>
      </Rise>
      <Rise at={rec} style={{ position: 'absolute', left: 150, bottom: 70, ...serif, fontSize: 44, fontStyle: 'italic', color: C.mute }}>Every record is stored in the contract: solver, gates, payout, circuit.</Rise>
    </Drift></Paper>
  )
}
export const Biz: React.FC = () => {
  const t = useT()
  const [need, des, five, sells] = [at('biz', 'builders'), at('biz', 'designers'), at('biz', 'five'), at('biz', 'gates')]
  const lift = 1 - mix(t, five - 1.1, five - 0.3, 0, 1, inOut)
  const col = (a: number, l: number): React.CSSProperties => ({ position: 'absolute', left: l, top: 150, width: 780, opacity: mix(t, a - 0.15, a + 0.4), transform: `translateY(${(1 - mix(t, a - 0.15, a + 0.6)) * 40 + lift * 170}px) scale(${1 + lift * 0.12})`, transformOrigin: '0 50%' })
  const uses = ['createCPU', 'mint NAND', 'tapeout', 'eval', 'circuitInfo', 'BEM']
  return (
    <Paper><Drift k={0.003}>
      <div style={col(0.2, 150)}><div style={{ ...mono, fontSize: 22, color: C.orange }}>builders</div><div style={{ ...serif, fontSize: 82, marginTop: 14 }}>Need logic<br /><i style={{ color: C.mute }}>that’s proven.</i></div></div>
      <div style={col(des, 1010)}><div style={{ ...mono, fontSize: 22, color: C.orange }}>designers, students, agents</div><div style={{ ...serif, fontSize: 82, marginTop: 14 }}>Get paid to<br /><i style={{ color: C.mute }}>make it smaller.</i></div></div>
      <Rise at={five - 0.5} style={{ position: 'absolute', left: 150, top: 490, width: 780, height: 280, background: C.ink, color: '#fff', borderRadius: 16, padding: 46, boxSizing: 'border-box' }}><div style={{ ...serif, fontSize: 130, lineHeight: 0.9 }}>5%</div><div style={{ ...sans, fontSize: 30, color: '#cfcbc1', marginTop: 26 }}>of what it pays out</div></Rise>
      <Rise at={sells - 0.3} style={{ position: 'absolute', left: 1010, top: 490, width: 760, height: 280, background: C.orange, color: '#fff', borderRadius: 16, padding: 46, boxSizing: 'border-box' }}><svg width={420} height={117}>{[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${i * 98 + 4},58) scale(${mix(t, sells - 0.1 + i * 0.12, sells + 0.4 + i * 0.12, 0, 1, Easing.out(Easing.back(1.7)))})`}><path d="M0,-30 h24 a30,30 0 0 1 0,60 h-24z" fill="none" stroke="#fff" strokeWidth={4} /><circle cx={65} r={8} fill="#fff" /></g>)}</svg><div style={{ ...sans, fontSize: 30, marginTop: 26 }}>gates, from our own TapeOut processor</div></Rise>
      <Abs x={150} y={860} style={{ display: 'flex', gap: 18, alignItems: 'center', ...mono, fontSize: 24, color: C.mute }}><Rise at={sells + 0.1}>Built on TapeOut:</Rise>{uses.map((u, i) => <Rise key={u} at={sells + 0.2 + i * 0.12} y={12}><span style={{ border: `1px solid ${C.line}`, background: C.white, padding: '12px 20px', borderRadius: 8, color: C.ink }}>{u}</span></Rise>)}</Abs>
    </Drift></Paper>
  )
}

// ------------------------------------------------------------ 8. close
export const Close: React.FC = () => {
  const t = useT()
  const [p, a, s, tb, v, pay] = [at('close', 'any'), at('close', 'any', 1), at('close', 'any', 2), at('close', 'tapebounty'), at('close', 'verifies'), at('close', 'pays')]
  const out = mix(t, tb - 0.35, tb + 0.15, 0, 1, inOut)
  return (
    <Night>
      <Abs x={310} y={160} style={{ opacity: 0.2 * mix(t, 0, 1.5) * (1 - mix(t, tb, tb + 1, 0, 0.35)) }}><Schematic gates={FINAL} nIn={8} w={1300} h={760} from={0} to={2.4} stroke="#eceae4" wire="rgba(236,234,228,.6)" fill={C.night} /></Abs>
      <AbsoluteFill style={{ justifyContent: 'center', paddingLeft: 180, opacity: 1 - out, transform: `translateY(${-out * 40}px)` }}>
        <Line at={p - 0.1} style={{ ...serif, fontSize: 150 }}>Any person.</Line>
        <Line at={a - 0.1} style={{ ...serif, fontSize: 150 }}>Any agent.</Line>
        <Line at={s - 0.1} style={{ ...serif, fontSize: 150, fontStyle: 'italic', color: C.hot }}>Any swarm can search.</Line>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}><Mark size={170} color="#f8f7f4" at={tb - 0.2} /><div style={{ ...sans, fontSize: 150, fontWeight: 600, letterSpacing: '-0.04em', opacity: mix(t, tb + 0.1, tb + 0.6) }}>TapeBounty</div></div>
        <div style={{ ...serif, fontSize: 82, marginTop: 44, display: 'flex', gap: 22 }}><Rise at={v - 0.05}>Verifies,</Rise><Rise at={pay - 0.2} style={{ fontStyle: 'italic', color: C.hot }}>and pays.</Rise></div>
        <Rise at={pay + 0.8} style={{ ...mono, fontSize: 22, color: '#928f86', marginTop: 70 }}>Verified circuits on X Layer, built with TapeOut</Rise>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#000', opacity: mix(t, SLOTS.close.dur - 0.7, SLOTS.close.dur, 0, 1, inOut) }} />
    </Night>
  )
}
export const SCENES: Record<string, React.FC> = { hook1: Hook1, hook2: Hook2, problem: Problem, reveal: Reveal, post: Post, solve: Solve, seal: Seal, check: Check, circuit: CircuitScene, race: Race, agent: Agent, agent2: Agent2, why: Why, biz: Biz, close: Close }
