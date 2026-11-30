// Drives the real UI against the local anvil fork with an injected test wallet, saving screenshots and a video.
// Prereqs: ./scripts/dev-fork.sh running, and `npm run dev` on :5173.
// Run: node scripts/ui-tour.mjs [outDir]          (VARIANTS_ONLY=1 for just the dark/mobile screenshots)
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const OUT = process.argv[2] ?? 'tour'
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const ACCOUNT = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8' // anvil #1, unlocked on anvil
mkdirSync(OUT, { recursive: true })

const injectWallet = (account) => {
  const rpc = async (method, params) => {
    const r = await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })
    const j = await r.json()
    if (j.error) throw Object.assign(new Error(j.error.message), { code: j.error.code, data: j.error.data })
    return j.result
  }
  window.ethereum = {
    request: async ({ method, params }) => {
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [account]
      if (method === 'eth_chainId') return '0x7a69'
      if (method === 'wallet_switchEthereumChain' || method === 'wallet_addEthereumChain') return null
      return rpc(method, params ?? [])
    },
    on() {},
    removeListener() {},
  }
}

const browser = await chromium.launch()

async function tour() {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, recordVideo: { dir: OUT, size: { width: 1360, height: 900 } }, colorScheme: 'light' })
  await ctx.addInitScript(injectWallet, ACCOUNT)
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
  const shot = async (name, full = true) => {
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full })
    console.log('shot', name)
  }
  const dialogDone = async (name, timeout = 120_000) => {
    const done = page.getByRole('dialog').getByRole('button', { name: 'Done' })
    await done.waitFor({ timeout })
    await shot(name, false)
    await done.click()
  }

  try {
    await page.goto(`${APP}/#/`)
    await page.locator('.btable__row--link').first().waitFor()
    await shot('01-home')

    await page.getByRole('link', { name: 'How it works' }).first().click()
    await page.getByText('Words you’ll see').waitFor()
    await shot('02-how')

    await page.getByRole('button', { name: 'Connect wallet' }).click()

    // Post wizard with the Access rule template
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Post a bounty' }).click()
    await page.getByRole('radio', { name: /Access rule/ }).click()
    await shot('03-post-describe')
    await page.getByRole('button', { name: 'Continue' }).click()
    await shot('04-post-inputs')
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.getByText('Preview of the answer table').waitFor()
    await shot('05-post-answers-rule')
    await page.getByRole('button', { name: 'Fill in a table' }).click()
    await shot('06-post-answers-table')
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.locator('#reward').fill('0.02')
    await shot('07-post-reward')
    await page.getByRole('button', { name: 'Continue' }).click()
    await shot('08-post-review')
    await page.getByRole('button', { name: /^Post bounty/ }).click()
    await dialogDone('08b-post-success')
    await page.waitForURL(/#\/bounty\/\d+/, { timeout: 30_000 })
    await page.locator('#answer').waitFor()
    await shot('09-bounty')

    // Solve: wrong answer, then right answer
    const editor = page.locator('#answer')
    await editor.fill('allow = member and paid')
    await page.getByText(/Case \d+ of 8 is wrong/).waitFor()
    await page.locator('#solve').screenshot({ path: `${OUT}/10-solve-wrong.png` })
    await editor.fill('allow = member and (paid or invited)')
    await page.getByText('Passes all 8 cases').waitFor()
    await page.locator('#solve').screenshot({ path: `${OUT}/11-solve-right.png` })
    console.log('shot 10/11 solve')
    await page.locator('#solve').getByRole('button', { name: 'Submit answer' }).click()
    await page.getByRole('dialog').waitFor()
    await page.waitForTimeout(2500)
    await shot('12-submit-dialog', false)
    await dialogDone('12b-submit-success', 180_000)
    await page.waitForTimeout(9_000) // allow the periodic refresh
    await shot('13-bounty-after')

    await page.getByRole('button', { name: 'Verify' }).first().click()
    await page.getByRole('button', { name: 'Run the check' }).click()
    await page.getByText(/All 8 cases match/).waitFor({ timeout: 60_000 })
    await shot('14-proof')

    await page.goto(`${APP}/#/design`)
    await page.getByRole('heading', { name: 'Principles' }).waitFor()
    await shot('15-design-system')
  } catch (e) {
    console.log('FAILED:', e.message.split('\n')[0])
    console.log('UI errors:', await page.locator('.ds-callout--danger').allInnerTexts().catch(() => []))
    await shot('99-failure')
  }
  await ctx.close()
}

async function variants() {
  for (const [name, opts] of [
    ['dark', { viewport: { width: 1360, height: 900 }, colorScheme: 'dark' }],
    ['mobile', { viewport: { width: 390, height: 844 }, colorScheme: 'light', deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  ]) {
    const ctx = await browser.newContext(opts)
    await ctx.addInitScript(injectWallet, ACCOUNT)
    if (name === 'dark') await ctx.addInitScript(() => localStorage.setItem('tb:theme', 'dark'))
    const page = await ctx.newPage()
    await page.goto(`${APP}/#/`)
    if (name === 'dark' && (await page.evaluate(() => document.documentElement.dataset.theme)) !== 'dark') throw new Error('dark theme not applied')
    await page.locator('.btable__row--link').first().waitFor()
    await page.screenshot({ path: `${OUT}/v-${name}-home.png`, fullPage: name === 'mobile' })
    await page.goto(`${APP}/#/bounty/0`)
    await page.getByText('What the circuit must do').waitFor()
    await page.screenshot({ path: `${OUT}/v-${name}-bounty.png`, fullPage: name === 'mobile' })
    await page.goto(`${APP}/#/post`)
    await page.getByText('Start from an example').waitFor()
    await page.screenshot({ path: `${OUT}/v-${name}-post.png`, fullPage: name === 'mobile' })
    console.log('shot variants', name)
    await ctx.close()
  }
}

if (!process.env.VARIANTS_ONLY) await tour()
await variants()
await browser.close()
console.log('done')
