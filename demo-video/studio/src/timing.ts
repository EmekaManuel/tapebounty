// Scene timing is derived from the narration's word timestamps, so re-recording a line re-times the film.
const ctx = (require as any).context('../../assets/voice', false, /\.json$/)
type Voice = { text: string; end: number; words: [string, number, number][] }
export const V: Record<string, Voice> = Object.fromEntries(ctx.keys().map((k: string) => [k.slice(2, -5), ctx(k)]))
export const FPS = 60
export const f = (s: number) => Math.round(s * FPS)
/** [line, pause before it, tail after it]. Each entry is one scene. */
const PLAN: [string, number, number][] = [
  ['hook1', 0.9, 0.35], ['hook2', 0.25, 0.9], ['problem', 0.4, 0.7], ['reveal', 1.0, 0.6], ['post', 0.4, 0.7], ['solve', 0.35, 0.5],
  ['seal', 0.3, 0.6], ['check', 0.3, 0.6], ['circuit', 0.3, 0.8], ['race', 0.4, 0.7], ['agent', 0.4, 0.4], ['agent2', 0.25, 0.9],
  ['why', 0.3, 0.8], ['biz', 0.4, 0.7], ['close', 0.5, 3.4],
]
export type Slot = { id: string; start: number; dur: number; pre: number; voiceAt: number }
let t = 0
export const SLOTS: Record<string, Slot> = {}
for (const [id, pre, post] of PLAN) {
  const dur = pre + V[id].end + post
  SLOTS[id] = { id, start: t, dur, pre, voiceAt: t + pre }
  t += dur
}
export const TOTAL = t
/** Scene-local time at which a word is spoken (nth match). */
export function at(id: string, word: string, n = 0) {
  const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '')
  // Exact matches win, so "so" never finds "somewhere".
  const exact = V[id].words.filter(([w]) => clean(w) === word)
  const hit = (exact.length ? exact : V[id].words.filter(([w]) => clean(w).startsWith(word)))[n]
  if (!hit) throw new Error(`${id}: no word "${word}" #${n}`)
  return SLOTS[id].pre + hit[1]
}
