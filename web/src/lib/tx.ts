import { BaseError, ContractFunctionRevertedError, type Hash, type TransactionReceipt, type WalletClient } from 'viem'
import { chain } from '../config'
import { publicClient } from './wallet'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type WriteParams = any

/** Simulates first (to surface revert reasons), sends, then waits for the receipt. */
export async function send(wallet: WalletClient, params: WriteParams): Promise<TransactionReceipt> {
  const account = wallet.account!
  const { request } = await publicClient.simulateContract({ ...params, account, chain })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hash = await wallet.writeContract(request as any)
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

/** Turns viem errors into one readable line. */
export function errorMessage(e: unknown): string {
  if (e instanceof BaseError) {
    const revert = e.walk((err) => err instanceof ContractFunctionRevertedError)
    if (revert instanceof ContractFunctionRevertedError) {
      const name = revert.data?.errorName
      if (name) return `${name}${revert.data?.args?.length ? `(${revert.data.args.join(', ')})` : ''}`
      if (revert.reason) return revert.reason
    }
    return e.shortMessage
  }
  return e instanceof Error ? e.message : String(e)
}
