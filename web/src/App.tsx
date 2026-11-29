import { HashRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { chain, config, ZERO } from './config'
import { useWallet } from './lib/wallet'
import { Explore } from './pages/Explore'
import { Post } from './pages/Post'
import { BountyPage } from './pages/BountyPage'
import { Notice, short } from './components/ui'

function WalletButton() {
  const { account, chainOk, connect, disconnect, hasProvider } = useWallet()
  if (!account)
    return (
      <button className="btn small" onClick={() => connect().catch(() => {})} disabled={!hasProvider} title={hasProvider ? '' : 'Install OKX Wallet'}>
        {hasProvider ? 'Connect wallet' : 'No wallet found'}
      </button>
    )
  return (
    <div className="wallet">
      {!chainOk && (
        <button className="btn small warn" onClick={() => connect()}>
          Switch to {chain.name}
        </button>
      )}
      <button className="btn-ghost small mono" onClick={disconnect} title="Disconnect">
        {short(account)}
      </button>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <header className="topbar">
        <Link to="/" className="logo">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
            <path d="M4 6h7a6 6 0 0 1 0 12H4z" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="19.5" cy="12" r="2" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M0 9h4M0 15h4M17 12h0.5" stroke="currentColor" strokeWidth="2" />
          </svg>
          TapeBounty
        </Link>
        <nav>
          <NavLink to="/" end>
            Bounties
          </NavLink>
          <NavLink to="/post">Post a bounty</NavLink>
        </nav>
        <WalletButton />
      </header>
      {config.board === ZERO && (
        <div className="page">
          <Notice tone="warn">
            No BountyBoard address configured. Set <code>VITE_BOARD_ADDRESS</code> and <code>VITE_CPU_ADDRESS</code> in{' '}
            <code>web/.env</code>.
          </Notice>
        </div>
      )}
      <main>
        <Routes>
          <Route path="/" element={<Explore />} />
          <Route path="/post" element={<Post />} />
          <Route path="/bounty/:id" element={<BountyPage />} />
        </Routes>
      </main>
      <footer>
        Built on <a href="https://web3.okx.com/xlayer" target="_blank" rel="noreferrer">X Layer</a> and TapeOut · verification by{' '}
        <code>eval()</code> on chain · {chain.name}
      </footer>
    </HashRouter>
  )
}
