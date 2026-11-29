// Renders PNG brand assets into public/brand/ from the SVG mark and the /#/_og route.
// Prereq: `npm run dev` on :5173.   Run: npm run brand
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const OUT = new URL('../public/brand/', import.meta.url).pathname
const favicon = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')

const browser = await chromium.launch()

// Social image, rendered by the app itself (real fonts and a real circuit).
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.goto(`${APP}/#/_og`)
  await page.locator('.og .circuit').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${OUT}og-image.png` })
  console.log('og-image.png')
  await page.close()
}

// Icons from the favicon SVG.
for (const [name, size] of [['favicon-32.png', 32], ['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<html><body style="margin:0">${favicon.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`)
  await page.screenshot({ path: `${OUT}${name}`, omitBackground: true })
  console.log(name)
  await page.close()
}

await browser.close()
