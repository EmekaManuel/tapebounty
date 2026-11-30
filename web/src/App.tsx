import { useEffect, useState } from 'react'
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { LogOut, Menu, Moon, Sun, X } from 'lucide-react'
import { chain, config, ZERO } from './config'
import { useWallet } from './lib/wallet'
import { Button, Callout } from './design'
import { Logo } from './brand/Logo'
import { OgImage } from './pages/OgImage'
import { short } from './components/ui'
import { Home } from './pages/Home'
import { HowItWorks } from './pages/HowItWorks'
import { Post } from './pages/Post'
import { BountyPage } from './pages/BountyPage'
import { ErrorBoundary } from './components/ErrorBoundary'
import { RacePage } from './pages/RacePage'
import { Leaderboard } from './pages/Leaderboard'
import { ClaimBanner } from './components/ClaimBanner'
import { DesignSystem } from './pages/DesignSystem'

function WalletButton() {
  const { account, connect, disconnect, hasProvider } = useWallet()
  const [busy, setBusy] = useState(false)
  if (!hasProvider)
    return (
      <Button variant="secondary" size="sm" href="https://web3.okx.com/download">
        Get a wallet
      </Button>
    )
  if (!account)
    return (
      <Button
        size="sm"
        loading={busy}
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
        <Link to="/" aria-label="TapeBounty home" className="logo-link">
          <Logo />
        </Link>
        <nav className={open ? 'app-nav app-nav--open' : 'app-nav'} aria-label="Main">
          <NavLink to="/" end>Bounties</NavLink>
          <NavLink to="/post">Post a bounty</NavLink>
          <NavLink to="/leaderboard">Leaderboard</NavLink>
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

function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem('tb:theme') === 'dark')
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('tb:theme', dark ? 'dark' : 'light')
  }, [dark])
  return (
    <button className="theme-toggle" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
      {dark ? <Sun size={14} /> : <Moon size={14} />}
    </button>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Shell() {
  const { pathname } = useLocation()
  if (pathname === '/_og') return <OgImage />
  return (
    <>
      <ScrollToTop />
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <NetworkBanner />
      <ClaimBanner />
      <main id="main">
        <ErrorBoundary key={pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/post" element={<Post />} />
          <Route path="/how" element={<HowItWorks />} />
          <Route path="/bounty/:id" element={<BountyPage />} />
          <Route path="/race/:id" element={<RacePage />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/design" element={<DesignSystem />} />
          <Route path="*" element={<Home />} />
        </Routes>
        </ErrorBoundary>
      </main>
      <footer className="app-footer">
        <div className="container app-footer__inner">
          <div className="stack gap-3">
            <Logo size={18} />
            <span className="t-caption">Verified circuits on X Layer, built with TapeOut.</span>
          </div>
          <nav className="app-footer__links" aria-label="Footer">
            <Link to="/">Bounties</Link>
            <Link to="/post">Post a bounty</Link>
            <Link to="/how">How it works</Link>
            <Link to="/design">Design system</Link>
          </nav>
          <div className="cluster gap-3">
            <span className="t-label">{chain.name}</span>
            <ThemeToggle />
          </div>
        </div>
      </footer>
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
