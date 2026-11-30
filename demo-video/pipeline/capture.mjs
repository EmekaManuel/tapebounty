// Films the real app on the local fork at 3200x1800. Prereqs: ./scripts/dev-fork.sh (fresh) and `npm run dev` in web/.
// Every frame is a screenshot of the running product. Scripted actions (typing, scrolling, hovering) advance a
// synthetic clock so footage is smooth; waits for the network are recorded as they happen and trimmed in the edit.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const req = createRequire(ROOT + 'web/package.json')
const { chromium } = req('playwright')
const OUT = ROOT + 'demo-video/assets/footage/'
const APP = 'http://localhost:5173'
const RPC = 'http://127.0.0.1:8545'
const ENV = Object.fromEntries(readFileSync(ROOT + 'web/.env.local', 'utf8').trim().split('\n').map((l) => l.split('=')))
const only = process.argv.slice(2)
const BEM = '0x60e62Efa9405d6873C5deaBD4E6CC91c25363952'
const HOLDER = '0x571d447f4f24688eC35Ccf07f1D6993655F6aF15'
// Anvil's public development accounts. Not secrets, never used on a real network.
const POSTER = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'
const SOLVER = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC'
const KEYS = {
  a: ['0x90F79bf6EB2c4f870365E785982E1f101E93b906', '0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6'],
  b: ['0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65', '0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a'],
  agent: ['0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc', '0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba'],
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const rpc = async (method, params = []) => {
  const j = await (await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json()
  if (j.error) throw new Error(`${method}: ${j.error.message}`)
  return j.result
}
const warp = async (s) => { await rpc('evm_increaseTime', [s]); await rpc('evm_mine') }

const injectWallet = (account) => {
  window.ethereum = {
    request: async ({ method, params }) => {
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [account]
      if (method === 'eth_chainId') return '0x7a69'
      if (method.startsWith('wallet_')) return null
      const j = await (await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: params ?? [] }) })).json()
      if (j.error) throw Object.assign(new Error(j.error.message), { code: j.error.code, data: j.error.data })
      return j.result
    },
    on() {}, removeListener() {},
  }
  localStorage.setItem('tb:connected', '1')
  localStorage.setItem('tb:theme', 'light')
}

class Rec {
  constructor(page, scene) {
    Object.assign(this, { page, scene, t: 0, frames: [], cursor: [], labels: {}, boxes: {}, last: '' })
    this.dir = OUT + scene + '/'
    rmSync(this.dir, { recursive: true, force: true })
    mkdirSync(this.dir, { recursive: true })
  }
  async snap(dt = 0) {
    this.t += dt
    const buf = await this.page.screenshot({ type: 'jpeg', quality: 93 })
    const h = createHash('md5').update(buf).digest('hex')
    if (h === this.last) return
    this.last = h
    const f = `${String(this.frames.length).padStart(4, '0')}.jpg`
    writeFileSync(this.dir + f, buf)
    this.frames.push({ f, t: +this.t.toFixed(3) })
  }
  async label(n) { await this.snap(0.05); this.labels[n] = +this.t.toFixed(3); this.t += 0.05 }
  async box(n, loc) { const b = await loc.boundingBox(); if (b) this.boxes[n] = { x: b.x, y: b.y, w: b.width, h: b.height } }
  hold(s) { this.t += s }
  async show(loc) { // scroll smoothly, only if needed
    const b = await loc.boundingBox()
    if (b.y > 90 && b.y + Math.min(b.height, 600) < 860) return
    await this.scroll(b.y - 200)
  }
  async scroll(dy) {
    const n = 26
    const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)
    const from = await this.page.evaluate(() => scrollY)
    for (let i = 1; i <= n; i++) {
      await this.page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), from + dy * ease(i / n))
      await this.snap(1 / 30)
    }
  }
  async point(loc) {
    await this.show(loc)
    const b = await loc.boundingBox()
    const x = b.x + Math.min(b.width / 2, 260), y = b.y + b.height / 2
    this.t += 0.6
    this.cursor.push({ t: +this.t.toFixed(3), x, y })
    await this.page.mouse.move(x, y)
    await sleep(200)
    await this.snap(0.12)
    return [x, y]
  }
  async click(loc, after = 0.35) {
    const [x, y] = await this.point(loc)
    this.cursor.push({ t: +this.t.toFixed(3), x, y, click: true })
    await this.page.mouse.click(x, y)
    await sleep(260)
    await this.snap(0.1)
    this.t += after
  }
  async type(loc, text, dt = 0.045) {
    await this.click(loc, 0.1)
    await loc.fill('')
    for (const ch of text) { await loc.press(ch === '\n' ? 'Enter' : ch === ' ' ? 'Space' : ch); await this.snap(dt) }
  }
  async until(p, max = 120) { // film a real wait as it happens
    let done = false, err
    p.then(() => (done = true), (e) => { done = true; err = e })
    const t0 = Date.now()
    while (!done && Date.now() - t0 < max * 1000) { const a = Date.now(); await this.snap(0); this.t += Math.min(0.5, (Date.now() - a) / 1000) }
    if (err) throw err
    await this.snap(0.1)
  }
  save() {
    writeFileSync(this.dir + 'scene.json', JSON.stringify({ frames: this.frames, cursor: this.cursor, labels: this.labels, boxes: this.boxes, duration: +this.t.toFixed(3) }, null, 1))
    console.log(`${this.scene}: ${this.frames.length} frames, ${this.t.toFixed(1)}s, labels ${Object.keys(this.labels).join(' ')}`)
  }
}

const browser = await chromium.launch()
async function open(path, account) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' })
  if (account) await ctx.addInitScript(injectWallet, account)
  const page = await ctx.newPage()
  page.on('pageerror', (e) => { console.error('PAGE ERROR', e.message); process.exitCode = 1 })
  await page.goto(`${APP}/#${path}`)
  await page.evaluate(() => document.fonts.ready)
  await sleep(2500)
  return page
}
const dialogDone = (p) => p.getByRole('dialog').getByRole('button', { name: 'Done' })
const state = ROOT + 'demo-video/assets/footage/state.json'
const scenes = {
  async fund() {
    await rpc('anvil_impersonateAccount', [HOLDER])
    await rpc('anvil_setBalance', [HOLDER, '0x56BC75E2D63100000'])
    for (const [addr] of Object.values(KEYS)) {
      await rpc('anvil_setCode', [addr, '0x'])
      await rpc('eth_sendTransaction', [{ from: HOLDER, to: BEM, data: '0xa9059cbb' + addr.slice(2).toLowerCase().padStart(64, '0') + (20e8).toString(16).padStart(64, '0') }])
    }
  },
  async home() {
    const p = await open('/', SOLVER)
    await p.locator('.btable__row--link').first().waitFor()
    const r = new Rec(p, 'home')
    await r.label('top')
    await r.box('hero', p.locator('.home-hero__copy'))
    await r.box('specimen', p.locator('.specimen'))
    r.hold(2)
    await r.scroll(620)
    await r.label('list')
    r.hold(2)
    r.save()
  },
  async post() {
    const p = await open('/post', POSTER)
    const r = new Rec(p, 'post')
    const next = p.getByRole('button', { name: 'Continue' })
    await r.label('start')
    await r.click(p.getByRole('radio', { name: /Majority vote/ }))
    await r.label('template')
    await r.box('desc', p.locator('#desc'))
    r.hold(1.2)
    await r.click(next)
    await p.evaluate(() => scrollTo(0, 0)); await sleep(700)
    await r.label('inputs')
    await r.click(next)
    await p.evaluate(() => scrollTo(0, 0)); await sleep(700)
    await r.label('answers')
    await r.box('rule', p.locator('.ds-textarea--code'))
    await r.scroll(330)
    await r.label('table')
    await r.box('table', p.locator('.answer-table'))
    r.hold(1.5)
    await r.click(next)
    await p.evaluate(() => scrollTo(0, 0)); await sleep(700)
    await r.label('reward')
    await r.type(p.locator('#reward'), '4')
    await r.point(p.getByLabel('Token', { exact: true }))
    await p.getByLabel('Token', { exact: true }).selectOption({ label: 'BEM' })
    await r.snap(0.3)
    await r.click(p.getByRole('radio', { name: /Record race/ }))
    await r.label('race')
    await r.box('start', p.locator('#start-gates'))
    await r.type(p.locator('#target-gates'), '15')
    await r.label('target')
    r.hold(0.8)
    await r.click(next)
    await p.evaluate(() => scrollTo(0, 0)); await sleep(700)
    await r.label('review')
    await r.click(p.getByRole('button', { name: /^Post bounty/ }))
    await r.until(dialogDone(p).waitFor({ timeout: 120_000 }))
    await r.label('posted')
    r.hold(1)
    await dialogDone(p).click()
    await p.waitForURL(/#\/race\/\d+/)
    await sleep(2500)
    await p.evaluate(() => scrollTo(0, 0))
    await r.label('live')
    r.hold(1)
    writeFileSync(state, JSON.stringify({ race: p.url().split('/').pop() }))
    r.save()
  },
  async solve() {
    const { race } = JSON.parse(readFileSync(state))
    const p = await open(`/race/${race}`, SOLVER)
    const r = new Rec(p, 'solve')
    const ed = p.locator('#race-answer')
    await r.label('start')
    await r.scroll(290)
    await r.type(ed, 'two = (voter_1 & voter_2) | (voter_3 & (voter_1 | voter_2))\npasses = two & (voter_4 | voter_5)', 0.02)
    await p.getByText(/is wrong/).waitFor(); await sleep(200)
    await r.label('wrong')
    await r.box('wrong', p.locator('#solve .ds-callout'))
    r.hold(1.6)
    await r.type(ed, 'odd = voter_1 ^ voter_2 ^ voter_3\npair = (voter_1 & voter_2) | (voter_3 & (voter_1 ^ voter_2))\npasses = (pair & (odd | voter_4 | voter_5)) | (odd & voter_4 & voter_5)', 0.02)
    await p.getByText(/Pays/).first().waitFor(); await sleep(300)
    await r.label('right')
    await r.box('right', p.locator('#solve .ds-callout'))
    r.hold(1.6)
    await r.click(p.getByRole('button', { name: 'Seal this circuit' }))
    await r.until(dialogDone(p).waitFor({ timeout: 120_000 }))
    await r.label('sealed')
    r.hold(1.2)
    await r.click(dialogDone(p))
    await p.getByText(/^Publish in/).waitFor(); await sleep(900)
    await r.label('waiting')
    await r.box('waiting', p.locator('#solve'))
    r.hold(1.2)
    await warp(660)
    await p.reload(); await p.getByText('Ready to publish').waitFor(); await sleep(1500)
    await p.evaluate(() => scrollTo({ top: 290, behavior: 'instant' })); await sleep(300)
    await r.label('ready')
    await r.click(p.getByRole('button', { name: /Publish, reveal/ }))
    await r.until(dialogDone(p).waitFor({ timeout: 180_000 }))
    await r.label('paid')
    r.hold(1.2)
    await dialogDone(p).click()
    const won = p.getByRole('heading', { name: /Current record/ })
    await won.waitFor(); await sleep(1500)
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await r.scroll((await won.boundingBox()).y - 110)
    await r.label('circuit')
    await r.box('circuit', p.locator('.circuit-frame'))
    await r.box('history', p.locator('.ds-table').first())
    r.hold(2)
    r.save()
  },
  async race() {
    const r0 = (expr) => `s0 = a0 ^ b0\nc0 = a0 & b0\ns1 = a1 ^ b1 ^ c0\n${expr}`
    const sol = {
      a: r0('c1 = (a1 & b1) | (c0 & (a1 | b1))\ns2 = a2 ^ b2 ^ c1\nc2 = (a2 & b2) | (c1 & (a2 | b2))\ns3 = a3 ^ b3 ^ c2\ncarry = (a3 & b3) | (c2 & (a3 | b3))'),
      b: r0('c1 = (a1 & b1) | (c0 & (a1 | b1))\ns2 = a2 ^ b2 ^ c1\nc2 = (a2 & b2) | (c1 & (a2 ^ b2))\ns3 = a3 ^ b3 ^ c2\ncarry = (a3 & b3) | (c2 & (a3 ^ b3))'),
    }
    const p = await open('/race/0', SOLVER)
    const r = new Rec(p, 'race')
    await r.label('start')
    for (const k of ['a', 'b']) {
      writeFileSync(WORK + `${k}.txt`, sol[k])
      const [log] = await cli(['submit', '0', WORK + `${k}.txt`], KEYS[k][1])
      writeFileSync(OUT + `cli-${k}.json`, JSON.stringify(log, null, 1))
      await p.reload(); await p.getByText('Current record').waitFor(); await sleep(2500)
      await p.evaluate(() => scrollTo(0, 0)); await sleep(300)
      await r.label(`record-${k}`)
      await r.box(`aside-${k}`, p.locator('aside .ds-card').first())
      r.hold(1)
      const hist = p.getByRole('heading', { name: 'Record history' })
      await r.scroll((await hist.boundingBox()).y - 330)
      await r.label(`history-${k}`)
      await r.box(`history-${k}`, p.locator('.ds-card').filter({ has: hist }))
      r.hold(1)
    }
    r.save()
  },
  async agent() {
    // A real Claude model, with tools disabled, run by the real CLI.
    const cmd = `claude -p --tools "" "Solve the circuit design task given as JSON on stdin. Think about sharing XOR terms between sum and carry. Output only the solution, one assignment per line, no prose."`
    const [log, code] = await cli(['run', '0', '--agent', cmd, '--rounds', '4', '--seconds', '15', '--submit'], KEYS.agent[1])
    writeFileSync(OUT + 'cli-agent.json', JSON.stringify(log, null, 1))
    if (code) throw new Error('agent run failed')
  },
  async finish() {
    const p = await open('/race/0', SOLVER)
    await p.getByText('Final circuit').waitFor()
    const r = new Rec(p, 'finish')
    await r.label('top')
    await r.box('circuit', p.locator('.circuit-frame'))
    await r.box('aside', p.locator('aside .ds-card').first())
    r.hold(1)
    const hist = p.getByRole('heading', { name: 'Record history' })
    await r.scroll((await hist.boundingBox()).y - 330)
    await r.label('history')
    await r.box('history', p.locator('.ds-card').filter({ has: hist }))
    r.hold(1)
    await p.goto(`${APP}/#/leaderboard`); await p.getByText('Gates saved').waitFor(); await sleep(800)
    await p.evaluate(() => scrollTo(0, 0)); await sleep(300)
    await r.label('board')
    await r.box('board', p.locator('.ds-card').first())
    r.hold(1)
    // The exact data behind the schematic animation.
    writeFileSync(OUT + 'final-netlist.json', JSON.stringify(await (async () => {
      const { createPublicClient, http } = req('viem')
      const c = createPublicClient({ transport: http(RPC) })
      const { recordRaceAbi } = await import(ROOT + 'web/src/abi/RecordRace.ts')
      const { circuitsAbi } = await import(ROOT + 'web/src/abi/tapeout.ts')
      const recs = await c.readContract({ address: ENV.VITE_RACE_ADDRESS, abi: recordRaceAbi, functionName: 'getRecords', args: [0n] })
      const out = []
      for (const x of recs) out.push({ solver: x.solver, gates: x.gates, previous: x.previous, paid: Number(x.paid) / 1e8, finisher: x.finisher, netlist: await c.readContract({ address: x.cpu, abi: circuitsAbi, functionName: 'netlist', args: [x.circuitId] }) })
      return out
    })(), null, 1))
    r.save()
  },
}
const WORK = OUT + 'work/'
mkdirSync(WORK, { recursive: true })
function cli(args, key) {
  return new Promise((ok) => {
    const t0 = Date.now()
    const log = []
    const p = spawn('node', [ROOT + 'web/cli/tapebounty.ts', ...args], { cwd: WORK, env: { ...process.env, RACE: ENV.VITE_RACE_ADDRESS, CPU: ENV.VITE_CPU_ADDRESS, RPC_URL: RPC, PRIVATE_KEY: key } })
    const on = (d) => {
      for (const s of String(d).split('\n').filter(Boolean)) {
        log.push({ t: (Date.now() - t0) / 1000, s })
        console.log('  cli |', s)
        if (/^publishing in/.test(s)) setTimeout(() => warp(310), 1200)
      }
    }
    p.stdout.on('data', on)
    p.stderr.on('data', on)
    p.on('close', (c) => ok([log, c]))
  })
}
for (const [n, fn] of Object.entries(scenes)) {
  if (only.length && !only.includes(n)) continue
  console.log(`== ${n}`)
  await fn()
}
await browser.close()
