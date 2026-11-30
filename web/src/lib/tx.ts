import { BaseError, ContractFunctionRevertedError, type Hash, type TransactionReceipt, type WalletClient } from 'viem'
import { chain } from '../config'
import { publicClient } from './wallet'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type WriteParams = any

export type TxStage = 'wallet' | 'confirming'

/** Simulates first (to surface revert reasons), asks the wallet to sign, then waits for the receipt. */
export async function send(
  wallet: WalletClient,
  params: WriteParams,
  onStage?: (s: TxStage, hash?: Hash) => void,
): Promise<TransactionReceipt> {
  const account = wallet.account!
  const { request } = await publicClient.simulateContract({ ...params, account, chain })
  onStage?.('wallet')
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hash = await wallet.writeContract(request as any)
  onStage?.('confirming', hash)
  const receipt = await waitForReceipt(hash)
  if (receipt.status !== 'success') throw new Error(`Transaction reverted: ${hash}`)
  return receipt
}

/**
 * Polls for the receipt directly. viem's waitForTransactionReceipt only re-checks on new blocks, which can
 * hang on chains that produce blocks on demand (anvil automine).
 */
export async function waitForReceipt(hash: Hash, timeoutMs = 120_000): Promise<TransactionReceipt> {
  const until = Date.now() + timeoutMs
  for (;;) {
    try {
      return await publicClient.getTransactionReceipt({ hash })
    } catch {
      if (Date.now() > until) throw new Error(`Timed out waiting for ${hash}`)
      await new Promise((r) => setTimeout(r, 1000))
    }
  }
}

/** Contract errors in plain language. */
const FRIENDLY: Record<string, string> = {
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
}

/** Turns any error into one readable sentence. */
export function errorMessage(e: unknown): string {
  if (e instanceof BaseError) {
    const rejected = e.walk((err) => {
      const x = err as { code?: number; message?: string }
      return x.code === 4001 || /user rejected|user denied/i.test(x.message ?? '')
    })
    if (rejected) return 'You cancelled the request in your wallet.'
    if (/insufficient funds/i.test(e.message)) return 'Your wallet doesn’t have enough OKB to cover this.'
    const revert = e.walk((err) => err instanceof ContractFunctionRevertedError)
    if (revert instanceof ContractFunctionRevertedError) {
      const name = revert.data?.errorName
      if (name && FRIENDLY[name]) return FRIENDLY[name]
      if (name) return `${name}${revert.data?.args?.length ? ` (${revert.data.args.join(', ')})` : ''}`
      if (revert.reason) return revert.reason
    }
    return e.shortMessage
  }
  return e instanceof Error ? e.message : String(e)
}
