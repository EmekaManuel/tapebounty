// Browser test of Record race on the local fork. Run: node scripts/race-tour.mjs [outDir]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const OUT = process.argv[2] ?? 'tour'
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const ACCOUNT = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'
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


const rpc = (method, params = []) => fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } })
await ctx.addInitScript(injectWallet, ACCOUNT)
await ctx.addInitScript(() => localStorage.setItem('tb:connected', '1'))
const page = await ctx.newPage()
let failed = false
page.on('pageerror', (e) => { failed = true; console.log('PAGE ERROR', e.message) })
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png`, fullPage: true })
const done = async () => {
  const b = page.getByRole('dialog').getByRole('button', { name: 'Done' })
  await b.waitFor({ timeout: 120_000 })
  await b.click()
}
try {
  await page.goto(`${APP}/#/post`)
  await page.getByRole('radio', { name: /Access rule/ }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Continue' }).click()
  await page.locator('#reward').fill('4')
  await page.getByLabel('Token', { exact: true }).selectOption({ label: 'BEM' })
  await page.getByRole('radio', { name: /Record race/ }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByText('Enter a target smaller').waitFor() // validation
  await page.locator('#start-gates').fill('20')
  await page.locator('#target-gates').fill('5')
  await shot('r1-post')
  await page.getByRole('button', { name: 'Continue' }).click()
  await shot('r2-review')
  await page.getByRole('button', { name: /^Post bounty/ }).click()
  await done()
  await page.waitForURL(/#\/race\/\d+/)
  const answer = async (src) => {
    await page.locator('#race-answer').fill(src)
    await page.getByText(/^Correct with/).waitFor()
    await page.getByText(/Pays/).first().waitFor()
    await shot('r3-quote')
    await page.getByRole('button', { name: 'Seal this circuit' }).click()
    await done()
    const pub = page.getByRole('button', { name: /Publish, reveal/ })
    if (!(await pub.isDisabled())) throw new Error('publish must be locked while sealed')
    await page.reload() // sealed progress must survive a reload
    await page.getByText(/^Publish in/).waitFor()
    await rpc('evm_increaseTime', [660])
    await rpc('evm_mine')
    await page.reload()
    await page.getByText('Ready to publish').waitFor()
    await page.getByRole('button', { name: /Publish, reveal/ }).click()
    await done()
  }
  await page.locator('#race-answer').fill('allow = member and paid')
  await page.getByText(/is wrong/).waitFor()
  await answer('allow = ~~(member and paid) or ~~(member and invited) or (member and paid and invited)')
  await page.getByText('Current record').waitFor()
  await shot('r4-record')
  await answer('allow = member and (paid or invited)')
  await page.getByText('Final circuit').waitFor()
  await page.getByText('reached target').waitFor()
  await shot('r5-solved')
  await page.goto(`${APP}/#/leaderboard`)
  await page.getByText('Gates saved').waitFor()
  console.log('leaderboard:', (await page.locator('tbody tr').first().innerText()).replace(/\s+/g, ' '))
  await shot('r6-leaderboard')
  await page.evaluate(() => localStorage.setItem('tb:theme', 'dark'))
  await page.goto(`${APP}/#/race/0`)
  await page.reload()
  await page.getByText('Record history').waitFor()
  await shot('r7-dark')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('r8-mobile')
  await page.getByText('Record history').waitFor()
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (over > 0) throw new Error(`mobile page overflows by ${over}px`)
} catch (e) {
  failed = true
  console.log('FAILED', e.message.split('\n').slice(0, 4).join(' | '), await page.locator('.ds-callout--danger').allInnerTexts().catch(() => []))
  await shot('r99-failure')
}
await browser.close()
console.log(failed ? 'race tour FAILED' : 'race tour passed')
process.exit(failed ? 1 : 0)
