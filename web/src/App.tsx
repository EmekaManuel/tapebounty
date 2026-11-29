import { useEffect, useState } from 'react'
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { LogOut, Menu, Wallet, X } from 'lucide-react'
import { chain, config, ZERO } from './config'
import { useWallet } from './lib/wallet'
import { Button, Callout } from './design'
import { short } from './components/ui'
import { Home } from './pages/Home'
import { HowItWorks } from './pages/HowItWorks'
import { Post } from './pages/Post'
import { BountyPage } from './pages/BountyPage'
import { DesignSystem } from './pages/DesignSystem'

function Logo() {
  return (
    <Link to="/" className="logo" aria-label="TapeBounty home">
      <span className="logo__mark" aria-hidden>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M5 6h6a6 6 0 0 1 0 12H5z" />
          <path d="M17 12h3" />
        </svg>
      </span>
      TapeBounty
    </Link>
  )
}

function WalletButton() {
  const { account, connect, disconnect, hasProvider } = useWallet()
  const [busy, setBusy] = useState(false)
  if (!hasProvider)
    return (
      <Button variant="secondary" size="sm" href="https://web3.okx.com/download" icon={<Wallet size={14} />}>
        Get a wallet
      </Button>
    )
  if (!account)
    return (
      <Button
        size="sm"
        loading={busy}
        icon={<Wallet size={14} />}
        onClick={async () => {
          setBusy(true)
          await connect().catch(() => {})
          setBusy(false)
        }}
      >
        Connect wallet
      </Button>
    )
  return (
    <Button variant="secondary" size="sm" onClick={disconnect} title="Disconnect" iconRight={<LogOut size={13} />}>
      <span className="wallet-dot" aria-hidden />
      <span className="mono">{short(account)}</span>
    </Button>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => {
    setOpen(false)
  }, [loc.pathname])
  return (
    <header className="app-header">
      <div className="container app-header__inner">
        <Logo />
        <nav className={open ? 'app-nav app-nav--open' : 'app-nav'} aria-label="Main">
          <NavLink to="/" end>Bounties</NavLink>
          <NavLink to="/post">Post a bounty</NavLink>
          <NavLink to="/how">How it works</NavLink>
        </nav>
        <div className="cluster gap-2">
          <WalletButton />
          <button className="app-menu-btn" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  )
}

function NetworkBanner() {
  const { account, chainOk, connect } = useWallet()
  if (config.board === ZERO)
    return (
      <div className="container banner">
        <Callout tone="warning" title="Not connected to a deployment">
          Set <code>VITE_BOARD_ADDRESS</code> and <code>VITE_CPU_ADDRESS</code> in <code>web/.env</code>.
        </Callout>
      </div>
    )
  if (account && !chainOk)
    return (
      <div className="container banner">
        <Callout tone="warning" title={`Your wallet is on a different network`}>
          <div className="cluster between gap-3">
            <span>TapeBounty runs on {chain.name}. Switch networks to continue.</span>
            <Button size="sm" onClick={() => connect()}>Switch to {chain.name}</Button>
          </div>
        </Callout>
      </div>
    )
  return null
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <NetworkBanner />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/post" element={<Post />} />
          <Route path="/how" element={<HowItWorks />} />
          <Route path="/bounty/:id" element={<BountyPage />} />
          <Route path="/design" element={<DesignSystem />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <footer className="app-footer">
        <div className="container cluster between gap-4">
          <span>TapeBounty · verified circuits on X Layer and TapeOut</span>
          <span className="cluster gap-4">
            <Link to="/how">How it works</Link>
            <Link to="/design">Design system</Link>
            <span>{chain.name}</span>
          </span>
        </div>
      </footer>
    </HashRouter>
  )
}
