// Measures WCAG contrast of text tokens in both themes. Exits 1 below AA (4.5:1).
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('../src/design/tokens.css', import.meta.url), 'utf8')
const parse = (s) => Object.fromEntries([...s.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]))
const at = css.indexOf(":root[data-theme='dark'] {")
const light = parse(css.slice(0, at))
const themes = { light, dark: { ...light, ...parse(css.slice(at)) } }
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0)
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const pairs = []
for (const t of ['text', 'text-muted', 'text-subtle']) for (const b of ['bg', 'surface', 'surface-sunken']) pairs.push([t, b])
for (const t of ['success', 'danger', 'warning', 'info']) pairs.push([t, t + '-soft'], [t, 'surface'])
pairs.push(['accent-text', 'accent-soft'], ['accent-text', 'surface'], ['on-ink', 'ink'])
let bad = 0
for (const [name, t] of Object.entries(themes)) for (const [a, b] of pairs) { const r = ratio(t[a], t[b]); if (r < 4.5) { bad++; console.log('FAIL', name, a, 'on', b, r.toFixed(2)) } }
console.log(bad ? `${bad} below AA` : `all ${pairs.length * 2} pairs meet AA`)
process.exit(bad ? 1 : 0)
