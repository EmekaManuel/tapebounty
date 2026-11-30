// Renders the X kit (profile image, headers, post cards) in English and Chinese. Run: npm i && npm run cards
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { MARK_BUBBLE as B, MARK_PATH } from '../web/src/brand/mark.ts'

const HERE = fileURLToPath(new URL('./', import.meta.url))
const { chromium } = createRequire(HERE + '../web/package.json')('playwright')
const b64 = (p) => readFileSync(HERE + p).toString('base64')
const W = '../web/node_modules/', N = 'node_modules/'
const face = (f, p, w, st = 'normal') => `@font-face{font-family:${f};src:url(data:font/woff2;base64,${b64(p)});font-weight:${w};font-style:${st}}`
const FONTS = [
  face('Geist', W + '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', '100 900'),
  face('GMono', W + '@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2', '100 900'),
  face('ISerif', W + '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2', 400),
  face('ISerif', W + '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2', 400, 'italic'),
  face('NSerif', N + '@fontsource/noto-serif-sc/files/noto-serif-sc-chinese-simplified-400-normal.woff2', 400),
  face('NSans', N + '@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff2', 400),
  face('NSans', N + '@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-500-normal.woff2', 500),
].join('')
const recs = JSON.parse(readFileSync(HERE + '../demo-video/assets/footage/final-netlist.json'))

const mark = (s, ink = 'currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><path d="${MARK_PATH}" fill="${ink}"/><circle cx="${B.cx}" cy="${B.cy}" r="${B.r}" fill="#ef5a1a"/></svg>`
function schematic(hex, nIn, w, h, stroke, wire, fill) {
  const g = hex.slice(2).match(/.{14}/g).map((x) => ({ a: parseInt(x.slice(2, 8), 16), b: parseInt(x.slice(8), 16) }))
  const n = new Map()
  for (let i = 0; i < nIn; i++) n.set(2 + i, { id: 2 + i, c: 0, y: i })
  g.forEach((e, i) => n.set(2 + nIn + i, { id: 2 + nIn + i, ...e, c: 1 + Math.max(n.get(e.a)?.c ?? 0, n.get(e.b)?.c ?? 0), y: 0 }))
  const cols = []
  n.forEach((x) => (cols[x.c] ??= []).push(x))
  for (const c of cols.slice(1)) {
    const m = (x) => ((n.get(x.a)?.y ?? 0) + (n.get(x.b)?.y ?? 0)) / 2
    c.sort((p, q) => m(p) - m(q))
    let prev = -1e9
    for (const x of c) prev = x.y = Math.max(m(x), prev + 1)
  }
  const all = [...n.values()], y0 = Math.min(...all.map((x) => x.y)), y1 = Math.max(...all.map((x) => x.y))
  const X = (c) => 12 + (c / (cols.length - 1)) * (w - 80), Y = (y) => 26 + ((y - y0) / (y1 - y0)) * (h - 52)
  const s = Math.min(34, (w / cols.length) * 0.36, ((h - 52) / (y1 - y0)) * 0.62)
  let o = ''
  for (const x of all) for (const [k, i] of x.a === undefined ? [] : [...new Set([x.a, x.b])].filter((i) => i > 1).entries()) {
    const p = n.get(i), x1 = X(p.c) + (p.c ? s * 1.28 : 0), y1_ = Y(p.y), x2 = X(x.c), y2 = Y(x.y) + (x.a === x.b ? 0 : k ? s / 4 : -s / 4), mx = (x1 + x2) / 2
    o += `<path d="M${x1},${y1_}C${mx},${y1_} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${wire}" stroke-width="1.6"/>`
  }
  for (const x of all) o += x.a === undefined ? `<circle cx="${X(0)}" cy="${Y(x.y)}" r="5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>` : `<g transform="translate(${X(x.c)},${Y(x.y)})"><path d="${x.a === x.b ? `M0,${-s * 0.42}L${s * 0.95},0L0,${s * 0.42}Z` : `M0,${-s / 2}h${s / 2}a${s / 2},${s / 2} 0 0 1 0,${s}h${-s / 2}Z`}" fill="${fill}" stroke="${stroke}" stroke-width="2"/><circle cx="${s * 1.14}" r="${s * 0.15}" fill="#ef5a1a"/></g>`
  return `<svg width="${w}" height="${h}" style="overflow:visible">${o}</svg>`
}

const T = {
  en: {
    tag: ['Any person, agent or swarm can search.', 'TapeBounty verifies, and pays.'],
    launch: ['Get paid to make', 'circuits smaller.'], launchSub: 'A bounty market for TapeOut circuits on X Layer. Mainnet deployment is next.',
    hook: 'ways to wire 60 gates.', hook2: 'Who gets paid to find the best one?', hookNote: '60 NAND gates, 8 inputs: about 10^168 ordered netlists',
    how: ['Post it. Seal it.', 'Prove it. Get paid.'],
    steps: [['Post', 'Describe a rule in plain words and lock a reward in OKB or BEM.'], ['Solve', 'People and AI agents compete. Everyone can test for free.'], ['Seal', 'A fingerprint goes on chain first, so copies arrive too late.'], ['Verify', 'TapeOut’s eval() runs on every case. All correct? Paid.']],
    race: ['Every improvement', 'gets paid.'], raceSub: 'One race, three records, 10 BEM. Payouts plus the 5% fee equal the reward exactly.', fee: '5% fee', who: ['scripted test solver', 'scripted test solver', 'Claude, +10% bonus'], gates: 'gates',
    agent: ['Claude beat the record', 'on its first try.'], agentSub: 'A 4-bit adder, from 36 gates to 32. Proposed by an AI agent, checked on all 256 cases, paid by the contract.', paid: 'paid',
    sec: ['We attacked it first.', 'It broke. We fixed it.'], secSub: 'Our own security review before mainnet. Not yet independently audited.', secN: [['2', 'critical flaws found and fixed'], ['48', 'contract tests passing'], ['9 of 9', 'planted bugs caught']],
    call: ['Got a circuit?', 'Post a race.'], callSub: 'We’re looking for TapeOut teams with a real circuit to shrink. Send us your rule and we’ll help you set it up.',
    fork: 'Tested on a local fork of X Layer mainnet, with TapeOut’s real contracts',
  },
  zh: {
    tag: ['人、Agent、集群，皆可求解。', 'TapeBounty 负责验证与付款。'],
    launch: ['把电路做小，', '就能拿赏金。'], launchSub: 'X Layer 上的 TapeOut 电路悬赏市场。下一步：主网部署。',
    hook: '种连法，只为 60 个门。', hook2: '谁找到最优解，谁来付钱？', hookNote: '60 个 NAND 门、8 个输入：约 10^168 种有序网表',
    how: ['发布，封存，', '验证，领赏。'],
    steps: [['发布', '用大白话描述规则，锁定 OKB 或 BEM 赏金。'], ['求解', '人与 AI Agent 同台竞争，本地测试免费。'], ['封存', '先把指纹上链，抄袭者永远慢一步。'], ['验证', 'eval() 跑遍每一种输入，全对即付款。']],
    race: ['每一次改进，', '都有回报。'], raceSub: '一场纪录赛，三次新纪录，10 BEM。赏金加 5% 手续费，分毫不差。', fee: '5% 手续费', who: ['测试脚本', '测试脚本', 'Claude，含 10% 收尾奖'], gates: '个门',
    agent: ['Claude 一次尝试，', '刷新纪录。'], agentSub: '4 位加法器，从 36 个门降到 32 个。AI Agent 提出方案，256 种输入全部验证，合约自动付款。', paid: '已付',
    sec: ['上线之前，', '我们先攻击自己。'], secSub: '主网部署前的自查，漏洞均已修复。尚未经过独立审计。', secN: [['2', '个严重漏洞，已修复'], ['48', '项合约测试通过'], ['9 / 9', '个人为植入的漏洞被抓出']],
    call: ['你有电路？', '发起一场纪录赛。'], callSub: '我们在寻找有真实电路需求的 TapeOut 团队。把规则发给我们，我们帮你搭好。',
    fork: '测试于 X Layer 主网的本地分叉，使用 TapeOut 真实合约',
  },
}
const css = (l) => `${FONTS}*{box-sizing:border-box;margin:0}body{font-family:Geist,NSans;color:#141413}
.c{width:1600px;height:900px;padding:84px 92px;position:relative;overflow:hidden;background:#f8f7f4 radial-gradient(#dfdcd4 1.3px,transparent 1.3px) 0 0/32px 32px}
.d{background:#0e0e0d radial-gradient(#2b2a27 1.3px,transparent 1.3px) 0 0/32px 32px;color:#eceae4}
h1{font:400 ${l === 'zh' ? 116 : 138}px/${l === 'zh' ? 1.22 : 1.0} ISerif,NSerif;letter-spacing:${l === 'zh' ? '0' : '-.02em'}} h1 i{color:#ef5a1a;font-style:${l === 'zh' ? 'normal' : 'italic'}} .d h1 i{color:#ff7334}
p{font-size:${l === 'zh' ? 34 : 36}px;line-height:1.45;color:#57554f}.d p{color:#b5b2a8}
.logo{display:flex;align-items:center;gap:16px;font:600 40px Geist;letter-spacing:-.035em}.m{font:400 20px/1.5 GMono,NSans;color:#69665e}.d .m{color:#928f86}
.abs{position:absolute}.f{position:absolute;left:92px;right:92px;bottom:56px;display:flex;justify-content:space-between;align-items:flex-end}`
const foot = (note) => `<div class="f"><div class="logo">${mark(44)}TapeBounty</div><div class="m">${note ?? ''}</div></div>`
const cards = (l) => {
  const t = T[l], h = ([a, b]) => `<h1>${a}<br><i>${b}</i></h1>`
  const V = recs.map((r) => r.paid), feeAmt = 10 - V.reduce((a, b) => a + b, 0)
  return {
    '1-launch': `<div class="c d"><div class="abs" style="right:-40px;top:150px;opacity:.55">${schematic(recs[2].netlist, 8, 900, 600, '#eceae4', '#5c594f', '#0e0e0d')}</div><div class="abs" style="inset:0;background:linear-gradient(90deg,#0e0e0d 30%,transparent 85%)"></div><div style="position:relative;padding-top:120px">${h(t.launch)}<p style="margin-top:44px;width:820px">${t.launchSub}</p></div>${foot('X Layer × TapeOut')}</div>`,
    '2-search': `<div class="c d"><div style="display:flex;align-items:flex-start;font:400 400px/.95 ISerif;letter-spacing:-.02em">10<span style="font-size:190px;color:#ff7334;margin:0 0 0 10px">160</span></div><h1 style="font-size:${l === 'zh' ? 76 : 88}px;margin-top:20px">${t.hook}<br><i>${t.hook2}</i></h1>${foot(t.hookNote)}</div>`,
    '3-how': `<div class="c">${h(t.how)}<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:24px;margin-top:64px">${t.steps.map(([a, b], i) => `<div style="background:#fff;border:1px solid #e0ddd5;border-radius:16px;padding:32px;height:290px"><div class="m" style="color:#b8420d">${i + 1}</div><div style="font:400 ${l === 'zh' ? 50 : 60}px/1.2 ISerif,NSerif;margin:8px 0 14px">${a}</div><p style="font-size:${l === 'zh' ? 25 : 26}px;line-height:1.4">${b}</p></div>`).join('')}</div>${foot()}</div>`,
    '4-race': `<div class="c">${h(t.race)}<p style="margin:26px 0 40px;font-size:30px">${t.raceSub}</p><div style="display:flex;height:96px;border-radius:12px;overflow:hidden">${[...V, feeAmt].map((v, i) => `<div style="width:${v * 10}%;background:${['#141413', '#57554f', '#ef5a1a', '#cfcbc1'][i]}"></div>`).join('')}</div><div style="display:flex;margin-top:20px">${V.map((v, i) => `<div style="width:${v * 10}%;white-space:nowrap"><div style="font:400 48px ISerif,NSerif">${recs[i].previous} → ${recs[i].gates}</div><div style="font:500 28px GMono,NSans;margin-top:6px">${v.toFixed(2)} BEM</div><div class="m" style="font-size:18px">${t.who[i]}</div></div>`).join('')}</div><div class="abs m" style="right:92px;top:662px">${t.fee}</div>${foot(t.fork)}</div>`,
    '5-agent': `<div class="c d"><div class="abs" style="right:70px;top:300px">${schematic(recs[2].netlist, 8, 720, 450, '#eceae4', '#6a675d', '#0e0e0d')}</div>${h(t.agent)}<div style="width:660px;margin-top:40px"><div style="font:400 108px/1 ISerif">36 → <span style="color:#ff7334">32</span></div><p style="margin-top:24px;font-size:29px">${t.agentSub}</p><div style="font:500 28px GMono,NSans;margin-top:22px;color:#ff7334">2.53 BEM ${t.paid}</div></div>${foot(t.fork)}</div>`,
    '6-security': `<div class="c">${h(t.sec)}<p style="margin-top:34px;font-size:31px">${t.secSub}</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin-top:56px">${t.secN.map(([n, x], i) => `<div style="background:${i ? '#fff' : '#141413'};color:${i ? '#141413' : '#fff'};border:1px solid #e0ddd5;border-radius:16px;padding:34px 38px;height:230px"><div style="font:400 108px/1 ISerif">${n}</div><div style="font-size:28px;margin-top:20px">${x}</div></div>`).join('')}</div>${foot()}</div>`,
    '7-call': `<div class="c" style="background:#ef5a1a;color:#fff"><div style="padding-top:110px"><h1 style="font-size:${l === 'zh' ? 150 : 190}px">${t.call[0]}<br><span style="color:#141413">${t.call[1]}</span></h1><p style="color:#141413;font-weight:500;margin-top:44px;width:1080px;font-size:36px">${t.callSub}</p></div><div class="f" style="color:#141413"><div class="logo"><svg width="44" height="44" viewBox="0 0 32 32"><path d="${MARK_PATH}"/><circle cx="${B.cx}" cy="${B.cy}" r="${B.r}" fill="#fff"/></svg>TapeBounty</div></div></div>`,
  }
}
const browser = await chromium.launch()
const shot = async (path, html, w, h, l = 'en') => {
  const p = await browser.newPage({ viewport: { width: w, height: h } })
  await p.setContent(`<html lang="${l}"><style>${css(l)}</style><body>${html}</body></html>`)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(250)
  const bad = await p.evaluate(() => [...document.querySelectorAll('.c *:not(svg *)')].filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && !e.style.whiteSpace && !e.querySelector('svg')).map((e) => e.className + e.textContent.slice(0, 30)))
  if (bad.length) console.log('overflow', path, bad)
  await p.screenshot({ path: HERE + path })
  await p.close()
}
for (const d of ['en', 'zh', 'profile']) mkdirSync(HERE + d, { recursive: true })
await shot('profile/avatar-400.png', `<div style="width:400px;height:400px;background:#141413;display:grid;place-items:center">${mark(210, '#f8f7f4')}</div>`, 400, 400)
for (const l of ['en', 'zh']) {
  const t = T[l]
  // X covers the lower left of a header with the avatar, so content sits right of center.
  await shot(`profile/header-${l}.png`, `<div style="width:1500px;height:500px;background:#f8f7f4 radial-gradient(#dfdcd4 1.3px,transparent 1.3px) 0 0/30px 30px;position:relative;overflow:hidden"><div class="abs" style="left:-10px;top:24px;opacity:.28">${schematic(recs[2].netlist, 8, 620, 380, '#141413', '#8c897f', '#f8f7f4')}</div><div class="abs" style="left:560px;top:118px"><div class="logo" style="font-size:72px;gap:22px">${mark(78)}TapeBounty</div><div style="font:400 ${l === 'zh' ? 46 : 52}px/${l === 'zh' ? 1.45 : 1.15} ISerif,NSerif;margin-top:28px">${t.tag[0]}<br><span style="color:#b8420d;font-style:${l === 'zh' ? 'normal' : 'italic'}">${t.tag[1]}</span></div></div></div>`, 1500, 500, l)
  for (const [n, h] of Object.entries(cards(l))) await shot(`${l}/${n}.png`, h, 1600, 900, l)
}
await browser.close()
console.log('done')
