// Drives the real UI against the local anvil fork with an injected test wallet, saving screenshots and a video.
// Prereqs: ./scripts/dev-fork.sh running, and `npm run dev` on :5173.
// Run: node scripts/ui-tour.mjs [outDir]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const OUT = process.argv[2] ?? 'tour'
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const ACCOUNT = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8' // anvil #1, unlocked on anvil
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, recordVideo: { dir: OUT, size: { width: 1360, height: 900 } }, colorScheme: 'dark' })
await ctx.addInitScript((account) => {
  const rpc = async (method, params) => {
    const r = await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })
    const j = await r.json()
    if (j.error) throw Object.assign(new Error(j.error.message), { code: j.error.code, data: j.error.data })
    return j.result
  }
  window.ethereum = {
    isTestWallet: true,
    request: async ({ method, params }) => {
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [account]
      if (method === 'eth_chainId') return '0x7a69'
      if (method === 'wallet_switchEthereumChain' || method === 'wallet_addEthereumChain') return null
      return rpc(method, params ?? [])
    },
    on() {},
    removeListener() {},
  }
}, ACCOUNT)

const page = await ctx.newPage()
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
const shot = async (name) => {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true })
  console.log('shot', name)
}

await page.goto(`${APP}/#/`)
await page.getByText('Connect wallet').click()
await page.locator('.card').first().waitFor()
await shot('01-explore')

// Post a bounty from the "Fee tier" example
await page.getByRole('link', { name: 'Post a bounty' }).first().click()
await page.getByRole('button', { name: 'Fee tier' }).click()
await page.locator('label:has-text("Reward") input').fill('0.01')
await shot('02-post')
await page.getByRole('button', { name: 'Post bounty' }).click()
await page.waitForURL(/#\/bounty\/\d+/, { timeout: 60_000 })
await page.getByText('Solve this bounty').waitFor()
await shot('03-bounty')

// Solve: a wrong attempt first, then the right one
const editor = page.locator('.solve textarea.code')
await editor.fill('out0 = i4\nout1 = i3')
await page.getByText(/Row \d+ fails/).waitFor()
await shot('04-solve-fail')
await editor.fill(`ge12 = i3 & i2
ge4 = i3 | i2
t3 = ge12 & i4
t2 = ~t3 & (i3 | (i4 & i5))
t1 = ~t3 & ~t2 & ge4
out0 = t3 | t1
out1 = t3 | t2`)
await page.getByText(/Passes all 64 rows locally/).waitFor()
await shot('05-solve-pass')

try {
  const step = async (label) => {
    await page.getByRole('button', { name: label }).click()
    console.log('clicked', label.toString())
  }
  await step(/^Commit/)
  await page.getByRole('button', { name: /^Tape out/ }).waitFor({ timeout: 60_000 })
  await step(/^Tape out/)
  await page.getByRole('button', { name: /^Reveal circuit/ }).waitFor({ timeout: 90_000 })
  await step(/^Reveal circuit/)
  await page.getByRole('button', { name: /^Verify on chain/ }).waitFor({ timeout: 60_000 })
  await step(/^Verify on chain/)
  await page.getByText(/Verified on every row/).waitFor({ timeout: 120_000 })
  await page.waitForTimeout(11_000) // allow the 10s refresh to update the submissions table
  await shot('06-verified')

  await page.getByRole('button', { name: 'proof' }).first().click()
  await page.getByRole('button', { name: /Re-verify every row/ }).click()
  await page.getByText(/All 64 rows match/).waitFor({ timeout: 60_000 })
  await shot('07-proof')
} catch (e) {
  console.log('FAILED:', e.message.split('\n')[0])
  console.log('UI errors:', await page.locator('.notice-bad').allInnerTexts().catch(() => []))
  await shot('99-failure').catch(() => {})
}

await ctx.close()
await browser.close()
console.log('done')
