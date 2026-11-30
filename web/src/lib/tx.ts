import { BaseError, ContractFunctionRevertedError, type Hash, type TransactionReceipt, type WalletClient } from 'viem'
import { chain } from '../config'
import { publicClient } from './wallet'
import { getLang } from '../i18n/lang'
import { DICTS } from '../i18n/dictionary'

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

/** Turns any error into one readable sentence, in the currently active language. */
export function errorMessage(e: unknown): string {
  const t = DICTS[getLang()].tx
  if (e instanceof BaseError) {
    const rejected = e.walk((err) => {
      const x = err as { code?: number; message?: string }
      return x.code === 4001 || /user rejected|user denied/i.test(x.message ?? '')
    })
    if (rejected) return t.cancelled
    if (/insufficient funds/i.test(e.message)) return t.insufficientFunds
    const revert = e.walk((err) => err instanceof ContractFunctionRevertedError)
    if (revert instanceof ContractFunctionRevertedError) {
      const name = revert.data?.errorName
      if (name && t.friendly[name]) return t.friendly[name]
      if (name) return `${name}${revert.data?.args?.length ? ` (${revert.data.args.join(', ')})` : ''}`
      if (revert.reason) return revert.reason
    }
    return e.shortMessage
  }
  return e instanceof Error ? e.message : String(e)
}
