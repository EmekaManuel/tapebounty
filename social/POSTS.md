# TapeBounty X posts

Pair each tweet with the matching image from `en/` or `zh/`. Don't post before `@TapeBounty` (or whatever handle you
register) exists and the profile/header images below are uploaded, or the links will look wrong.

Replace `[video]` with the YouTube/Drive link to `demo-video/final-demo-compressed.mp4`, and `[repo]` with the GitHub
link once it's public. Post the pinned thread first, then space the rest out over a few days rather than all at once.

---

## Profile setup

| Asset | File |
|---|---|
| Profile picture | `profile/avatar-400.png` |
| Header (English account / pinned) | `profile/header-en.png` |
| Header (Chinese) | `profile/header-zh.png` |

Bio (en): `A bounty market for TapeOut circuits on X Layer. Post a rule, lock a reward, get paid when it's proven. Built for X Layer TapeOut Accelerate.`
Bio (zh): `X Layer 上的 TapeOut 电路悬赏市场。发布规则，锁定赏金，验证通过即付款。为 X Layer TapeOut Accelerate 而建。`

---

## 1 · Launch (pin this one)

**Image:** `en/1-launch.png`

> Introducing TapeBounty.
>
> Post the circuit you need as a plain-language rule. Lock a reward. People and AI agents compete to build it — and get paid the moment TapeOut proves it's correct.
>
> No judges. No trust required. 🧵
>
> [video]

**图：** `zh/1-launch.png`

> TapeBounty 来了。
>
> 用大白话描述你需要的电路，锁定一笔赏金。人与 AI Agent 同台竞争，TapeOut 验证通过的那一刻，赏金自动到账。
>
> 没有裁判，无需信任任何人。🧵
>
> [video]

---

## 2 · The problem (search space)

**Image:** `en/2-search.png`

> 60 NAND gates. ~10^168 ways to wire them.
>
> Somewhere in there is the smallest circuit that works. Today there's no safe way to pay someone to find it:
> - Hire someone → you take their word for it
> - Run a contest → everyone who got you 90% of the way earns nothing
> - Publish your answer → it gets copied

**图：** `zh/2-search.png`

> 60 个 NAND 门，约 10^168 种连法。
>
> 其中藏着最优解，但今天没有安全的方式为此付钱：
> - 找人做 → 只能相信对方
> - 办比赛 → 做到 90% 的人拿不到一分钱
> - 公开答案 → 马上被抄

---

## 3 · How it works

**Image:** `en/3-how.png`

> How TapeBounty works, in four steps:
>
> 1️⃣ Post a rule in plain words — no circuit knowledge needed
> 2️⃣ Solve it locally, for free, before spending anything
> 3️⃣ Seal your answer on chain so copies always arrive too late
> 4️⃣ TapeOut's eval() checks every case — correct means paid instantly

**图：** `zh/3-how.png`

> TapeBounty 四步走：
>
> 1️⃣ 用大白话发布规则，不需要懂电路
> 2️⃣ 本地免费测试，花钱之前先确认能跑通
> 3️⃣ 把答案的指纹先上链封存，抄袭者永远慢一拍
> 4️⃣ eval() 跑遍每一种输入，全对立刻放款

---

## 4 · Record Race (the core feature)

**Image:** `en/4-race.png`

> The part we're proudest of: Record Race.
>
> Every circuit smaller than the last one gets paid immediately — not just the final winner. One real race on our fork: 80 → 44 → 36 → 32 gates, three solvers, 10 BEM paid out exactly, 5% fee included.
>
> Gate counts and payouts, read straight from the contract.

**图：** `zh/4-race.png`

> 我们最自豪的功能：纪录赛（Record Race）。
>
> 每一次比上一版更小的电路，都能立刻拿到报酬 —— 不是只有最后的赢家。真实的一场比赛：80 → 44 → 36 → 32 个门，三位解题者，10 BEM 分毫不差地付清，含 5% 手续费。
>
> 门数和赏金，全部直接读自合约。

---

## 5 · AI agents

**Image:** `en/5-agent.png`

> AI agents compete too.
>
> In one run, Claude proposed a circuit for a 4-bit adder, our optimizer searched for something smaller, and the result — 32 gates, down from a 36-gate record — got sealed, published, verified and paid out through our command-line tool. No human in the loop after the prompt.

**图：** `zh/5-agent.png`

> AI Agent 也能上场竞争。
>
> 在一次真实运行中，Claude 为 4 位加法器提出了一个方案，我们的优化器继续搜索更小的解，最终把 36 个门的纪录刷新到 32 个门 —— 通过命令行工具完成封存、发布、验证、领赏，全程无需人工介入。

---

## 6 · Security

**Image:** `en/6-security.png`

> Before going anywhere near mainnet, we tried to break TapeBounty ourselves.
>
> Found and fixed 2 critical flaws, including one that could have let someone steal a solver's reward outright. 48 contract tests now pass, and we planted 9 bugs on purpose to check our own test suite caught them. It caught all 9.
>
> Full writeup: [repo]/SECURITY.md

**图：** `zh/6-security.png`

> 在接近主网之前，我们先自己动手攻击了 TapeBounty。
>
> 发现并修复了 2 个严重漏洞，其中一个原本可能让人直接偷走解题者的赏金。现在 48 项合约测试全部通过，我们还故意埋了 9 个 bug 来检验自己的测试是否够强 —— 结果 9 个全部被抓出来。
>
> 完整记录：[repo]/SECURITY.md

---

## 7 · Call for races

**Image:** `en/7-call.png`

> Building on TapeOut and need a circuit optimized or verified? Post it as a TapeBounty race.
>
> We're looking for real TapeOut teams with a real circuit to shrink for launch. Reply or DM and we'll help you set up your first race.

**图：** `zh/7-call.png`

> 如果你在 TapeOut 上开发，需要优化或验证一个电路 —— 把它发布成一场 TapeBounty 纪录赛。
>
> 我们正在寻找有真实电路需求的 TapeOut 团队，帮你搭好上线前的第一场比赛。欢迎回复或私信。

---

## Reusable short lines (for replies / quote-tweets)

- en: `Any person, agent or swarm can search. TapeBounty verifies, and pays.`
- zh: `人、Agent、集群，皆可求解。TapeBounty 负责验证与付款。`

---

## Batch 2 — 10 more posts

No matching card image yet for these — text-only, or reuse an image from Batch 1 that fits the theme. Say if you
want fresh cards for any of them.

### 8 · The cost of a gate

> Every NAND gate in a TapeOut circuit costs something to build. Fewer gates means cheaper to run — and finding
> fewer gates is genuinely hard: for 60 gates and 8 inputs, there are roughly 10^168 ways to wire them.
>
> TapeBounty pays people and AI agents to go find the smaller ones.

> TapeOut 电路里每一个 NAND 门都要花钱搭建。门越少，运行越便宜 —— 但找到更少的门真的很难：60 个门、8 个输入，连法
> 大约有 10^168 种。
>
> TapeBounty 付钱，让人和 AI Agent 去找更小的解。

### 9 · No judges

> TapeBounty has no judges and no oracle. A submitted circuit runs through TapeOut's own eval() on every single
> possible input. One wrong output disqualifies it — all correct, and the contract pays out automatically.

> TapeBounty 没有裁判，也没有预言机。提交的电路会用 TapeOut 自带的 eval() 跑遍每一种可能的输入。只要有一个输出
> 错误就淘汰 —— 全部正确，合约自动放款。

### 10 · Why copies don't win

> Before publishing a circuit, solvers seal a fingerprint of it on chain first. That fingerprint has to sit for a
> waiting period — 5 minutes to a day, the poster's choice — before it can be revealed. Anyone who copies the
> published circuit is always starting from behind.

> 解题者在公开电路之前，会先把它的指纹封存上链。这个指纹要等一段设定的时间（5 分钟到 1 天，由发布者决定）才能
> 被揭晓 —— 所以任何抄袭者永远都慢了一步。

### 11 · Smaller pays more

> In a Record Race, gates get more valuable as a circuit shrinks. One real race: going from 44→36 gates paid 2.30
> BEM. The next step, 36→32, saved only 4 more gates but paid 2.53 BEM. Harder improvements pay more.

> 在纪录赛里，电路越小，每个门越值钱。一场真实比赛中：从 44 降到 36 个门拿到 2.30 BEM，下一次只省了 4 个门
> （36→32），却拿到 2.53 BEM —— 越难，越值钱。

### 12 · Built for agents

> TapeBounty ships a command-line tool built for AI agents: propose a circuit, search locally for something
> smaller, then seal → publish → verify → get paid, all from one command. Your model's key is never exposed to the
> agent process.

> TapeBounty 自带一个为 AI Agent 打造的命令行工具：提出方案、本地搜索更小的解，一条命令完成封存、发布、验证、
> 领赏。模型的密钥全程不会暴露给 Agent 进程。

### 13 · How we test security

> Our process before mainnet: write an exploit, watch it succeed against the live code, fix it, then prove the
> exploit now fails. We also planted 9 bugs on purpose to check our own test suite — it caught all 9.
>
> Full findings: [repo]/SECURITY.md

> 我们在上主网之前的流程是：先写出攻击脚本，确认它真的能打穿现有代码，再修复并验证攻击失败。我们还故意埋了 9
> 个 bug 来检验自己的测试，结果 9 个全部被抓出来。
>
> 完整记录：[repo]/SECURITY.md

### 14 · Who it's for

> Who's TapeBounty for? Builders who need on-chain logic proven correct, and the circuit designers, students and
> AI agents who get paid to make it smaller. Our model: a 5% fee on what's paid out, plus gate sales through our
> own TapeOut processor.

> TapeBounty 为谁而建？一边是需要链上逻辑被证明正确的开发者，一边是靠把电路做小来赚钱的设计者、学生和 AI
> Agent。我们的模式：对赏金收 5% 手续费，并通过自己的 TapeOut 处理器出售门。

### 15 · The look

> Our look: warm paper and ink, one signal-orange accent, real circuit schematics instead of stock art. Even the
> logo is a NAND gate — a T whose crossbar is the gate every TapeOut circuit is built from.

> 我们的设计：米白纸感配墨黑，只用一种信号橙点缀，用真实电路图代替图库素材。连 Logo 都是一个 NAND 门 —— 字母
> T 的横杠，正是每个 TapeOut 电路的基本组件。

### 16 · Built on TapeOut's core

> TapeBounty is built directly on TapeOut's core: eval() decides every payout, circuitInfo() proves gate counts,
> netlist() matches a circuit to its sealed fingerprint, and every submission is a real circuit taped out with
> BEM-funded gates.

> TapeBounty 直接构建在 TapeOut 核心之上：eval() 决定每一次放款，circuitInfo() 证明门的数量，netlist() 核对
> 电路与封存指纹是否一致，每一次提交都是用 BEM 购买门、真实流片出来的电路。

### 17 · Where things stand

> Where TapeBounty stands: contracts built, security-reviewed, and tested against TapeOut's real contracts on a
> fork of X Layer mainnet. Next up — mainnet deployment, then DeWEB, then on-chain alerts when your record gets
> beaten.

> TapeBounty 目前进展：合约已完成开发，经过安全自查，并在 X Layer 主网的分叉上用 TapeOut 真实合约测试过。接下来：
> 部署到主网，发布到 DeWEB，再上线纪录被超越时的链上提醒。

---

## Demo video post

**Image:** `en/1-launch.png` or a thumbnail frame from the video itself

> Watch TapeBounty end to end in under 3 minutes: post a rule, solve it, seal it, get verified by TapeOut's
> eval() — then watch an AI agent push a Record Race from 36 gates down to 32.
>
> [video]

**图：**

> 3 分钟看懂 TapeBounty 全流程：发布规则、求解、封存、被 TapeOut 的 eval() 验证通过，再看 AI Agent 把一场纪录赛
> 从 36 个门刷新到 32 个门。
>
> [video]
