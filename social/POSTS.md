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
