/** Poster-written metadata is untrusted: coerce every field to bounded text so it can't crash or flood a reader. */
export type SpecKind = 'table' | 'rule' | 'js' | 'grid' | 'circuit'
export type BountyMeta = {
  title: string
  description: string
  inputLabels?: string[]
  outputLabels?: string[]
  /** How the requester defined the spec, so solvers can read it. Never executed. */
  spec?: { kind: SpecKind; source: string }
  /** Legacy free-text descriptions (v1). */
  inputs?: string
  outputs?: string
}

// Control characters, and the bidirectional overrides that can make text display as something else.
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(UNSAFE, '').slice(0, max) : '')
const labels = (v: unknown) => (Array.isArray(v) ? v.slice(0, 64).map((x) => text(x, 40)) : undefined)
const KINDS = ['table', 'rule', 'js', 'grid', 'circuit']

export function cleanMeta(v: unknown): BountyMeta {
  const m = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
  const s = (m.spec && typeof m.spec === 'object' ? m.spec : undefined) as Record<string, unknown> | undefined
  return {
    title: text(m.title, 120).trim() || 'Untitled bounty',
    description: text(m.description, 2000),
    inputLabels: labels(m.inputLabels),
    outputLabels: labels(m.outputLabels),
    spec: s && KINDS.includes(s.kind as string) ? { kind: s.kind as SpecKind, source: text(s.source, 6000) } : undefined,
    inputs: text(m.inputs, 400) || undefined,
    outputs: text(m.outputs, 400) || undefined,
  }
}

export function decodeMeta(uri: string): BountyMeta {
  try {
    const m = /^data:application\/json;base64,(.*)$/.exec(uri)
    if (!m) return cleanMeta({ title: uri })
    return cleanMeta(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0)))))
  } catch {
    return cleanMeta({})
  }
}
