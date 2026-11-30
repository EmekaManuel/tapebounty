import { useCallback, useEffect, useState } from 'react'
import { bountyBoardAbi } from '../abi/BountyBoard'
import { config, ZERO } from '../config'
import { Button, Callout } from '../design'
import { send } from '../lib/tx'
import { useTxFlow } from '../lib/txflow'
import { publicClient, useWallet } from '../lib/wallet'
import { formatAmount } from './ui'
import { useT } from '../i18n/context'

/** A payout that couldn't be delivered is credited instead. Both contracts share this interface. */
export function ClaimBanner() {
  const t = useT()
  const { account, wallet } = useWallet()
  const tx = useTxFlow()
  const [due, setDue] = useState<{ at: typeof ZERO; token: typeof ZERO; v: bigint }[]>([])
  const load = useCallback(async () => {
    if (!account) return setDue([])
    const all = await Promise.all(
      [config.board, config.race].filter((a) => a !== ZERO).flatMap((at) =>
        config.tokens.map(async (t) => ({ at, token: t.address, v: await publicClient.readContract({ address: at, abi: bountyBoardAbi, functionName: 'claimable', args: [account, t.address] }) })),
      ),
    )
    setDue(all.filter((x) => x.v > 0n))
  }, [account])
  useEffect(() => {
    load().catch(() => {})
  }, [load])
  if (!due.length || !wallet) return null
  return (
    <div className="container banner">
      {due.map((d) => {
        const a = formatAmount(d.v, d.token)
        return (
          <Callout key={d.at + d.token} tone="warning" title={t.claimBanner.waiting(a.n, a.symbol)}>
            <Button size="sm" onClick={async () => {
              await tx.run(t.claimBanner.claiming, [{ label: t.claimBanner.claim, run: (s) => send(wallet, { address: d.at, abi: bountyBoardAbi, functionName: 'claim', args: [d.token] }, s) }])
              load().catch(() => {})
            }}>{t.claimBanner.claim}</Button>
          </Callout>
        )
      })}
    </div>
  )
}
