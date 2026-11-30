import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  numberToHex,
  type Address,
  type EIP1193Provider,
  type WalletClient,
} from 'viem'
import { chain } from '../config'
import { getLang } from '../i18n/lang'
import { DICTS } from '../i18n/dictionary'

export const publicClient = createPublicClient({ chain, transport: http() })

type Announced = { info: { rdns: string; name: string; icon: string }; provider: EIP1193Provider }

/** Prefer OKX Wallet (X Layer's native wallet), then any EIP-6963 wallet, then window.ethereum. */
function useProviders() {
  const [list, setList] = useState<Announced[]>([])
  useEffect(() => {
    const onAnnounce = (e: Event) => {
      const d = (e as CustomEvent<Announced>).detail
      setList((l) => (l.some((x) => x.info.rdns === d.info.rdns) ? l : [...l, d]))
    }
    window.addEventListener('eip6963:announceProvider', onAnnounce)
    window.dispatchEvent(new Event('eip6963:requestProvider'))
    return () => window.removeEventListener('eip6963:announceProvider', onAnnounce)
  }, [])
  return list
}

function pickProvider(list: Announced[]): EIP1193Provider | undefined {
  const okx = list.find((p) => p.info.rdns.includes('okex') || p.info.rdns.includes('okx'))
  if (okx) return okx.provider
  if (list[0]) return list[0].provider
  const w = window as unknown as { okxwallet?: EIP1193Provider; ethereum?: EIP1193Provider }
  return w.okxwallet ?? w.ethereum
}

type WalletState = {
  account?: Address
  chainOk: boolean
  wallet?: WalletClient
  hasProvider: boolean
  connect: () => Promise<void>
  disconnect: () => void
}

const Ctx = createContext<WalletState | null>(null)

export function WalletProvider({ children }: { children: ReactNode }) {
  const providers = useProviders()
  const provider = pickProvider(providers)
  const [account, setAccount] = useState<Address>()
  const [chainId, setChainId] = useState<number>()

  useEffect(() => {
    if (!provider) return
    const onAcc = (a: unknown) => setAccount((a as Address[])[0])
    const onChain = (c: unknown) => setChainId(Number(c))
    provider.on('accountsChanged', onAcc)
    provider.on('chainChanged', onChain)
    // Silent reconnect if the site is already authorised.
    provider.request({ method: 'eth_accounts' }).then((a) => {
      if (localStorage.getItem('tb:connected') === '1' && a[0]) setAccount(a[0])
    })
    provider.request({ method: 'eth_chainId' }).then((c) => setChainId(Number(c)))
    return () => {
      provider.removeListener('accountsChanged', onAcc)
      provider.removeListener('chainChanged', onChain)
    }
  }, [provider])

  const connect = useCallback(async () => {
    if (!provider) throw new Error(DICTS[getLang()].wallet.noProvider)
    const [a] = await provider.request({ method: 'eth_requestAccounts' })
    setAccount(a)
    localStorage.setItem('tb:connected', '1')
    try {
      await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: numberToHex(chain.id) }] })
    } catch (e) {
      if ((e as { code?: number }).code === 4902) {
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: numberToHex(chain.id),
              chainName: chain.name,
              nativeCurrency: chain.nativeCurrency,
              rpcUrls: [...chain.rpcUrls.default.http],
              blockExplorerUrls: chain.blockExplorers ? [chain.blockExplorers.default.url] : undefined,
            },
          ],
        })
      } else throw e
    }
    setChainId(chain.id)
  }, [provider])

  const disconnect = useCallback(() => {
    localStorage.removeItem('tb:connected')
    setAccount(undefined)
  }, [])

  const wallet = useMemo(
    () => (provider && account ? createWalletClient({ chain, account, transport: custom(provider) }) : undefined),
    [provider, account],
  )

  return (
    <Ctx.Provider
      value={{ account, chainOk: chainId === chain.id, wallet, hasProvider: !!provider, connect, disconnect }}
    >
      {children}
    </Ctx.Provider>
  )
}

export function useWallet() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useWallet outside WalletProvider')
  return v
}
