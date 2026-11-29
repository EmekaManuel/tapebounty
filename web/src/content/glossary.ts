/** Plain-language definitions used by <Term> tooltips and the How it works page. */
export const GLOSSARY = {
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
    short: 'TapeOut’s token. Used to buy the gates your circuit is made of (fractions of a cent per gate).',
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
    long: 'When a bounty is posted, the reward moves into the smart contract. Nobody, not even us, can take it out. It goes to the winning solver, or back to the poster if nobody succeeds.',
  },
} as const

export type GlossaryKey = keyof typeof GLOSSARY
