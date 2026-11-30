// Contact sheets for review: node pipeline/stills.mjs outDir t1 t2 ...   (or step=4)
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const ST = fileURLToPath(new URL('../studio/', import.meta.url))
const req = createRequire(ST + 'package.json')
const { bundle } = req('@remotion/bundler')
const { selectComposition, renderStill, openBrowser } = req('@remotion/renderer')
const [out, ...a] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const serveUrl = await bundle({ entryPoint: ST + 'src/index.ts', publicDir: ST + '../assets' })
const puppeteerInstance = await openBrowser('chrome')
const composition = await selectComposition({ serveUrl, id: 'Film', puppeteerInstance })
const D = composition.durationInFrames / 60
const step = a[0]?.startsWith('step=') ? +a[0].slice(5) : 0
const ts = step ? Array.from({ length: Math.floor(D / step) }, (_, i) => +(i * step + step / 2).toFixed(2)) : a.map(Number)
const files = []
for (const t of ts) {
  const output = `${out}/${String(t.toFixed(2)).padStart(7, '0')}.jpg`
  await renderStill({ serveUrl, composition, frame: Math.round(t * 60), output, imageFormat: 'jpeg', jpegQuality: 90, scale: step ? 0.34 : 0.5, puppeteerInstance })
  files.push(output)
}
await puppeteerInstance.close({ silent: true })
const w = step ? 653 : 960, h = step ? 367 : 540, cols = step ? 3 : 2, per = step ? 18 : 8
for (let k = 0; k * per < files.length; k++) {
  const g = files.slice(k * per, (k + 1) * per)
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...g.flatMap((x) => ['-i', x]), '-filter_complex', g.map((_, i) => `[${i}]scale=${w}:${h}[v${i}];`).join('') + g.map((_, i) => `[v${i}]`).join('') + (g.length > 1 ? `xstack=inputs=${g.length}:fill=black:layout=` + g.map((_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * h}`).join('|') : 'copy'), '-frames:v', '1', `${out}/sheet${k}.png`])
}
console.log(D, 'seconds,', files.length, 'stills')
