/**
 * Every piece of TapeBounty's own interface copy, in English and Chinese, in one place so the two can be read
 * side by side. `Dict` is the explicit shape both `en` and `zh` are checked against, so a key missing from either
 * language is a type error.
 *
 * Deliberately NOT translated: anything a poster or solver typed themselves (a bounty's title, description, its
 * rule source code, custom input/output labels) — that content is theirs, in whatever language they wrote it.
 * `namesOf()`'s *fallback* labels ("Input 1", "Answer") are ours and are translated below; they're display-only
 * and never feed the compiler (see `lib/board.ts`).
 *
 * The four starter templates in `post.templates` are the one place wording and functionality intersect: a
 * template's `inputs`/`outputs` labels double as the identifiers its `source` rule compiles against, so those
 * three fields stay in English in both languages (see `TEMPLATE_BASE` in `pages/Post.tsx`). Only each template's
 * `name`, `blurb`, `title` and `description` — pure description, not code — are translated here.
 */
import type { ReactNode } from 'react'
import type { Lang } from './lang'

export type Dict = {
  common: {
    yes: string
    no: string
    bounty: string
    posted: (addr: ReactNode, id: number) => ReactNode
    close: string
    winFirst: string
    winSmallest: string
    casesCount: (n: number) => string
    inputsAnswer: (nIn: number) => string
  }
  nav: {
    bounties: string
    post: string
    leaderboard: string
    how: string
    designSystem: string
    main: string
    footer: string
    menu: string
    skipToContent: string
    tagline: string
  }
  wallet: {
    getWallet: string
    connect: string
    disconnect: string
    switchTo: (chain: string) => string
    noProvider: string
  }
  banner: {
    notDeployedTitle: string
    notDeployedBody: ReactNode
    wrongNetworkTitle: string
    wrongNetworkBody: (chain: string) => string
  }
  theme: { toLight: string; toDark: string }
  languageToggle: { toEnglish: string; toChinese: string }
  home: {
    heroTitle: ReactNode
    heroLead: string
    points: { title: string; body: string }[]
    bountiesTitle: string
    filterOpen: string
    filterDone: string
    filterAll: string
    loadError: string
    colBounty: string
    colCases: string
    colAnswers: string
    colStatus: string
    colReward: string
    raceLabel: string
    raceSolved: string
    raceRecord: (n: number) => string
    raceTarget: (n: number) => string
    daysLeftShort: (s: string) => string
    emptyTitleOpen: string
    emptyTitleOther: string
    emptyBody: string
  }
  howItWorks: {
    pageLabel: string
    title: string
    lead: string
    toc: { href: string; label: string }[]
    posters: { icon: string; title: string; lead: string; steps: { title: string; body: string }[]; cta: string }
    solvers: { icon: string; title: string; lead: string; steps: { title: string; body: ReactNode }[]; cta: string }
    example: { label: string; title: string; p1: ReactNode; p2: string; p3: string }
    fair: { label: string; title: string; cards: { title: string; body: string }[] }
    races: { label: string; title: string; p1: string; p2: string; p3: string }
    costs: { label: string; title: string; lead: string; rows: [string, string][] }
    glossaryLabel: string
    glossaryTitle: string
    faqLabel: string
    faqTitle: string
    faq: [string, string][]
    readyTitle: string
    readyBody: string
    readyBrowse: string
    readyPost: string
  }
  post: {
    pageLabel: string
    title: string
    lead: string
    steps: string[]
    durations: { value: number; label: string }[]
    templates: Record<'access' | 'vote' | 'discount' | 'blank', { name: string; blurb: string; title: string; description: string }>
    inputWord: string
    answerWord: string
    namePlaceholder: (kind: 'input' | 'answer') => string
    nameAria: (kind: 'input' | 'answer', i: number) => string
    removeAria: (kind: 'input' | 'answer', i: number) => string
    addInput: string
    addAnswer: string
    step0: { chooseTemplate: string; templatesAria: string; nameLabel: string; nameHint: string; namePlaceholder: string; whatLabel: string; whatHint: string; whatPlaceholder: string }
    step1: { inputsTitle: string; inputsBody: string; answersTitle: string; answersBody: string; caseCount: (nIn: number, cases: string) => ReactNode }
    step2: {
      title: string
      methodLabel: string
      methodTable: string
      methodRule: string
      methodCode: string
      tooManyTitle: string
      tooManyBody: (nIn: number, cases: string) => ReactNode
      clickHint: string
      ruleHint: (outId: string, inId0: string, inId1: string) => ReactNode
      codeHint: string
      inputsLabel: string
      answersLabel: string
      ruleAria: string
      previewLabel: string
    }
    step3: {
      rewardLabel: string
      rewardHint: (race: boolean) => ReactNode
      tokenAria: string
      whoWinsLabel: string
      whoWinsAria: string
      winFirstTitle: string
      winFirstDesc: string
      winSmallestTitle: string
      winSmallestDesc: string
      winRaceTitle: string
      winRaceDesc: string
      startGatesLabel: string
      startGatesHint: (suggested?: number) => string
      targetGatesLabel: string
      targetGatesHint: string
      sealedWaitLabel: string
      sealedWaitHint: string
      raceWarnTitle: string
      raceWarnBody: string
      openForLabel: string
      advanced: string
      revealWindowLabel: string
      revealWindowHint: string
      maxGatesLabel: string
      maxGatesHint: string
    }
    step4: {
      title: string
      name: string
      description: string
      inputs: string
      answers: string
      casesChecked: string
      winner: string
      winnerRace: (start: number, goal: number) => string
      openFor: string
      untilTarget: string
      rewardNow: string
      postingFee: string
      platformFee: string
      platformFeeValue: string
      ifNobodyWins: string
      ifNobodyWinsRace: string
      ifNobodyWinsNormal: string
      connectNote: string
    }
    beforeContinue: string
    back: string
    continue: string
    postButton: (reward: string, symbol: string) => string
    connectToPost: string
    asideTitle: string
    untitled: string
    noDescription: string
    tips: string[]
    tipCancelRace: string
    tipCancelNormal: string
    errors: {
      tooLarge: string
      writeRule: string
      writeCode: string
      giveName: string
      describeRule: string
      inputNeedsName: string
      answerNeedsName: string
      dupInputName: string
      dupAnswerName: string
      sharedName: string
      rewardPositive: string
      targetSmaller: string
      sealedWaitRange: string
    }
    submitFlow: {
      allowHold: (reward: string, symbol: string) => string
      postTask: string
      posting: string
      liveTitle: string
      liveBody: string
    }
  }
  bountyPage: {
    allBounties: string
    notFoundTitle: string
    seeAll: string
    whatTitle: string
    whatBody: (nIn: number, nOut: number, rows: string) => ReactNode
    inputsLabel: string
    answersLabel: string
    useAs: (id: string) => string
    writeAs: (id: string) => string
    posterRule: string
    answerTableSummary: (rows: string) => string
    winningCircuit: string
    leadingCircuit: string
    circuitSummary: (id: string, gates: number, rows: string) => string
    verified: string
    answersTitle: string
    submittedCount: (n: number) => string
    noAnswers: string
    you: string
    reserved: (rel: string) => string
    reservedWithCircuit: (rel: string, id: string, gates: number) => string
    hide: string
    verify: string
    rewardLabel: string
    escrowHint: ReactNode
    timeline: string[]
    closes: string
    payoutUnlocks: string
    answersCount: string
    gateLimit: string
    winnerTitle: string
    leadingTitle: string
    leaderBody: (gates: number) => string
    releasePayment: string
    refund: string
    submitAnswer: string
    noJudges: (rows: string) => ReactNode
    howItWorksLink: string
    proof: {
      title: string
      body: (rows: string) => string
      checking: string
      done: string
      stopped: string
      allMatch: (rows: string) => string
      mismatch: (n: number) => string
      runAgain: string
      runCheck: string
      viewOnExplorer: string
      fingerprint: (hash: string) => string
      processor: (hash: string) => string
    }
    badge: { winner: string; leading: string; sealed: string; checking: (pct: number) => string; passed: string; failed: string }
    settle: { releasing: string; refunding: string; payWinner: string; returnReward: string; paymentSentTitle: string; refundSentTitle: string; paymentSentBody: string; refundSentBody: string }
  }
  racePage: {
    loadError: string
    allBounties: string
    solved: string
    openUntilSolved: string
    recordRace: string
    postedBy: (addr: ReactNode, id: number) => ReactNode
    finalCircuit: string
    currentRecord: string
    gatesSuffix: (n: number) => string
    recordHistory: string
    thSolver: string
    thGates: string
    thSaved: string
    thPaid: string
    thWhen: string
    reachedTarget: string
    startingSize: string
    whatTitle: string
    answerTableSummary: (rows: string) => string
    rewardFullyPaid: string
    rewardLeft: string
    progressAria: (record: number, target: number) => string
    startLabel: (n: number) => string
    recordLabel: (n: number) => string
    targetLabel: (n: number) => string
    oneMoreGate: (amount: string) => string
    noDeadline: (dur: string) => string
    relaxTitle: (n: number) => string
    relaxPending: (rel: string) => string
    applyNow: string
    applyTargetLabel: string
    relaxTitleCard: string
    relaxBody: (min: number, max: number) => string
    newTargetAria: string
    announce: string
    applyTargetTask: string
    announceTargetTask: string
  }
  leaderboard: {
    title: string
    description: (record: number, solve: number, win: number) => string
    emptyTitle: string
    emptyBody: string
    findBounty: string
    th: { rank: string; solver: string; points: string; records: string; gatesSaved: string; racesSolved: string; bountiesWon: string; earned: string }
  }
  solve: {
    errLatch: string
    errRef: string
    taskReserve: string
    taskBuyGates: (n: bigint) => string
    taskPublish: string
    taskReveal: string
    taskCheckAll: (rows: number) => string
    taskCheckRange: (a: number, b: number) => string
    errNoCircuitInTx: string
    errCaseWrong: (n: number) => string
    submittingAnswer: string
    submittingSealed: string
    passedTitle: string
    passedBody: (rows: number) => string
    reservedTitle: string
    reservedBody: (deadline: string) => string
    finishingTitle: string
    errShapeMismatch: (gotIn: number, gotOut: number, wantIn: number, wantOut: number) => string
    errNotOwner: string
    failSentence: (conds: string, exp: string) => ReactNode
    heading: string
    subtitleFirst: string
    subtitleSmallest: string
    startOver: string
    useInputs: string
    writeFor: string
    answerLabel: string
    answerHint: ReactNode
    examplePrefix: string
    emptyHint: (rows: number) => ReactNode
    errorTitle: string
    caseWrongTitle: (n: number, rows: number) => string
    showInTable: string
    passesAllTitle: (rows: number) => string
    usesGates: (n: number) => ReactNode
    overCap: (max: number) => string
    costsLabel: string
    gatesWord: string
    networkFees: string
    shownInWallet: string
    connectToSubmit: string
    closed: string
    submitAnswer: string
    submitSealed: string
    confirmSteps: string
    importSummary: string
    importBody: string
    processorPlaceholder: string
    circuitNumberPlaceholder: string
    processorAria: string
    circuitNumberAria: string
    loadCircuit: string
    copyWarning: string
    steps: { reserve: string; publish: string; reveal: string; check: string }
    reservedAs: (n: number) => string
    publishedAs: (id: string) => string
    revealsOpenIn: (dur: string) => string
    revealExpired: string
    openForAnother: (dur: string) => string
    casesChecked: (done: number, rows: number) => string
    passedEveryCase: string
    inTheLead: string
    anotherAhead: string
    caseFailed: (n: number) => string
    cannotWin: string
    publishRevealCheck: string
    revealOpensIn: (dur: string) => string
    continueChecking: string
    loadingSubmission: string
  }
  raceSolve: {
    errRefLatch: string
    taskSeal: string
    sealedTitle: string
    sealedBody: (dur: string) => string
    reserving: string
    taskBuyGates: (n: number) => string
    taskPublish: string
    taskReveal: string
    taskCheckAll: (rows: number) => string
    taskCheckRange: (a: number, b: number) => string
    errCaseWrong: string
    errStale: string
    claiming: string
    newRecordTitle: string
    newRecordBody: string
    heading: string
    startOver: string
    inputsLabel: string
    answersLabel: string
    circuitLabel: string
    circuitHint: ReactNode
    writeUnder: (record: number, rows: number) => string
    errorTitle: string
    caseWrong: (n: number, rows: number) => string
    notBeating: (gates: number, record: number) => string
    correctWith: (gates: number) => string
    saves: (n: number) => string
    paysAt: (amt: string) => ReactNode
    sealCircuit: string
    connectToCompete: string
    publishIn: (dur: string) => string
    readyToPublish: string
    sealedNotice: (dur: string) => string
    publishButton: string
  }
  claimBanner: { waiting: (amount: string, symbol: string) => string; claiming: string; claim: string }
  specimen: {
    example: string
    winningCircuit: string
    nandGates: (n: number) => string
    answerTable: string
    cases: (n: number) => string
    casesMatched: string
    checkedBy: string
    exampleReward: string
  }
  circuitDiagram: { tooLarge: (gates: number) => string; ariaLabel: (gates: number) => string }
  answerTable: { inputsCount: (n: number) => string; answerBits: string; rowsRange: (a: number, b: number, total: number) => string; prevRows: string; nextRows: string }
  glossary: Record<
    'bounty' | 'circuit' | 'gate' | 'truthTable' | 'tapeout' | 'commit' | 'reveal' | 'verify' | 'bem' | 'okb' | 'escrow',
    { term: string; short: string; long: string }
  >
  tx: { cancelled: string; insufficientFunds: string; friendly: Record<string, string> }
  txflow: { done: string; cancel: string; tryAgain: string; confirmInWallet: string; waitingForNetwork: string; preparing: string; viewTransaction: string; keepOpen: string }
  errorBoundary: { title: string; tryAgain: string }
  designSystem: {
    title: string
    description: string
    principles: { title: string; items: { title: string; body: string }[] }
    color: { title: string; description: string }
    typography: { title: string; description: string; rows: [string, string, string][] }
    spacing: { title: string; description: string }
    buttons: { title: string; description: string; primary: string; secondary: string; ghost: string; danger: string; loading: string; disabled: string; small: string; medium: string; large: string }
    status: {
      title: string
      open: string
      checking: (pct: number) => string
      failed: string
      info: string
      sealed: string
      winner: string
      neutral: string
      calloutInfo: string
      calloutSuccess: string
      calloutWarning: string
      calloutError: string
      checkingCases: string
      reward: string
      answers: string
    }
    forms: { title: string; nameHint: string; namePlaceholder: string; rewardError: string; notes: string; fillTable: string; writeRule: string; code: string; winFirstTitle: string; winFirstDesc: string; winSmallestTitle: string; winSmallestDesc: string; bitCaption: string }
    progress: { title: string; description: string; confirmWallet: string }
    overlays: { title: string; openDialog: string; glossaryHint: string; faq1: string; faq1a: string; faq2: string; faq2a: string; emptyTitle: string; emptyBody: string; postFirst: string; dialogTitle: string }
  }
}

const en: Dict = {
  common: {
    yes: 'Yes',
    no: 'No',
    bounty: 'Bounty',
    posted: (addr, id) => <>Posted by {addr} · Bounty #{id}</>,
    close: 'Close',
    winFirst: 'First working answer wins',
    winSmallest: 'Smallest circuit wins',
    casesCount: (n) => `${n.toLocaleString()} case${n === 1 ? '' : 's'}`,
    inputsAnswer: (nIn) => `yes/no input${nIn === 1 ? '' : 's'}`,
  },
  nav: {
    bounties: 'Bounties',
    post: 'Post a bounty',
    leaderboard: 'Leaderboard',
    how: 'How it works',
    designSystem: 'Design system',
    main: 'Main',
    footer: 'Footer',
    menu: 'Menu',
    skipToContent: 'Skip to content',
    tagline: 'Verified circuits on X Layer, built with TapeOut.',
  },
  wallet: {
    getWallet: 'Get a wallet',
    connect: 'Connect wallet',
    disconnect: 'Disconnect',
    switchTo: (chain) => `Switch to ${chain}`,
    noProvider: 'No wallet found. Install OKX Wallet.',
  },
  banner: {
    notDeployedTitle: 'Not connected to a deployment',
    notDeployedBody: (
      <>
        Set <code>VITE_BOARD_ADDRESS</code> and <code>VITE_CPU_ADDRESS</code> in <code>web/.env</code>.
      </>
    ),
    wrongNetworkTitle: 'Your wallet is on a different network',
    wrongNetworkBody: (chain) => `TapeBounty runs on ${chain}. Switch networks to continue.`,
  },
  theme: { toLight: 'Switch to light theme', toDark: 'Switch to dark theme' },
  languageToggle: { toEnglish: 'Switch to English', toChinese: 'Switch to Chinese' },
  home: {
    heroTitle: (
      <>
        Commission on‑chain logic. <em>Pay only when it’s proven.</em>
      </>
    ),
    heroLead:
      'Post a rule and lock a reward. Designers compete to build it as a TapeOut circuit on X Layer, and a contract checks every possible input before anyone is paid.',
    points: [
      { title: 'Every case is checked', body: 'The contract runs each answer through TapeOut on every possible input. One wrong case and it fails. No judges.' },
      { title: 'The reward is held by code', body: 'Your reward sits in escrow from the moment you post. It goes to the winner, or back to you.' },
      { title: 'Copies don’t win', body: 'Solvers seal their answer before publishing it, so the first person to solve it is the one who gets paid.' },
    ],
    bountiesTitle: 'Bounties',
    filterOpen: 'Open',
    filterDone: 'Finished',
    filterAll: 'All',
    loadError: 'Couldn’t load bounties',
    colBounty: 'Bounty',
    colCases: 'Cases',
    colAnswers: 'Answers',
    colStatus: 'Status',
    colReward: 'Reward',
    raceLabel: 'race',
    raceSolved: 'Solved',
    raceRecord: (n) => `Record ${n}`,
    raceTarget: (n) => `target ${n}`,
    daysLeftShort: (s) => `${s} left`,
    emptyTitleOpen: 'No open bounties right now',
    emptyTitleOther: 'Nothing here yet',
    emptyBody: 'Bounties appear here as soon as someone posts one.',
  },
  howItWorks: {
    pageLabel: 'How it works',
    title: 'Logic you can trust, paid for only when it works.',
    lead: 'TapeBounty connects people who need a rule built with people who can build it. A smart contract holds the reward and tests every answer, so nobody has to trust anybody.',
    toc: [
      { href: '#posters', label: 'Posting a bounty' },
      { href: '#solvers', label: 'Solving a bounty' },
      { href: '#example', label: 'An example' },
      { href: '#fair', label: 'Why it’s fair' },
      { href: '#races', label: 'Record races' },
      { href: '#costs', label: 'Costs' },
      { href: '#glossary', label: 'Glossary' },
      { href: '#faq', label: 'FAQ' },
    ],
    posters: {
      icon: 'list',
      title: 'If you need a rule built',
      lead: 'For app builders, project teams and anyone who wants decision logic that runs on chain.',
      steps: [
        { title: 'Describe what it should do', body: 'Give it a name, list the yes/no questions it looks at (like “is a member”), and say what the answer should be for each case.' },
        { title: 'Set a reward and a deadline', body: 'The reward is locked in the contract. Choose whether the first working answer wins, or the smallest.' },
        { title: 'Wait for answers', body: 'Solvers submit circuits. Each one is tested automatically against every case.' },
        { title: 'Get your circuit, or your money back', body: 'The winner is paid and the circuit is yours to use in any app. No winner means a full refund.' },
      ],
      cta: 'Post a bounty',
    },
    solvers: {
      icon: 'code',
      title: 'If you want to earn',
      lead: 'For circuit designers, students and anyone who enjoys a logic puzzle.',
      steps: [
        {
          title: 'Write your answer',
          body: (
            <p>
              Write a rule like <code>allow = member and (paid or invited)</code>. It’s tested on your screen instantly, before you spend anything.
            </p>
          ),
        },
        { title: 'Reserve your spot', body: 'Lock in a sealed fingerprint of your answer. This proves you were first without revealing it.' },
        { title: 'Publish and reveal', body: 'Publish the circuit on TapeOut, then point the bounty at it.' },
        { title: 'Get checked and paid', body: 'The contract tests every case. Pass them all and win, and the reward is sent to your wallet.' },
      ],
      cta: 'Browse open bounties',
    },
    example: {
      label: 'An example',
      title: '“Let members in if they’ve paid or were invited.”',
      p1: (
        <>
          A community app wants an access rule that runs on chain, so anyone can verify who gets in. The rule looks at three yes/no questions: <strong>member</strong>, <strong>paid</strong> and <strong>invited</strong>.
        </>
      ),
      p2: 'Three yes/no questions give 8 possible combinations. The answer table lists every one, with the answer the circuit must give. A solver’s circuit only wins if it matches all 8.',
      p3: 'The winning circuit gets a permanent ID on X Layer. The app (or any other app) can then call it to decide access, and anyone can check that it does exactly what this table says.',
    },
    fair: {
      label: 'Why it’s fair',
      title: 'No judges, no trust required',
      cards: [
        { title: 'The reward is locked up front', body: 'It sits in the smart contract, not with a person. It can only go to the winner, or back to the poster.' },
        { title: 'Copies don’t win', body: 'Solvers seal their answer before publishing it. A copy always comes later than the original, so it can’t win.' },
        { title: 'Every case is tested', body: 'The contract runs the circuit on every row of the answer table. One wrong answer is a fail.' },
        { title: 'Refund if nobody succeeds', body: 'If no circuit passes before the deadline, the poster gets the whole reward back.' },
      ],
    },
    races: {
      label: 'Record races',
      title: 'Get paid for every improvement',
      p1: 'A race starts from a known size and sets a target. Each time someone publishes a smaller working circuit, the contract pays them straight away for the gates they saved. The smaller the circuit already is, the more each gate is worth.',
      p2: 'Splitting one improvement into small steps pays the same total, so there is nothing to gain by holding back. Whoever reaches the target also gets 10% of the reward.',
      p3: 'Records are public, so people and AI agents can build on each other’s work. Races have no deadline and can’t be withdrawn. Posters may compete too, and can only make the target easier, with a day’s notice.',
    },
    costs: {
      label: 'Costs',
      title: 'Small, and shown before you pay',
      lead: 'Network fees on X Layer are low but depend on how many cases are checked. Your wallet shows the exact fee. Every other amount is shown in the app before you confirm anything in your wallet.',
      rows: [
        ['Posting a bounty', 'Reward + small posting fee'],
        ['Platform fee', '5% of the reward, only when paid out'],
        ['If nobody wins', 'Full reward refunded'],
        ['Publishing a circuit (solver)', '0.0013 OKB'],
        ['Gates for a circuit (solver)', '≈ 0.0001 BEM per gate + 0.01 BEM'],
        ['Network fees', 'Shown in your wallet; more cases cost more'],
      ],
    },
    glossaryLabel: 'Glossary',
    glossaryTitle: 'Words you’ll see',
    faqLabel: 'FAQ',
    faqTitle: 'Questions people ask',
    faq: [
      ['Do I need to know anything about circuits to post a bounty?', 'No. You describe the rule by naming the yes/no inputs and filling in the answer for each case, or by writing a short rule like “member and (paid or invited)”. TapeBounty builds the answer table for you.'],
      ['What is a circuit actually used for?', 'A TapeOut circuit is logic that lives on the X Layer blockchain. Apps, wallets, games and smart contracts can call it to make decisions anyone can audit: who gets access, which fee tier applies, whether a trade is allowed, how a game character reacts.'],
      ['What if nobody solves my bounty?', 'After the deadline and checking window, anyone can settle the bounty and the full reward goes back to you. Only the small posting fee is kept.'],
      ['Can someone copy another solver’s answer?', 'No. Solvers first lock in a sealed fingerprint of their answer, before it is published anywhere. If someone copies a published circuit, their reservation is later than the original, so the original solver still wins. In “smallest circuit wins” bounties, all answers stay hidden until the deadline.'],
      ['How does the contract know an answer is correct?', 'It runs the circuit on every row of the answer table using TapeOut’s built-in evaluator, on chain. If even one row gives the wrong answer, the circuit fails. There is no human judge.'],
      ['Which wallet do I need?', 'Any browser wallet that supports X Layer. OKX Wallet works best. You need a little OKB for network fees, and solvers need a small amount of BEM to buy gates.'],
      ['Can I cancel a bounty?', 'A normal bounty, yes, as long as nobody has reserved an answer yet. A record race can’t be cancelled.'],
    ],
    readyTitle: 'Ready to try it?',
    readyBody: 'Post a bounty in about two minutes, or pick an open one and start solving.',
    readyBrowse: 'Browse bounties',
    readyPost: 'Post a bounty',
  },
  post: {
    pageLabel: 'Post a bounty',
    title: 'Describe the rule you need',
    lead: 'Five short steps. Nothing is sent until the review screen.',
    steps: ['Describe', 'Inputs', 'Answers', 'Reward', 'Review'],
    durations: [
      { value: 24, label: '1 day' },
      { value: 72, label: '3 days' },
      { value: 168, label: '1 week' },
      { value: 336, label: '2 weeks' },
    ],
    templates: {
      access: { name: 'Access rule', blurb: 'Who gets in?', title: 'Members-only access rule', description: 'Allow someone in if they are a member and have either paid or been invited.' },
      vote: { name: 'Majority vote', blurb: 'Does a proposal pass?', title: '5-member majority vote', description: 'A proposal passes when at least 3 of the 5 voters say yes.' },
      discount: { name: 'Discount tiers', blurb: 'Several answers at once', title: 'Checkout discount rule', description: 'Give a discount to token holders or referred customers. Give VIP status to holders placing a big order.' },
      blank: { name: 'Start from scratch', blurb: 'Your own rule', title: '', description: '' },
    },
    inputWord: 'input',
    answerWord: 'answer',
    namePlaceholder: (kind) => (kind === 'input' ? 'e.g. Is a member' : 'e.g. Allow'),
    nameAria: (kind, i) => `${kind} ${i + 1} name`,
    removeAria: (kind, i) => `Remove ${kind} ${i + 1}`,
    addInput: 'Add input',
    addAnswer: 'Add answer',
    step0: {
      chooseTemplate: 'Start from an example, or from scratch',
      templatesAria: 'Templates',
      nameLabel: 'Name',
      nameHint: 'A short title solvers will see.',
      namePlaceholder: 'e.g. Members-only access rule',
      whatLabel: 'What should it do?',
      whatHint: 'Explain it in plain words, as you would to a colleague.',
      whatPlaceholder: 'e.g. Allow someone in if they are a member and have either paid or been invited.',
    },
    step1: {
      inputsTitle: 'What does the rule look at?',
      inputsBody: 'List the yes/no questions your rule depends on, like “Is a member” or “Has paid”. Up to 12.',
      answersTitle: 'What should it answer?',
      answersBody: 'Usually one yes/no answer, like “Allow”. You can add more if the rule gives several answers at once.',
      caseCount: (nIn, cases) => (
        <>
          {nIn} yes/no input{nIn === 1 ? '' : 's'} means <strong>{cases} possible</strong>. Every one will be checked.
        </>
      ),
    },
    step2: {
      title: 'What should the answer be in each case?',
      methodLabel: 'How to define answers',
      methodTable: 'Fill in a table',
      methodRule: 'Write a rule',
      methodCode: 'Code',
      tooManyTitle: 'Too many cases to fill in by hand',
      tooManyBody: (nIn, cases) => (
        <>
          With {nIn} inputs there are {cases}. Use “Write a rule” instead.
        </>
      ),
      clickHint: 'Click an answer to switch it between Yes and No.',
      ruleHint: (outId, inId0, inId1) => (
        <>
          Write one line per answer using <strong>and</strong>, <strong>or</strong>, <strong>not</strong> and parentheses. For example{' '}
          <code>
            {outId} = {inId0} and not {inId1}
          </code>
          .
        </>
      ),
      codeHint: 'A JavaScript expression or function body. Inputs are 0 or 1. Return true/false, a number, or a list of answers.',
      inputsLabel: 'Inputs:',
      answersLabel: 'Answers:',
      ruleAria: 'Rule',
      previewLabel: 'Preview of the answer table',
    },
    step3: {
      rewardLabel: 'Reward',
      rewardHint: (race) => <>Locked in escrow {race ? 'and paid out as records fall. It can’t be withdrawn.' : 'until someone wins, or refunded if nobody does.'}</>,
      tokenAria: 'Token',
      whoWinsLabel: 'Who wins?',
      whoWinsAria: 'Who wins',
      winFirstTitle: 'The first working answer',
      winFirstDesc: 'Pays the first circuit that passes every case. Your rule is public, so simple rules can be answered by anyone.',
      winSmallestTitle: 'The smallest working answer',
      winSmallestDesc: 'Answers stay sealed until the deadline, then the circuit with the fewest gates wins. Best when size or cost matters.',
      winRaceTitle: 'Record race: everyone who improves it',
      winRaceDesc: 'Every smaller circuit is paid for the gates it saves, until your target size is reached. Best for hard optimization, and for AI agents building on each other.',
      startGatesLabel: 'Starting size (gates)',
      startGatesHint: (suggested) => (suggested ? `A simple version takes ${suggested}.` : 'Gates in the circuit you have today.'),
      targetGatesLabel: 'Target size (gates)',
      targetGatesHint: 'Reaching it ends the race.',
      sealedWaitLabel: 'Sealed wait (minutes)',
      sealedWaitHint: 'How long circuits stay sealed before publishing. Protects solvers from copies.',
      raceWarnTitle: 'You can’t cancel or withdraw a race',
      raceWarnBody: 'There is no deadline. If the target turns out to be impossible, the rest stays locked unless you make the target easier, which takes a day. Set a target you believe is reachable.',
      openForLabel: 'How long should it stay open?',
      advanced: 'Advanced settings',
      revealWindowLabel: 'Reveal window (minutes)',
      revealWindowHint: 'Time solvers get to reveal and get checked.',
      maxGatesLabel: 'Maximum gates',
      maxGatesHint: '0 means no limit.',
    },
    step4: {
      title: 'Check everything, then post',
      name: 'Name',
      description: 'Description',
      inputs: 'Inputs',
      answers: 'Answers',
      casesChecked: 'Cases checked',
      winner: 'Winner',
      winnerRace: (start, goal) => `Record race, ${start} → ${goal} gates`,
      openFor: 'Open for',
      untilTarget: 'Until the target is reached',
      rewardNow: 'Reward (locked now)',
      postingFee: 'Posting fee',
      platformFee: 'Platform fee',
      platformFeeValue: '5% of what is paid to solvers',
      ifNobodyWins: 'If nobody wins',
      ifNobodyWinsRace: 'It stays locked. You can only make the target easier.',
      ifNobodyWinsNormal: 'Your reward is refunded in full',
      connectNote: 'You’ll be asked to connect a wallet when you post.',
    },
    beforeContinue: 'Before you continue',
    back: 'Back',
    continue: 'Continue',
    postButton: (reward, symbol) => `Post bounty · ${reward} ${symbol}`,
    connectToPost: 'Connect wallet to post',
    asideTitle: 'Your bounty',
    untitled: 'Untitled bounty',
    noDescription: 'No description yet.',
    tips: [
      'Tip: the description is what solvers read first. Be specific about edge cases.',
      'Tip: name inputs as yes/no questions. Solvers use these names in their answers.',
      'Tip: the answer table is the contract. Solvers are judged only on it.',
      'Tip: bigger rewards attract solvers faster.',
    ],
    tipCancelRace: 'A race can’t be cancelled once posted.',
    tipCancelNormal: 'You can cancel and get your reward back as long as nobody has reserved an answer.',
    errors: {
      tooLarge: 'This many inputs and answers is too large to store on chain.',
      writeRule: 'Write a rule for each answer.',
      writeCode: 'Write the code that computes the answer.',
      giveName: 'Give your bounty a short name.',
      describeRule: 'Describe what the rule should do.',
      inputNeedsName: 'Every input needs a name.',
      answerNeedsName: 'Every answer needs a name.',
      dupInputName: 'Two inputs have the same name.',
      dupAnswerName: 'Two answers have the same name.',
      sharedName: 'An input and an answer share a name.',
      rewardPositive: 'Enter a reward greater than zero.',
      targetSmaller: 'Enter a target smaller than the starting size.',
      sealedWaitRange: 'The sealed wait must be 5 minutes to 1 day.',
    },
    submitFlow: {
      allowHold: (reward, symbol) => `Allow TapeBounty to hold ${reward} ${symbol}`,
      postTask: 'Post the bounty and lock the reward',
      posting: 'Posting your bounty',
      liveTitle: 'Your bounty is live',
      liveBody: 'Solvers can now see it and start submitting answers. You’ll find it on the Bounties page.',
    },
  },
  bountyPage: {
    allBounties: 'All bounties',
    notFoundTitle: 'We couldn’t find this bounty',
    seeAll: 'See all bounties',
    whatTitle: 'What the circuit must do',
    whatBody: (nIn, nOut, rows) => (
      <>
        It looks at {nIn} yes/no input{nIn === 1 ? '' : 's'} and gives {nOut} answer{nOut === 1 ? '' : 's'}. The answer table below lists all {rows}. A winning circuit must match every one.
      </>
    ),
    inputsLabel: 'Inputs',
    answersLabel: 'Answers',
    useAs: (id) => `Use as ${id}`,
    writeAs: (id) => `Write as ${id}`,
    posterRule: 'The poster’s rule',
    answerTableSummary: (rows) => `Answer table (${rows})`,
    winningCircuit: 'Winning circuit',
    leadingCircuit: 'Leading circuit',
    circuitSummary: (id, gates, rows) => `Circuit #${id} · ${gates} NAND gates · passed all ${rows}`,
    verified: 'Verified',
    answersTitle: 'Answers',
    submittedCount: (n) => `${n} submitted`,
    noAnswers: 'No answers yet. Be the first.',
    you: 'You',
    reserved: (rel) => `Reserved ${rel}`,
    reservedWithCircuit: (rel, id, gates) => `Reserved ${rel} · circuit #${id} · ${gates} gates`,
    hide: 'Hide',
    verify: 'Verify',
    rewardLabel: 'Reward',
    escrowHint: <>Held in escrow by the contract</>,
    timeline: ['Open', 'Checking', 'Paid'],
    closes: 'Closes',
    payoutUnlocks: 'Payout unlocks',
    answersCount: 'Answers',
    gateLimit: 'Gate limit',
    winnerTitle: 'Winner',
    leadingTitle: 'Currently leading',
    leaderBody: (gates) => `with ${gates} gates`,
    releasePayment: 'Release payment to winner',
    refund: 'Refund the poster',
    submitAnswer: 'Submit an answer',
    noJudges: (rows) => (
      <>
        No judges. The contract tests each answer on all {rows} using TapeOut.
      </>
    ),
    howItWorksLink: 'How it works',
    proof: {
      title: 'Check it yourself',
      body: (rows) => `Runs this circuit on all ${rows} straight from your browser, without trusting this website’s servers.`,
      checking: 'Checking…',
      done: 'Done',
      stopped: 'Stopped',
      allMatch: (rows) => `All ${rows} match the answer table.`,
      mismatch: (n) => `Case ${n} doesn’t match.`,
      runAgain: 'Run again',
      runCheck: 'Run the check',
      viewOnExplorer: 'View circuit on explorer ↗',
      fingerprint: (hash) => `Fingerprint ${hash}`,
      processor: (hash) => `processor ${hash}`,
    },
    badge: { winner: 'Winner', leading: 'Leading', sealed: 'Sealed', checking: (pct) => `Checking ${pct}%`, passed: 'Passed', failed: 'Failed' },
    settle: {
      releasing: 'Releasing the payment',
      refunding: 'Refunding the poster',
      payWinner: 'Pay the winner',
      returnReward: 'Return the reward',
      paymentSentTitle: 'Payment sent',
      refundSentTitle: 'Refund sent',
      paymentSentBody: 'The reward was sent to the winning solver.',
      refundSentBody: 'The reward was returned to the poster.',
    },
  },
  racePage: {
    loadError: 'Couldn’t load this race',
    allBounties: 'All bounties',
    solved: 'Solved',
    openUntilSolved: 'Open until solved',
    recordRace: 'Record race',
    postedBy: (addr, id) => (
      <>
        Posted by {addr} · Race #{id}
      </>
    ),
    finalCircuit: 'Final circuit',
    currentRecord: 'Current record',
    gatesSuffix: (n) => `${n} gates`,
    recordHistory: 'Record history',
    thSolver: 'Solver',
    thGates: 'Gates',
    thSaved: 'Saved',
    thPaid: 'Paid',
    thWhen: 'When',
    reachedTarget: 'reached target',
    startingSize: 'Starting size',
    whatTitle: 'What the circuit must do',
    answerTableSummary: (rows) => `Answer table (${rows})`,
    rewardFullyPaid: 'Reward, fully paid',
    rewardLeft: 'Reward left',
    progressAria: (record, target) => `Record ${record} gates, target ${target}`,
    startLabel: (n) => `${n} start`,
    recordLabel: (n) => `${n} record`,
    targetLabel: (n) => `${n} target`,
    oneMoreGate: (amount) => `Saving just one more gate pays ${amount}. Gates get more valuable as circuits shrink, and 10% is reserved for reaching the target.`,
    noDeadline: (dur) => `No deadline, and the poster can’t withdraw. Anyone, including the poster, may compete. Sealed for ${dur} before publishing.`,
    relaxTitle: (n) => `Target becomes ${n} gates`,
    relaxPending: (rel) => `Takes effect ${rel}, if the record is still above it.`,
    applyNow: 'Apply now',
    applyTargetLabel: 'Make the target easier',
    relaxTitleCard: 'Make the target easier',
    relaxBody: (min, max) => `Between ${min} and ${max} gates. Takes effect after one day.`,
    newTargetAria: 'New target',
    announce: 'Announce',
    applyTargetTask: 'Apply the easier target',
    announceTargetTask: 'Announce the easier target',
  },
  leaderboard: {
    title: 'Leaderboard',
    description: (record, solve, win) => `Read directly from the contracts. Each record earns ${record} points, reaching a target ${solve}, and winning a bounty ${win}. Points are a public record of work and have no monetary value.`,
    emptyTitle: 'No results yet',
    emptyBody: 'The first verified record takes first place.',
    findBounty: 'Find a bounty',
    th: { rank: '#', solver: 'Solver', points: 'Points', records: 'Records', gatesSaved: 'Gates saved', racesSolved: 'Races solved', bountiesWon: 'Bounties won', earned: 'Earned' },
  },
  solve: {
    errLatch: 'Bounty answers can’t use memory (LATCH) gates.',
    errRef: 'Use NAND gates only. References to other circuits aren’t allowed, because they can be used to steal answers.',
    taskReserve: 'Reserve your spot',
    taskBuyGates: (n) => `Buy ${n} gates`,
    taskPublish: 'Publish your circuit on TapeOut',
    taskReveal: 'Reveal your answer',
    taskCheckAll: (rows) => `Check all ${rows} cases`,
    taskCheckRange: (a, b) => `Check cases ${a}–${b}`,
    errNoCircuitInTx: 'Couldn’t find the new circuit in the transaction.',
    errCaseWrong: (n) => `Case ${n} gave the wrong answer, so this submission failed.`,
    submittingAnswer: 'Submitting your answer',
    submittingSealed: 'Submitting your sealed answer',
    passedTitle: 'Your answer passed',
    passedBody: (rows) => `Your circuit gave the right answer in all ${rows} cases. If it’s the earliest working answer, the reward will be yours once the safety window ends.`,
    reservedTitle: 'Your spot is reserved',
    reservedBody: (deadline) => `Your answer is sealed. Come back after the deadline (${deadline}) to reveal it.`,
    finishingTitle: 'Finishing your submission',
    errShapeMismatch: (gotIn, gotOut, wantIn, wantOut) => `That circuit has ${gotIn} inputs and ${gotOut} outputs; this bounty needs ${wantIn} and ${wantOut}.`,
    errNotOwner: 'You need to own this circuit to submit it.',
    failSentence: (conds, exp) => (
      <>
        When <strong>{conds}</strong>, the answer should be <strong>{exp}</strong>, but your circuit says otherwise.
      </>
    ),
    heading: 'Submit an answer',
    subtitleFirst: 'The first circuit that passes every case wins.',
    subtitleSmallest: 'Answers stay sealed until the deadline. The smallest passing circuit wins.',
    startOver: 'Start over',
    useInputs: 'Use these inputs:',
    writeFor: 'Write one line for:',
    answerLabel: 'Your answer',
    answerHint: (
      <>
        Use <strong>and</strong>, <strong>or</strong>, <strong>not</strong> and parentheses. It’s tested on your screen as you type, so nothing is sent yet.
      </>
    ),
    examplePrefix: 'For example:',
    emptyHint: (rows) => (
      <>
        Start typing. Your answer is tested against all {rows.toLocaleString()} cases as you go.
      </>
    ),
    errorTitle: 'This doesn’t work yet',
    caseWrongTitle: (n, rows) => `Case ${n} of ${rows} is wrong`,
    showInTable: 'Show this case in the table',
    passesAllTitle: (rows) => `Passes all ${rows} cases`,
    usesGates: (n) => (
      <>
        Your circuit uses <strong>{n} gates</strong>
      </>
    ),
    overCap: (max) => `. That’s over this bounty’s limit of ${max}`,
    costsLabel: 'What submitting costs',
    gatesWord: 'gates',
    networkFees: 'Network fees',
    shownInWallet: 'shown in your wallet',
    connectToSubmit: 'Connect wallet to submit',
    closed: 'This bounty is closed',
    submitAnswer: 'Submit answer',
    submitSealed: 'Submit sealed answer',
    confirmSteps: 'You’ll confirm a few quick steps in your wallet: reserve, buy gates, publish, reveal and check.',
    importSummary: 'Already published a circuit with another tool?',
    importBody: 'Enter its processor address and circuit number. It will be submitted as your answer.',
    processorPlaceholder: 'Processor address 0x…',
    circuitNumberPlaceholder: 'Circuit number',
    processorAria: 'Processor address',
    circuitNumberAria: 'Circuit number',
    loadCircuit: 'Load circuit',
    copyWarning: 'A circuit that’s already public can be copied. To be safe, reserve your spot before you publish.',
    steps: { reserve: 'Reserve your spot', publish: 'Publish your circuit', reveal: 'Reveal your answer', check: 'Get checked' },
    reservedAs: (n) => `Reserved as answer #${n}.`,
    publishedAs: (id) => `Published as circuit #${id}.`,
    revealsOpenIn: (dur) => `Reveals open after the deadline, in ${dur}.`,
    revealExpired: 'The reveal window has closed, so this answer expired.',
    openForAnother: (dur) => `Open for another ${dur}.`,
    casesChecked: (done, rows) => `${done} of ${rows} cases checked.`,
    passedEveryCase: 'Your answer passed every case',
    inTheLead: 'You’re in the lead',
    anotherAhead: 'Another answer is currently ahead.',
    caseFailed: (n) => `Case ${n} failed`,
    cannotWin: 'This answer can’t win. You can start over with a new one.',
    publishRevealCheck: 'Publish, reveal and get checked',
    revealOpensIn: (dur) => `Reveal opens in ${dur}`,
    continueChecking: 'Continue checking',
    loadingSubmission: 'Loading your submission…',
  },
  raceSolve: {
    errRefLatch: 'Use NAND gates only. REF and LATCH aren’t supported here.',
    taskSeal: 'Seal your circuit’s fingerprint',
    sealedTitle: 'Sealed',
    sealedBody: (dur) => `Wait ${dur} before publishing. That head start is what stops anyone copying you.`,
    reserving: 'Reserving your improvement',
    taskBuyGates: (n) => `Buy ${n} gates`,
    taskPublish: 'Publish your circuit on TapeOut',
    taskReveal: 'Reveal it',
    taskCheckAll: (rows) => `Check all ${rows} cases`,
    taskCheckRange: (a, b) => `Check cases ${a}–${b}`,
    errCaseWrong: 'A case gave the wrong answer, so this entry failed.',
    errStale: 'Someone set a smaller record first, so this entry earns nothing. Start over to beat the new record.',
    claiming: 'Claiming the record',
    newRecordTitle: 'New record',
    newRecordBody: 'Your circuit passed every case and the reward for the gates you saved has been paid.',
    heading: 'Beat the record',
    startOver: 'Start over',
    inputsLabel: 'Inputs:',
    answersLabel: 'Answers:',
    circuitLabel: 'Your circuit',
    circuitHint: (
      <>
        Rules with <strong>and</strong>, <strong>or</strong>, <strong>xor</strong>, <strong>not</strong>, a gate list, or netlist hex. Tested as you type; nothing is sent.
      </>
    ),
    writeUnder: (record, rows) => `Write a circuit under ${record} gates that passes all ${rows} cases.`,
    errorTitle: 'This doesn’t work yet',
    caseWrong: (n, rows) => `Case ${n} of ${rows} is wrong.`,
    notBeating: (gates, record) => `Correct, but ${gates} gates doesn’t beat the record of ${record}.`,
    correctWith: (gates) => `Correct with ${gates} gates`,
    saves: (n) => `Saves ${n} gates`,
    paysAt: (amt) => (
      <>
        . Pays <strong>{amt}</strong> at the current record
      </>
    ),
    sealCircuit: 'Seal this circuit',
    connectToCompete: 'Connect wallet to compete',
    publishIn: (dur) => `Publish in ${dur}`,
    readyToPublish: 'Ready to publish',
    sealedNotice: (dur) => `Your circuit is sealed. Once you publish it becomes public, so finish every step promptly: you have a ${dur} head start on anyone copying it.`,
    publishButton: 'Publish, reveal and get paid',
  },
  claimBanner: {
    waiting: (amount, symbol) => `${amount} ${symbol} is waiting for you`,
    claiming: 'Claiming your payout',
    claim: 'Claim',
  },
  specimen: {
    example: 'Example',
    winningCircuit: 'Winning circuit',
    nandGates: (n) => `${n} NAND gates`,
    answerTable: 'Answer table',
    cases: (n) => `${n} cases`,
    casesMatched: 'cases matched',
    checkedBy: 'on chain, checked by',
    exampleReward: 'example reward',
  },
  circuitDiagram: {
    tooLarge: (gates) => `This circuit is too large to draw (${gates} gates).`,
    ariaLabel: (gates) => `Circuit with ${gates} gates`,
  },
  answerTable: {
    inputsCount: (n) => `Inputs (${n})`,
    answerBits: 'Answer bits',
    rowsRange: (a, b, total) => `Rows ${a}–${b} of ${total}`,
    prevRows: 'Previous rows',
    nextRows: 'Next rows',
  },
  glossary: {
    bounty: {
      term: 'Bounty',
      short: 'A paid request: “build a circuit that does this.” The reward is locked until someone delivers a working one.',
      long: 'A paid request for a circuit. The person posting it describes what the circuit must do and locks a reward in a smart contract. Whoever delivers a circuit that passes every check gets the reward.',
    },
    circuit: {
      term: 'Circuit',
      short: 'A small piece of logic that turns yes/no inputs into yes/no answers, like a rule that runs on chain.',
      long: 'A piece of logic built from simple gates. It takes some yes/no inputs (like “is a member”, “has paid”) and produces yes/no answers (like “allow access”). On TapeOut, circuits live on the X Layer blockchain, so any app can use them and anyone can check them.',
    },
    gate: {
      term: 'Gate (NAND)',
      short: 'The single building block of every TapeOut circuit. Fewer gates means a smaller, cheaper circuit.',
      long: 'TapeOut circuits are built entirely from NAND gates, the simplest logic block there is. The number of gates is a circuit’s size. Some bounties reward the smallest working circuit.',
    },
    truthTable: {
      term: 'Answer table',
      short: 'The full list of every possible input combination and the answer the circuit must give for each one.',
      long: 'Every possible combination of inputs, with the answer the circuit must give for each. With 3 yes/no inputs there are 8 combinations; with 6 there are 64. The contract checks every single row, so there is no room for “mostly right.”',
    },
    tapeout: {
      term: 'Tape out',
      short: 'Publishing a circuit to the blockchain on TapeOut. It then gets a permanent ID anyone can use.',
      long: 'Publishing a circuit to the blockchain. The name comes from chip-making, where “tape-out” means sending a finished design to the factory. On TapeOut it costs a small fee and turns your design into a permanent, numbered circuit.',
    },
    commit: {
      term: 'Reserve your spot',
      short: 'Before publishing, you lock in a sealed fingerprint of your answer. It proves you had it first, without revealing it.',
      long: 'Before your circuit is public, you submit a sealed fingerprint (a hash) of it. This timestamps your answer without revealing it, so nobody can copy your circuit and claim it first.',
    },
    reveal: {
      term: 'Reveal',
      short: 'Pointing the contract at your published circuit. It checks it matches the fingerprint you reserved.',
      long: 'After publishing, you tell the contract which circuit is yours. It confirms the circuit matches your sealed fingerprint and that you own it.',
    },
    verify: {
      term: 'Get checked',
      short: 'The contract runs your circuit on every row of the answer table. One wrong answer and it fails.',
      long: 'The contract feeds every row of the answer table into your circuit using TapeOut’s built-in evaluator and compares the result. Bigger tables are checked in a few batches.',
    },
    bem: {
      term: 'BEM',
      short: 'TapeOut’s token. Used to buy the gates your circuit is made of.',
      long: 'The TapeOut ecosystem token. Publishing a circuit uses up one NAND gate per gate in your design, and gates are bought with BEM. For a typical bounty this costs well under one BEM.',
    },
    okb: {
      term: 'OKB',
      short: 'The native token of X Layer. Used for rewards and network fees.',
      long: 'The native token of the X Layer network. Bounty rewards can be paid in OKB, and it pays for transaction fees.',
    },
    escrow: {
      term: 'Escrow',
      short: 'The reward is held by the contract, not by a person. It can only go to the winner, or back to the poster.',
      long: 'When a bounty is posted, the reward moves into the smart contract. Nobody can withdraw it, including us. It goes to the winning solver, or back to the poster if nobody succeeds.',
    },
  },
  tx: {
    cancelled: 'You cancelled the request in your wallet.',
    insufficientFunds: 'Your wallet doesn’t have enough OKB to cover this.',
    friendly: {
      CommitClosed: 'This bounty is no longer accepting answers.',
      RevealNotOpen: 'Answers can only be revealed after this bounty’s deadline.',
      RevealClosed: 'The time to reveal this answer has passed.',
      CommitMismatch: 'This circuit doesn’t match the answer you reserved. Did it change after you reserved it?',
      NotCircuitOwner: 'You don’t own this circuit. Only the wallet that published it can reveal it.',
      ShapeMismatch: 'This circuit has the wrong number of inputs or outputs for this bounty.',
      Stateful: 'Bounties need circuits without memory (no LATCH gates).',
      TooManyGates: 'This circuit uses more gates than the bounty allows.',
      VerifyClosed: 'The checking period for this answer has ended.',
      TooEarly: 'It’s not time to release the payment yet.',
      Settled: 'This bounty is already settled.',
      BadPayment: 'The payment amount was wrong. Please try again.',
      HasCommits: 'Someone already reserved an answer, so this bounty can’t be cancelled.',
      NotRequester: 'Only the person who posted this bounty can do that.',
      CommitTooFresh: 'Too early. Your sealed circuit must wait a little longer before it can be revealed.',
      NotAnImprovement: 'Someone already set a record at least this small. Beat the new record to earn.',
      AlreadySolved: 'This race has been solved.',
      TokenNotAllowed: 'This token can’t be used for rewards.',
      NotPlainNand: 'Only plain NAND circuits are accepted.',
      NotCpu: 'That circuit isn’t on a supported TapeOut processor.',
      MoreGas: 'This needs a higher gas limit. Please try again.',
      ERC1155InvalidReceiver: 'Your wallet can’t receive TapeOut gates. Try a regular (non-smart) wallet account.',
    },
  },
  txflow: {
    done: 'Done',
    cancel: 'Cancel',
    tryAgain: 'Try again',
    confirmInWallet: 'Confirm in your wallet…',
    waitingForNetwork: 'Waiting for the network…',
    preparing: 'Preparing…',
    viewTransaction: 'View transaction ↗',
    keepOpen: 'Keep this window open until all steps are done.',
  },
  errorBoundary: { title: 'Something on this page went wrong', tryAgain: 'Try again' },
  designSystem: {
    title: 'TapeBounty design system',
    description: 'Tokens, type and components that every screen is built from. One accent color, generous spacing, plain language. Light and dark themes follow the operating system.',
    principles: {
      title: 'Principles',
      items: [
        { title: 'Plain words first', body: 'Say “Reserve your spot”, not “commit”. Technical terms appear only as small print or in tooltips.' },
        { title: 'One thing at a time', body: 'Each screen has one primary action. Long tasks are broken into numbered steps with visible progress.' },
        { title: 'Show the cost and the outcome', body: 'Before any wallet prompt, show what it costs and what will happen. After it, say what changed.' },
      ],
    },
    color: { title: 'Color', description: 'Neutrals carry the interface. The single green accent marks primary actions, success and money. Feedback colors are only used for status.' },
    typography: {
      title: 'Typography',
      description: 'System sans-serif for interface text, monospace only for code and addresses. Tight tracking on headings.',
      rows: [
        ['t-display', 'Display', 'Hero headlines, once per page'],
        ['t-h1', 'Heading 1', 'Page titles'],
        ['t-h2', 'Heading 2', 'Section titles'],
        ['t-h3', 'Heading 3', 'Card titles'],
        ['t-h4', 'Heading 4', 'Sub-sections'],
        ['t-lead', 'Lead paragraph', 'Intro text under a title'],
        ['t-body', 'Body text', 'Default reading text'],
        ['t-small', 'Small text', 'Secondary information'],
        ['t-caption', 'Caption', 'Metadata and hints'],
        ['t-label', 'Label', 'Eyebrows and group labels'],
      ],
    },
    spacing: { title: 'Spacing, radius, elevation', description: 'A 4px grid. Cards use 24px padding; sections are 64px apart.' },
    buttons: {
      title: 'Buttons',
      description: 'One primary button per view. Secondary for alternatives, ghost for low-emphasis actions.',
      primary: 'Primary',
      secondary: 'Secondary',
      ghost: 'Ghost',
      danger: 'Danger',
      loading: 'Loading',
      disabled: 'Disabled',
      small: 'Small',
      medium: 'Medium',
      large: 'Large',
    },
    status: {
      title: 'Status and feedback',
      open: 'Open',
      checking: (pct) => `Checking ${pct}%`,
      failed: 'Failed',
      info: 'Info',
      sealed: 'Sealed',
      winner: 'Winner',
      neutral: 'Neutral',
      calloutInfo: 'Helpful context about what happens next.',
      calloutSuccess: 'Your answer passed all 64 cases.',
      calloutWarning: 'Reveals open after the deadline.',
      calloutError: 'Case 5 of 8 is wrong.',
      checkingCases: 'Checking cases',
      reward: 'Reward',
      answers: 'Answers',
    },
    forms: {
      title: 'Forms',
      nameHint: 'A short title solvers will see.',
      namePlaceholder: 'e.g. Members-only access rule',
      rewardError: 'Enter a reward greater than zero.',
      notes: 'Notes',
      fillTable: 'Fill in a table',
      writeRule: 'Write a rule',
      code: 'Code',
      winFirstTitle: 'The first working answer',
      winFirstDesc: 'Pays out as soon as a circuit passes.',
      winSmallestTitle: 'The smallest working answer',
      winSmallestDesc: 'Sealed until the deadline.',
      bitCaption: 'Yes/No cell (click the first)',
    },
    progress: { title: 'Progress patterns', description: 'A horizontal stepper for wizards, vertical steps for long multi-transaction tasks.', confirmWallet: 'Confirm in your wallet.' },
    overlays: {
      title: 'Overlays, disclosure, empty and loading states',
      openDialog: 'Open dialog',
      glossaryHint: 'Glossary terms explain themselves on hover:',
      faq1: 'What happens if nobody wins?',
      faq1a: 'The reward goes back to the poster.',
      faq2: 'Can I cancel?',
      faq2a: 'Yes, before anyone reserves an answer.',
      emptyTitle: 'No open bounties right now',
      emptyBody: 'Bounties appear here as soon as someone posts one.',
      postFirst: 'Post the first one',
      dialogTitle: 'Submitting your answer',
    },
  },
}

const zh: Dict = {
  common: {
    yes: '是',
    no: '否',
    bounty: '悬赏',
    posted: (addr, id) => <>由 {addr} 发布 · 悬赏 #{id}</>,
    close: '关闭',
    winFirst: '最先做出正确答案者获胜',
    winSmallest: '电路最小者获胜',
    casesCount: (n) => `${n.toLocaleString()} 种情况`,
    inputsAnswer: (nIn) => `${nIn} 个是/否输入`,
  },
  nav: {
    bounties: '悬赏',
    post: '发布悬赏',
    leaderboard: '排行榜',
    how: '使用说明',
    designSystem: '设计系统',
    main: '主导航',
    footer: '页脚',
    menu: '菜单',
    skipToContent: '跳到正文',
    tagline: 'X Layer 上经过验证的电路，基于 TapeOut 构建。',
  },
  wallet: {
    getWallet: '获取钱包',
    connect: '连接钱包',
    disconnect: '断开连接',
    switchTo: (chain) => `切换到 ${chain}`,
    noProvider: '未找到钱包，请安装 OKX Wallet。',
  },
  banner: {
    notDeployedTitle: '尚未连接到任何部署',
    notDeployedBody: (
      <>
        请在 <code>web/.env</code> 中设置 <code>VITE_BOARD_ADDRESS</code> 和 <code>VITE_CPU_ADDRESS</code>。
      </>
    ),
    wrongNetworkTitle: '你的钱包连接了另一个网络',
    wrongNetworkBody: (chain) => `TapeBounty 运行在 ${chain} 上，请切换网络以继续。`,
  },
  theme: { toLight: '切换到浅色主题', toDark: '切换到深色主题' },
  languageToggle: { toEnglish: '切换到英文', toChinese: '切换到中文' },
  home: {
    heroTitle: (
      <>
        委托链上逻辑。<em>验证通过才付款。</em>
      </>
    ),
    heroLead: '发布一条规则并锁定赏金。设计者们在 X Layer 上用 TapeOut 电路竞相实现它，合约会在任何人拿到报酬之前检查所有可能的输入。',
    points: [
      { title: '每一种情况都会被检查', body: '合约会用 TapeOut 在每一种可能的输入上运行每一份答案。错一种就算失败，没有裁判。' },
      { title: '赏金由代码保管', body: '从你发布的那一刻起，赏金就被托管起来。它只会支付给获胜者，或退还给你。' },
      { title: '抄袭赢不了', body: '解题者会在公开答案之前先封存它，所以最先解出来的人才能拿到报酬。' },
    ],
    bountiesTitle: '悬赏列表',
    filterOpen: '进行中',
    filterDone: '已结束',
    filterAll: '全部',
    loadError: '无法加载悬赏列表',
    colBounty: '悬赏',
    colCases: '情况数',
    colAnswers: '答案数',
    colStatus: '状态',
    colReward: '赏金',
    raceLabel: '纪录赛',
    raceSolved: '已解决',
    raceRecord: (n) => `纪录 ${n}`,
    raceTarget: (n) => `目标 ${n}`,
    daysLeftShort: (s) => `剩余 ${s}`,
    emptyTitleOpen: '目前没有进行中的悬赏',
    emptyTitleOther: '这里还什么都没有',
    emptyBody: '一旦有人发布悬赏，就会显示在这里。',
  },
  howItWorks: {
    pageLabel: '使用说明',
    title: '值得信赖的逻辑，只在成功时付款。',
    lead: 'TapeBounty 把需要规则实现的人和能实现它的人连接起来。智能合约保管赏金并检验每一份答案，所以双方都无需互相信任。',
    toc: [
      { href: '#posters', label: '发布悬赏' },
      { href: '#solvers', label: '解答悬赏' },
      { href: '#example', label: '一个例子' },
      { href: '#fair', label: '为什么公平' },
      { href: '#races', label: '纪录赛' },
      { href: '#costs', label: '费用' },
      { href: '#glossary', label: '术语表' },
      { href: '#faq', label: '常见问题' },
    ],
    posters: {
      icon: 'list',
      title: '如果你需要实现一条规则',
      lead: '适合应用开发者、项目团队，以及任何想要链上决策逻辑的人。',
      steps: [
        { title: '描述它应该做什么', body: '给它起个名字，列出它要参考的是/否问题（比如"是否为会员"），并说明每种情况下应该给出什么答案。' },
        { title: '设定赏金和截止时间', body: '赏金锁定在合约中。选择是"最先做出的正确答案获胜"，还是"最小的电路获胜"。' },
        { title: '等待答案', body: '解题者提交电路，每一份都会针对所有情况自动测试。' },
        { title: '拿到电路，或者拿回你的钱', body: '获胜者会收到报酬，电路归你，可用于任何应用。没有获胜者就全额退款。' },
      ],
      cta: '发布悬赏',
    },
    solvers: {
      icon: 'code',
      title: '如果你想赚钱',
      lead: '适合电路设计者、学生，以及任何喜欢逻辑解谜的人。',
      steps: [
        {
          title: '写出你的答案',
          body: (
            <p>
              写一条像 <code>allow = member and (paid or invited)</code> 这样的规则。它会立即在你的屏幕上被测试，花钱之前不会有任何花费。
            </p>
          ),
        },
        { title: '封存你的答案', body: '锁定你答案的封存指纹。这证明你是第一个，但不会泄露内容。' },
        { title: '发布并公开', body: '把电路发布到 TapeOut 上，然后让悬赏指向它。' },
        { title: '接受验证并领取报酬', body: '合约会检查每一种情况。全部通过即可获胜，赏金会发送到你的钱包。' },
      ],
      cta: '浏览进行中的悬赏',
    },
    example: {
      label: '一个例子',
      title: '"如果已付费或受邀，就允许会员进入。"',
      p1: (
        <>
          一个社群应用想要一条跑在链上的准入规则，这样任何人都能验证谁可以进入。这条规则参考三个是/否问题：<strong>会员</strong>、<strong>已付费</strong>和<strong>受邀</strong>。
        </>
      ),
      p2: '三个是/否问题意味着 8 种可能的组合。答案表列出了每一种组合以及电路必须给出的答案。解题者的电路只有在全部 8 种都匹配时才能获胜。',
      p3: '获胜的电路会在 X Layer 上获得一个永久 ID。该应用（或任何其他应用）之后都可以调用它来决定准入，任何人都能验证它的行为与这张表完全一致。',
    },
    fair: {
      label: '为什么公平',
      title: '没有裁判，无需信任',
      cards: [
        { title: '赏金提前锁定', body: '它放在智能合约里，而不是某个人手上。它只能发给获胜者，或者退还给发布者。' },
        { title: '抄袭赢不了', body: '解题者会在公开答案之前先封存它。抄袭永远晚于原创，所以赢不了。' },
        { title: '每一种情况都会被测试', body: '合约会在答案表的每一行上运行电路，错一个答案就算失败。' },
        { title: '无人成功即可退款', body: '如果截止时间前没有电路通过，发布者会拿回全部赏金。' },
      ],
    },
    races: {
      label: '纪录赛',
      title: '每一次进步都有报酬',
      p1: '一场纪录赛从一个已知规模开始，并设定一个目标。每当有人发布一个更小且可用的电路，合约会立刻为其节省的门数付款。电路本身已经越小，每个门就越值钱。',
      p2: '把一次改进拆成多个小步骤，拿到的总报酬是一样的，所以没有必要故意保留实力。最终达到目标的人还会额外获得 10% 的赏金。',
      p3: '所有纪录都是公开的，人和 AI Agent 都可以在别人的成果上继续改进。纪录赛没有截止时间，也不能撤回。发布者也可以参与竞争，并且只能让目标变得更容易，且需要提前一天公告。',
    },
    costs: {
      label: '费用',
      title: '很少，而且会在你付款前显示出来',
      lead: 'X Layer 上的网络费用很低，但取决于要检查多少种情况。你的钱包会显示确切的费用。其他所有金额都会在你确认钱包里的任何操作之前，先在应用里显示出来。',
      rows: [
        ['发布悬赏', '赏金 + 少量发布费'],
        ['平台费', '赏金的 5%，仅在支付时收取'],
        ['无人获胜', '赏金全额退还'],
        ['发布电路（解题者）', '0.0013 OKB'],
        ['电路所用的门（解题者）', '约每个门 0.0001 BEM + 0.01 BEM'],
        ['网络费用', '在你的钱包中显示；情况越多费用越高'],
      ],
    },
    glossaryLabel: '术语表',
    glossaryTitle: '你会看到的词',
    faqLabel: '常见问题',
    faqTitle: '大家常问的问题',
    faq: [
      ['发布悬赏需要懂电路吗？', '不需要。你只需要为是/否输入命名，并为每种情况填上答案，或者写一条简短的规则，比如"member and (paid or invited)"。TapeBounty 会为你生成答案表。'],
      ['电路到底是用来做什么的？', 'TapeOut 电路是运行在 X Layer 区块链上的逻辑。应用、钱包、游戏和智能合约都可以调用它来做出任何人都能审查的决策：谁可以访问、适用哪个费率档次、是否允许某笔交易、游戏角色该如何反应。'],
      ['如果没有人解出我的悬赏怎么办？', '截止时间和检查窗口过后，任何人都可以结算这个悬赏，全部赏金会退还给你，只会保留少量发布费。'],
      ['有人能抄袭别人的答案吗？', '不能。解题者会先封存他们答案的指纹，在它被公开发布之前。如果有人抄袭了已发布的电路，他们的封存时间必然晚于原作者，所以原作者仍然获胜。在"最小电路获胜"的悬赏中，所有答案在截止时间之前都保持隐藏。'],
      ['合约怎么知道答案是正确的？', '它会用 TapeOut 内置的求值器，在链上针对答案表的每一行运行电路。只要有一行给出错误答案，电路就算失败，没有人工裁判。'],
      ['我需要哪种钱包？', '任何支持 X Layer 的浏览器钱包都可以，OKX Wallet 效果最好。你需要少量 OKB 用于网络费用，解题者还需要少量 BEM 用于购买门。'],
      ['我可以取消悬赏吗？', '普通悬赏可以，只要还没有人封存答案。纪录赛无法取消。'],
    ],
    readyTitle: '准备好试试了吗？',
    readyBody: '大约两分钟就能发布一个悬赏，或者挑一个进行中的悬赏开始解答。',
    readyBrowse: '浏览悬赏',
    readyPost: '发布悬赏',
  },
  post: {
    pageLabel: '发布悬赏',
    title: '描述你需要的规则',
    lead: '五个简短步骤。在进入复核界面之前，任何内容都不会被发送。',
    steps: ['描述', '输入', '答案', '赏金', '复核'],
    durations: [
      { value: 24, label: '1 天' },
      { value: 72, label: '3 天' },
      { value: 168, label: '1 周' },
      { value: 336, label: '2 周' },
    ],
    templates: {
      access: { name: '准入规则', blurb: '谁可以进入？', title: '仅限会员的准入规则', description: '如果某人是会员，并且已付费或受邀，就允许其进入。' },
      vote: { name: '多数票表决', blurb: '提案是否通过？', title: '5 人多数票表决', description: '当 5 名投票者中至少有 3 人投赞成票时，提案通过。' },
      discount: { name: '折扣档次', blurb: '一次给出多个答案', title: '结账折扣规则', description: '为代币持有者或被推荐的顾客提供折扣，为大额下单的持有者提供 VIP 身份。' },
      blank: { name: '从零开始', blurb: '你自己的规则', title: '', description: '' },
    },
    inputWord: '输入',
    answerWord: '答案',
    namePlaceholder: (kind) => (kind === 'input' ? '例如：是否为会员' : '例如：允许'),
    nameAria: (kind, i) => (kind === 'input' ? `第 ${i + 1} 个输入名称` : `第 ${i + 1} 个答案名称`),
    removeAria: (kind, i) => (kind === 'input' ? `删除第 ${i + 1} 个输入` : `删除第 ${i + 1} 个答案`),
    addInput: '添加输入',
    addAnswer: '添加答案',
    step0: {
      chooseTemplate: '从示例开始，或从零开始',
      templatesAria: '模板',
      nameLabel: '名称',
      nameHint: '解题者会看到的简短标题。',
      namePlaceholder: '例如：仅限会员的准入规则',
      whatLabel: '它应该做什么？',
      whatHint: '用大白话解释，就像对同事说的那样。',
      whatPlaceholder: '例如：如果某人是会员，并且已付费或受邀，就允许其进入。',
    },
    step1: {
      inputsTitle: '这条规则参考了什么？',
      inputsBody: '列出你的规则依赖的是/否问题，比如"是否为会员"或"是否已付费"。最多 12 个。',
      answersTitle: '它应该回答什么？',
      answersBody: '通常是一个是/否答案，比如"允许"。如果这条规则一次给出多个答案，你可以添加更多。',
      caseCount: (nIn, cases) => (
        <>
          {nIn} 个是/否输入意味着<strong>{cases} 种可能</strong>。每一种都会被检查。
        </>
      ),
    },
    step2: {
      title: '每种情况下答案应该是什么？',
      methodLabel: '如何定义答案',
      methodTable: '填一张表',
      methodRule: '写一条规则',
      methodCode: '代码',
      tooManyTitle: '情况太多，无法手动填写',
      tooManyBody: (nIn, cases) => (
        <>
          {nIn} 个输入会产生 {cases}。请改用"写一条规则"。
        </>
      ),
      clickHint: '点击某个答案可在"是"和"否"之间切换。',
      ruleHint: (outId, inId0, inId1) => (
        <>
          每个答案写一行，使用 <strong>and</strong>、<strong>or</strong>、<strong>not</strong> 和括号。例如{' '}
          <code>
            {outId} = {inId0} and not {inId1}
          </code>
          。
        </>
      ),
      codeHint: '一个 JavaScript 表达式或函数体。输入为 0 或 1。返回 true/false、一个数字，或一个答案列表。',
      inputsLabel: '输入：',
      answersLabel: '答案：',
      ruleAria: '规则',
      previewLabel: '答案表预览',
    },
    step3: {
      rewardLabel: '赏金',
      rewardHint: (race) => <>锁定在托管中，{race ? '随着纪录被刷新逐步支付，无法撤回。' : '直到有人获胜，或在无人获胜时退还。'}</>,
      tokenAria: '代币',
      whoWinsLabel: '谁能获胜？',
      whoWinsAria: '谁能获胜',
      winFirstTitle: '最先做出的正确答案',
      winFirstDesc: '只要有电路通过全部情况就立即付款。你的规则是公开的，所以简单的规则可能会被任何人解出。',
      winSmallestTitle: '最小的正确答案',
      winSmallestDesc: '答案在截止时间之前保持封存，之后门数最少的电路获胜。适合在意规模或成本的场景。',
      winRaceTitle: '纪录赛：每个改进者都有份',
      winRaceDesc: '每一个更小的电路都会按其节省的门数获得报酬，直到达到你的目标规模。适合高难度优化，也适合 AI Agent 们相互接力改进。',
      startGatesLabel: '起始规模（门数）',
      startGatesHint: (suggested) => (suggested ? `一个简单版本大约需要 ${suggested} 个。` : '你现在电路里的门数。'),
      targetGatesLabel: '目标规模（门数）',
      targetGatesHint: '达到此规模即结束纪录赛。',
      sealedWaitLabel: '封存等待时间（分钟）',
      sealedWaitHint: '电路在发布前保持封存的时长，用于保护解题者不被抄袭。',
      raceWarnTitle: '纪录赛无法取消或撤回',
      raceWarnBody: '它没有截止时间。如果目标后来证明无法达到，剩余的赏金会保持锁定，除非你放宽目标——这需要一天时间生效。请设定一个你相信可以达到的目标。',
      openForLabel: '应该开放多久？',
      advanced: '高级设置',
      revealWindowLabel: '公开窗口（分钟）',
      revealWindowHint: '解题者用来公开答案并接受检查的时间。',
      maxGatesLabel: '门数上限',
      maxGatesHint: '0 表示没有限制。',
    },
    step4: {
      title: '检查一切，然后发布',
      name: '名称',
      description: '描述',
      inputs: '输入',
      answers: '答案',
      casesChecked: '已检查的情况',
      winner: '获胜条件',
      winnerRace: (start, goal) => `纪录赛，${start} → ${goal} 个门`,
      openFor: '开放时长',
      untilTarget: '直到达到目标',
      rewardNow: '赏金（现在锁定）',
      postingFee: '发布费',
      platformFee: '平台费',
      platformFeeValue: '支付给解题者金额的 5%',
      ifNobodyWins: '如果没有人获胜',
      ifNobodyWinsRace: '赏金会继续锁定。你只能放宽目标。',
      ifNobodyWinsNormal: '你的赏金将全额退还',
      connectNote: '发布时会要求你连接钱包。',
    },
    beforeContinue: '继续之前',
    back: '上一步',
    continue: '继续',
    postButton: (reward, symbol) => `发布悬赏 · ${reward} ${symbol}`,
    connectToPost: '连接钱包以发布',
    asideTitle: '你的悬赏',
    untitled: '未命名悬赏',
    noDescription: '暂无描述。',
    tips: [
      '提示：描述是解题者首先阅读的内容，边界情况要写清楚。',
      '提示：把输入命名为是/否问题，解题者会在答案中使用这些名称。',
      '提示：答案表就是合约本身，解题者只会依据它来判定。',
      '提示：更高的赏金能更快吸引解题者。',
    ],
    tipCancelRace: '纪录赛一旦发布就无法取消。',
    tipCancelNormal: '只要还没有人封存答案，你就可以取消并拿回赏金。',
    errors: {
      tooLarge: '输入和答案的数量太多，无法存储在链上。',
      writeRule: '为每个答案写一条规则。',
      writeCode: '写出计算答案的代码。',
      giveName: '给你的悬赏起一个简短的名字。',
      describeRule: '描述这条规则应该做什么。',
      inputNeedsName: '每个输入都需要一个名称。',
      answerNeedsName: '每个答案都需要一个名称。',
      dupInputName: '有两个输入使用了相同的名称。',
      dupAnswerName: '有两个答案使用了相同的名称。',
      sharedName: '某个输入和答案使用了相同的名称。',
      rewardPositive: '请输入大于零的赏金。',
      targetSmaller: '请输入一个小于起始规模的目标。',
      sealedWaitRange: '封存等待时间必须在 5 分钟到 1 天之间。',
    },
    submitFlow: {
      allowHold: (reward, symbol) => `允许 TapeBounty 保管 ${reward} ${symbol}`,
      postTask: '发布悬赏并锁定赏金',
      posting: '正在发布你的悬赏',
      liveTitle: '你的悬赏已上线',
      liveBody: '解题者现在可以看到它并开始提交答案。你可以在悬赏列表页面找到它。',
    },
  },
  bountyPage: {
    allBounties: '全部悬赏',
    notFoundTitle: '找不到这个悬赏',
    seeAll: '查看全部悬赏',
    whatTitle: '电路必须做什么',
    whatBody: (nIn, nOut, rows) => (
      <>
        它参考 {nIn} 个是/否输入，给出 {nOut} 个答案。下面的答案表列出了全部 {rows}。获胜的电路必须全部匹配。
      </>
    ),
    inputsLabel: '输入',
    answersLabel: '答案',
    useAs: (id) => `用作 ${id}`,
    writeAs: (id) => `写作 ${id}`,
    posterRule: '发布者的规则',
    answerTableSummary: (rows) => `答案表（${rows}）`,
    winningCircuit: '获胜电路',
    leadingCircuit: '领先电路',
    circuitSummary: (id, gates, rows) => `电路 #${id} · ${gates} 个 NAND 门 · 通过了全部 ${rows}`,
    verified: '已验证',
    answersTitle: '答案',
    submittedCount: (n) => `已提交 ${n} 份`,
    noAnswers: '还没有人提交答案，抢个头彩吧。',
    you: '你',
    reserved: (rel) => `${rel}已封存`,
    reservedWithCircuit: (rel, id, gates) => `${rel}已封存 · 电路 #${id} · ${gates} 个门`,
    hide: '隐藏',
    verify: '验证',
    rewardLabel: '赏金',
    escrowHint: <>由合约托管</>,
    timeline: ['进行中', '验证中', '已支付'],
    closes: '截止',
    payoutUnlocks: '放款解锁时间',
    answersCount: '答案数',
    gateLimit: '门数上限',
    winnerTitle: '获胜者',
    leadingTitle: '目前领先',
    leaderBody: (gates) => `，${gates} 个门`,
    releasePayment: '向获胜者放款',
    refund: '退款给发布者',
    submitAnswer: '提交答案',
    noJudges: (rows) => (
      <>
        没有裁判。合约会用 TapeOut 在全部 {rows} 上测试每一份答案。
      </>
    ),
    howItWorksLink: '使用说明',
    proof: {
      title: '亲自验证',
      body: (rows) => `直接在你的浏览器里，针对全部 ${rows} 运行这个电路，不必信任本网站的服务器。`,
      checking: '正在检查…',
      done: '完成',
      stopped: '已停止',
      allMatch: (rows) => `全部 ${rows} 都与答案表一致。`,
      mismatch: (n) => `第 ${n} 种情况不一致。`,
      runAgain: '再运行一次',
      runCheck: '运行检查',
      viewOnExplorer: '在浏览器中查看电路 ↗',
      fingerprint: (hash) => `指纹 ${hash}`,
      processor: (hash) => `处理器 ${hash}`,
    },
    badge: { winner: '获胜者', leading: '领先', sealed: '已封存', checking: (pct) => `验证中 ${pct}%`, passed: '通过', failed: '失败' },
    settle: {
      releasing: '正在放款',
      refunding: '正在退款给发布者',
      payWinner: '向获胜者付款',
      returnReward: '退还赏金',
      paymentSentTitle: '付款已发送',
      refundSentTitle: '退款已发送',
      paymentSentBody: '赏金已发送给获胜的解题者。',
      refundSentBody: '赏金已退还给发布者。',
    },
  },
  racePage: {
    loadError: '无法加载这场纪录赛',
    allBounties: '全部悬赏',
    solved: '已解决',
    openUntilSolved: '开放至解决为止',
    recordRace: '纪录赛',
    postedBy: (addr, id) => (
      <>
        由 {addr} 发布 · 纪录赛 #{id}
      </>
    ),
    finalCircuit: '最终电路',
    currentRecord: '当前纪录',
    gatesSuffix: (n) => `${n} 个门`,
    recordHistory: '纪录历史',
    thSolver: '解题者',
    thGates: '门数',
    thSaved: '节省',
    thPaid: '报酬',
    thWhen: '时间',
    reachedTarget: '达到目标',
    startingSize: '起始规模',
    whatTitle: '电路必须做什么',
    answerTableSummary: (rows) => `答案表（${rows}）`,
    rewardFullyPaid: '赏金已全部发放',
    rewardLeft: '剩余赏金',
    progressAria: (record, target) => `纪录 ${record} 个门，目标 ${target}`,
    startLabel: (n) => `${n} 起点`,
    recordLabel: (n) => `${n} 纪录`,
    targetLabel: (n) => `${n} 目标`,
    oneMoreGate: (amount) => `再省一个门就能拿到 ${amount}。电路越小，门就越值钱，另有 10% 留给达到目标的人。`,
    noDeadline: (dur) => `没有截止时间，发布者也无法撤回赏金。任何人，包括发布者，都可以参与竞争。发布前会封存 ${dur}。`,
    relaxTitle: (n) => `目标将变为 ${n} 个门`,
    relaxPending: (rel) => `将于 ${rel}生效，前提是当时的纪录仍高于它。`,
    applyNow: '立即生效',
    applyTargetLabel: '放宽目标',
    relaxTitleCard: '放宽目标',
    relaxBody: (min, max) => `介于 ${min} 到 ${max} 个门之间。一天后生效。`,
    newTargetAria: '新目标',
    announce: '公告',
    applyTargetTask: '应用更宽松的目标',
    announceTargetTask: '公告更宽松的目标',
  },
  leaderboard: {
    title: '排行榜',
    description: (record, solve, win) => `直接读取自合约。每条纪录得 ${record} 分，达到目标得 ${solve} 分，赢得悬赏得 ${win} 分。积分只是公开的成绩记录，没有金钱价值。`,
    emptyTitle: '暂无结果',
    emptyBody: '第一条经过验证的纪录将占据第一名。',
    findBounty: '寻找悬赏',
    th: { rank: '#', solver: '解题者', points: '积分', records: '纪录数', gatesSaved: '节省门数', racesSolved: '完成纪录赛', bountiesWon: '赢得悬赏', earned: '已赚取' },
  },
  solve: {
    errLatch: '悬赏答案不能使用记忆（LATCH）门。',
    errRef: '只能使用 NAND 门。不允许引用其他电路，因为这可能被用来窃取答案。',
    taskReserve: '封存你的答案',
    taskBuyGates: (n) => `购买 ${n} 个门`,
    taskPublish: '在 TapeOut 上发布你的电路',
    taskReveal: '公开你的答案',
    taskCheckAll: (rows) => `检查全部 ${rows} 种情况`,
    taskCheckRange: (a, b) => `检查第 ${a}–${b} 种情况`,
    errNoCircuitInTx: '在交易中找不到新的电路。',
    errCaseWrong: (n) => `第 ${n} 种情况给出了错误答案，提交失败。`,
    submittingAnswer: '正在提交你的答案',
    submittingSealed: '正在提交你的封存答案',
    passedTitle: '你的答案通过了',
    passedBody: (rows) => `你的电路在全部 ${rows} 种情况下都给出了正确答案。如果它是最早成功的答案，安全窗口结束后赏金就会是你的。`,
    reservedTitle: '你的名额已封存',
    reservedBody: (deadline) => `你的答案已封存。请在截止时间（${deadline}）之后回来公开它。`,
    finishingTitle: '正在完成你的提交',
    errShapeMismatch: (gotIn, gotOut, wantIn, wantOut) => `该电路有 ${gotIn} 个输入和 ${gotOut} 个输出；这个悬赏需要 ${wantIn} 和 ${wantOut}。`,
    errNotOwner: '你需要拥有这个电路才能提交它。',
    failSentence: (conds, exp) => (
      <>
        当 <strong>{conds}</strong> 时，答案应该是 <strong>{exp}</strong>，但你的电路给出了不同的结果。
      </>
    ),
    heading: '提交答案',
    subtitleFirst: '最先通过全部情况的电路获胜。',
    subtitleSmallest: '答案在截止时间之前保持封存。最小的通过电路获胜。',
    startOver: '重新开始',
    useInputs: '使用这些输入：',
    writeFor: '为以下内容写一行：',
    answerLabel: '你的答案',
    answerHint: (
      <>
        使用 <strong>and</strong>、<strong>or</strong>、<strong>not</strong> 和括号。它会在你输入时实时在屏幕上测试，此时还不会发送任何内容。
      </>
    ),
    examplePrefix: '例如：',
    emptyHint: (rows) => (
      <>
        开始输入。你的答案会随着输入针对全部 {rows.toLocaleString()} 种情况进行测试。
      </>
    ),
    errorTitle: '目前还不正确',
    caseWrongTitle: (n, rows) => `第 ${n}/${rows} 种情况错误`,
    showInTable: '在表中显示这种情况',
    passesAllTitle: (rows) => `通过了全部 ${rows} 种情况`,
    usesGates: (n) => (
      <>
        你的电路使用了 <strong>{n} 个门</strong>
      </>
    ),
    overCap: (max) => `，超出了这个悬赏 ${max} 个门的上限`,
    costsLabel: '提交的费用',
    gatesWord: '门',
    networkFees: '网络费用',
    shownInWallet: '显示在你的钱包中',
    connectToSubmit: '连接钱包以提交',
    closed: '这个悬赏已关闭',
    submitAnswer: '提交答案',
    submitSealed: '提交封存答案',
    confirmSteps: '你需要在钱包中确认几个简短步骤：封存、购买门、发布、公开、检查。',
    importSummary: '已经用其他工具发布过电路了？',
    importBody: '输入它的处理器地址和电路编号，它将作为你的答案被提交。',
    processorPlaceholder: '处理器地址 0x…',
    circuitNumberPlaceholder: '电路编号',
    processorAria: '处理器地址',
    circuitNumberAria: '电路编号',
    loadCircuit: '加载电路',
    copyWarning: '已经公开的电路可能被抄袭。为安全起见，请在发布前先封存你的答案。',
    steps: { reserve: '封存你的答案', publish: '发布你的电路', reveal: '公开你的答案', check: '接受检查' },
    reservedAs: (n) => `已封存为答案 #${n}。`,
    publishedAs: (id) => `已发布为电路 #${id}。`,
    revealsOpenIn: (dur) => `公开窗口将在截止时间后开放，还需 ${dur}。`,
    revealExpired: '公开窗口已关闭，此答案已过期。',
    openForAnother: (dur) => `还将开放 ${dur}。`,
    casesChecked: (done, rows) => `已检查 ${done}/${rows} 种情况。`,
    passedEveryCase: '你的答案通过了每一种情况',
    inTheLead: '你目前领先',
    anotherAhead: '目前另一份答案领先。',
    caseFailed: (n) => `第 ${n} 种情况失败`,
    cannotWin: '这份答案无法获胜了，你可以用新的答案重新开始。',
    publishRevealCheck: '发布、公开并接受检查',
    revealOpensIn: (dur) => `公开窗口将在 ${dur} 后开放`,
    continueChecking: '继续检查',
    loadingSubmission: '正在加载你的提交…',
  },
  raceSolve: {
    errRefLatch: '只能使用 NAND 门，这里不支持 REF 和 LATCH。',
    taskSeal: '封存你的电路指纹',
    sealedTitle: '已封存',
    sealedBody: (dur) => `发布前需等待 ${dur}。正是这段提前量，阻止了任何人抄袭你。`,
    reserving: '正在封存你的改进',
    taskBuyGates: (n) => `购买 ${n} 个门`,
    taskPublish: '在 TapeOut 上发布你的电路',
    taskReveal: '公开它',
    taskCheckAll: (rows) => `检查全部 ${rows} 种情况`,
    taskCheckRange: (a, b) => `检查第 ${a}–${b} 种情况`,
    errCaseWrong: '某种情况给出了错误答案，这次提交失败。',
    errStale: '已经有人先设定了更小的纪录，这次提交不会得到报酬。重新开始来刷新新纪录。',
    claiming: '正在领取纪录奖励',
    newRecordTitle: '新纪录',
    newRecordBody: '你的电路通过了每一种情况，节省门数对应的报酬已经发放。',
    heading: '刷新纪录',
    startOver: '重新开始',
    inputsLabel: '输入：',
    answersLabel: '答案：',
    circuitLabel: '你的电路',
    circuitHint: (
      <>
        支持使用 <strong>and</strong>、<strong>or</strong>、<strong>xor</strong>、<strong>not</strong> 的规则、门列表，或十六进制网表。随输入即时测试，不会发送任何内容。
      </>
    ),
    writeUnder: (record, rows) => `写一个门数少于 ${record} 且通过全部 ${rows} 种情况的电路。`,
    errorTitle: '目前还不正确',
    caseWrong: (n, rows) => `第 ${n}/${rows} 种情况错误。`,
    notBeating: (gates, record) => `正确，但 ${gates} 个门没有超过当前 ${record} 的纪录。`,
    correctWith: (gates) => `正确，使用了 ${gates} 个门`,
    saves: (n) => `节省 ${n} 个门`,
    paysAt: (amt) => (
      <>
        。按当前纪录计算，报酬为 <strong>{amt}</strong>
      </>
    ),
    sealCircuit: '封存这个电路',
    connectToCompete: '连接钱包以参与竞争',
    publishIn: (dur) => `${dur} 后可发布`,
    readyToPublish: '可以发布了',
    sealedNotice: (dur) => `你的电路已封存。一旦发布就会公开，所以请尽快完成每一步：你比任何抄袭者多出 ${dur} 的提前量。`,
    publishButton: '发布、公开并领取报酬',
  },
  claimBanner: {
    waiting: (amount, symbol) => `${amount} ${symbol} 正在等你领取`,
    claiming: '正在领取你的报酬',
    claim: '领取',
  },
  specimen: {
    example: '示例',
    winningCircuit: '获胜电路',
    nandGates: (n) => `${n} 个 NAND 门`,
    answerTable: '答案表',
    cases: (n) => `${n} 种情况`,
    casesMatched: '情况匹配',
    checkedBy: '在链上，由',
    exampleReward: '示例赏金',
  },
  circuitDiagram: {
    tooLarge: (gates) => `这个电路太大，无法绘制（${gates} 个门）。`,
    ariaLabel: (gates) => `包含 ${gates} 个门的电路`,
  },
  answerTable: {
    inputsCount: (n) => `输入（${n}）`,
    answerBits: '答案位',
    rowsRange: (a, b, total) => `第 ${a}–${b} 行，共 ${total} 行`,
    prevRows: '上一页',
    nextRows: '下一页',
  },
  glossary: {
    bounty: {
      term: '悬赏',
      short: '一笔付费请求："建一个能做到这件事的电路"。赏金会锁定，直到有人交付可用的成果。',
      long: '对一个电路的付费请求。发布者描述电路必须做什么，并在智能合约中锁定一笔赏金。谁交付了通过全部检查的电路，就能获得赏金。',
    },
    circuit: {
      term: '电路',
      short: '把是/否输入变成是/否答案的小段逻辑，就像一条跑在链上的规则。',
      long: '由简单门构建的一段逻辑。它接收一些是/否输入（比如"是否为会员""是否已付费"），并产生是/否答案（比如"允许访问"）。在 TapeOut 上，电路存在于 X Layer 区块链上，所以任何应用都能使用它，任何人都能核验它。',
    },
    gate: {
      term: '门',
      short: '每个 TapeOut 电路唯一的构建单元。门越少，电路越小、越便宜。',
      long: 'TapeOut 电路完全由 NAND 门构建，这是最简单的逻辑单元。门的数量就是电路的规模。有些悬赏会奖励最小的可用电路。',
    },
    truthTable: {
      term: '答案表',
      short: '列出所有可能输入组合，以及电路对每一种组合必须给出的答案。',
      long: '所有可能的输入组合，以及电路对每一种组合必须给出的答案。3 个是/否输入会产生 8 种组合，6 个会产生 64 种。合约会检查每一行，没有"大体正确"的空间。',
    },
    tapeout: {
      term: '发布电路',
      short: '把电路发布到 TapeOut 的区块链上，之后它会获得一个任何人都能使用的永久 ID。',
      long: '把电路发布到区块链上。这个名字来自芯片制造，"tape-out" 指把完成的设计送往工厂。在 TapeOut 上，这只需要少量费用，就能把你的设计变成一个永久的、带编号的电路。',
    },
    commit: {
      term: '封存答案',
      short: '在发布之前，先锁定你答案的封存指纹。这证明你是第一个，但不会泄露内容。',
      long: '在你的电路公开之前，先提交它的封存指纹（哈希值）。这会为你的答案打上时间戳而不泄露内容，所以没有人能抄袭你的电路并抢先宣称是自己的。',
    },
    reveal: {
      term: '公开电路',
      short: '把合约指向你已发布的电路。它会检查这与你封存的指纹是否一致。',
      long: '发布之后，你告诉合约哪个电路是你的。它会确认这个电路与你封存的指纹一致，并且确实归你所有。',
    },
    verify: {
      term: '接受验证',
      short: '合约会用答案表的每一行运行你的电路。错一个答案就算失败。',
      long: '合约会用 TapeOut 内置的求值器，把答案表的每一行输入你的电路并比对结果。规模较大的表会分几批检查。',
    },
    bem: {
      term: 'BEM',
      short: 'TapeOut 的代币，用于购买构成电路的门。',
      long: 'TapeOut 生态系统的代币。发布电路时，设计中的每一个门都要消耗一个 NAND 门，这些门用 BEM 购买。一个典型悬赏的花费远低于一个 BEM。',
    },
    okb: {
      term: 'OKB',
      short: 'X Layer 的原生代币，用于赏金和网络费用。',
      long: 'X Layer 网络的原生代币。悬赏赏金可以用 OKB 支付，它也用于支付交易费用。',
    },
    escrow: {
      term: '托管',
      short: '赏金由合约保管，而不是某个人。它只能发给获胜者，或退还给发布者。',
      long: '悬赏发布后，赏金会转入智能合约。没有人能提取它，包括我们自己。它会发给获胜的解题者，或者在无人成功时退还给发布者。',
    },
  },
  tx: {
    cancelled: '你在钱包中取消了这次请求。',
    insufficientFunds: '你的钱包里没有足够的 OKB 来支付这笔费用。',
    friendly: {
      CommitClosed: '这个悬赏已不再接受答案。',
      RevealNotOpen: '只有在截止时间之后才能公开答案。',
      RevealClosed: '这份答案的公开时间已经过去。',
      CommitMismatch: '这个电路与你封存的答案不一致。它在你封存之后被改动过吗？',
      NotCircuitOwner: '你不拥有这个电路，只有发布它的钱包才能公开它。',
      ShapeMismatch: '这个电路的输入或输出数量与这个悬赏不匹配。',
      Stateful: '悬赏需要不带记忆的电路（不能有 LATCH 门）。',
      TooManyGates: '这个电路使用的门数超过了悬赏允许的上限。',
      VerifyClosed: '这份答案的检查期已经结束。',
      TooEarly: '现在还不能放款。',
      Settled: '这个悬赏已经结算。',
      BadPayment: '付款金额不正确，请重试。',
      HasCommits: '已经有人封存了答案，这个悬赏无法取消。',
      NotRequester: '只有发布这个悬赏的人才能这样做。',
      CommitTooFresh: '太早了。你封存的电路还需要再等一会儿才能公开。',
      NotAnImprovement: '已经有人创下了至少这么小的纪录。刷新这个新纪录才能获得报酬。',
      AlreadySolved: '这场纪录赛已经被解决。',
      TokenNotAllowed: '这个代币不能用于赏金。',
      NotPlainNand: '只接受纯 NAND 电路。',
      NotCpu: '这个电路不在受支持的 TapeOut 处理器上。',
      MoreGas: '这需要更高的 gas 上限，请重试。',
      ERC1155InvalidReceiver: '你的钱包无法接收 TapeOut 的门，请换用普通（非智能合约）钱包账户试试。',
    },
  },
  txflow: {
    done: '完成',
    cancel: '取消',
    tryAgain: '重试',
    confirmInWallet: '请在钱包中确认…',
    waitingForNetwork: '正在等待网络…',
    preparing: '正在准备…',
    viewTransaction: '查看交易 ↗',
    keepOpen: '请保持此窗口打开，直到所有步骤完成。',
  },
  errorBoundary: { title: '此页面出了点问题', tryAgain: '重试' },
  designSystem: {
    title: 'TapeBounty 设计系统',
    description: '构成每个界面的基础变量、字体和组件。单一的强调色、宽松的间距、朴实的用词。浅色和深色主题会跟随操作系统。',
    principles: {
      title: '设计原则',
      items: [
        { title: '用大白话优先', body: '说"封存你的答案"，而不是"commit"。技术术语只出现在小字说明或提示框里。' },
        { title: '一次只做一件事', body: '每个界面只有一个主要操作。较长的任务会拆成带可见进度的编号步骤。' },
        { title: '提前说明代价和结果', body: '在任何钱包弹窗之前，先说明它的花费和将发生的事。之后，再说明发生了什么变化。' },
      ],
    },
    color: { title: '颜色', description: '中性色承载整个界面。唯一的绿色强调色用于标记主要操作、成功状态和金额。反馈色只用于状态提示。' },
    typography: {
      title: '字体',
      description: '界面文字使用系统无衬线字体，代码和地址才使用等宽字体。标题字距收紧。',
      rows: [
        ['t-display', '展示字号', '整页仅出现一次的主标题'],
        ['t-h1', '一级标题', '页面标题'],
        ['t-h2', '二级标题', '分区标题'],
        ['t-h3', '三级标题', '卡片标题'],
        ['t-h4', '四级标题', '子分区'],
        ['t-lead', '引导段落', '标题下方的介绍文字'],
        ['t-body', '正文', '默认阅读文字'],
        ['t-small', '小字', '次要信息'],
        ['t-caption', '说明文字', '元数据和提示'],
        ['t-label', '标签', '小标题和分组标签'],
      ],
    },
    spacing: { title: '间距、圆角、层次', description: '4px 网格。卡片内边距 24px，区块间距 64px。' },
    buttons: {
      title: '按钮',
      description: '每个视图只有一个主按钮。次按钮用于备选操作，幽灵按钮用于低强调操作。',
      primary: '主按钮',
      secondary: '次按钮',
      ghost: '幽灵',
      danger: '危险',
      loading: '加载中',
      disabled: '禁用',
      small: '小',
      medium: '中',
      large: '大',
    },
    status: {
      title: '状态与反馈',
      open: '进行中',
      checking: (pct) => `验证中 ${pct}%`,
      failed: '失败',
      info: '提示',
      sealed: '已封存',
      winner: '获胜者',
      neutral: '中性',
      calloutInfo: '关于接下来会发生什么的说明。',
      calloutSuccess: '你的答案通过了全部 64 种情况。',
      calloutWarning: '公开窗口将在截止时间之后开放。',
      calloutError: '第 5/8 种情况错误。',
      checkingCases: '正在检查情况',
      reward: '赏金',
      answers: '答案',
    },
    forms: {
      title: '表单',
      nameHint: '解题者会看到的简短标题。',
      namePlaceholder: '例如：仅限会员的准入规则',
      rewardError: '请输入大于零的赏金。',
      notes: '备注',
      fillTable: '填一张表',
      writeRule: '写一条规则',
      code: '代码',
      winFirstTitle: '最先做出的正确答案',
      winFirstDesc: '一旦有电路通过就立即放款。',
      winSmallestTitle: '最小的正确答案',
      winSmallestDesc: '在截止时间之前保持封存。',
      bitCaption: '是/否单元格（点击第一个）',
    },
    progress: { title: '进度模式', description: '向导使用水平步骤条，较长的多笔交易任务使用垂直步骤。', confirmWallet: '请在钱包中确认。' },
    overlays: {
      title: '弹层、展开说明、空状态与加载状态',
      openDialog: '打开对话框',
      glossaryHint: '术语表词条悬停即可看到解释：',
      faq1: '如果没有人获胜会怎样？',
      faq1a: '赏金会退还给发布者。',
      faq2: '我可以取消吗？',
      faq2a: '可以，只要还没有人封存答案。',
      emptyTitle: '目前没有进行中的悬赏',
      emptyBody: '一旦有人发布悬赏，就会显示在这里。',
      postFirst: '发布第一个悬赏',
      dialogTitle: '正在提交你的答案',
    },
  },
}

export const DICTS: Record<Lang, Dict> = { en, zh }
