import { useEffect, useState } from 'react'
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Languages, LogOut, Menu, Moon, Sun, X } from 'lucide-react'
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
import { LanguageProvider, useLang, useT } from './i18n/context'

function WalletButton() {
  const { account, connect, disconnect, hasProvider } = useWallet()
  const t = useT()
  const [busy, setBusy] = useState(false)
  if (!hasProvider)
    return (
      <Button variant="secondary" size="sm" href="https://web3.okx.com/download">
        {t.wallet.getWallet}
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
        {t.wallet.connect}
      </Button>
    )
  return (
    <Button variant="secondary" size="sm" onClick={disconnect} title={t.wallet.disconnect} iconRight={<LogOut size={13} />}>
      <span className="wallet-dot" aria-hidden />
      <span className="mono">{short(account)}</span>
    </Button>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const t = useT()
  useEffect(() => {
    setOpen(false)
  }, [loc.pathname])
  return (
    <header className="app-header">
      <div className="container app-header__inner">
        <Link to="/" aria-label="TapeBounty home" className="logo-link">
          <Logo />
        </Link>
        <nav className={open ? 'app-nav app-nav--open' : 'app-nav'} aria-label={t.nav.main}>
          <NavLink to="/" end>{t.nav.bounties}</NavLink>
          <NavLink to="/post">{t.nav.post}</NavLink>
          <NavLink to="/leaderboard">{t.nav.leaderboard}</NavLink>
          <NavLink to="/how">{t.nav.how}</NavLink>
        </nav>
        <div className="cluster gap-2">
          <WalletButton />
          <button className="app-menu-btn" onClick={() => setOpen(!open)} aria-label={t.nav.menu} aria-expanded={open}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  )
}

function NetworkBanner() {
  const { account, chainOk, connect } = useWallet()
  const t = useT()
  if (config.board === ZERO)
    return (
      <div className="container banner">
        <Callout tone="warning" title={t.banner.notDeployedTitle}>
          {t.banner.notDeployedBody}
        </Callout>
      </div>
    )
  if (account && !chainOk)
    return (
      <div className="container banner">
        <Callout tone="warning" title={t.banner.wrongNetworkTitle}>
          <div className="cluster between gap-3">
            <span>{t.banner.wrongNetworkBody(chain.name)}</span>
            <Button size="sm" onClick={() => connect()}>{t.wallet.switchTo(chain.name)}</Button>
          </div>
        </Callout>
      </div>
    )
  return null
}

function ThemeToggle() {
  const t = useT()
  const [dark, setDark] = useState(() => localStorage.getItem('tb:theme') === 'dark')
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('tb:theme', dark ? 'dark' : 'light')
  }, [dark])
  return (
    <button className="theme-toggle" onClick={() => setDark(!dark)} aria-label={dark ? t.theme.toLight : t.theme.toDark}>
      {dark ? <Sun size={14} /> : <Moon size={14} />}
    </button>
  )
}

function LanguageToggle() {
  const [lang, setLang] = useLang()
  const t = useT()
  const next = lang === 'en' ? 'zh' : 'en'
  return (
    <button
      className="theme-toggle"
      onClick={() => setLang(next)}
      aria-label={lang === 'en' ? t.languageToggle.toChinese : t.languageToggle.toEnglish}
      title={lang === 'en' ? t.languageToggle.toChinese : t.languageToggle.toEnglish}
    >
      <Languages size={14} />
      <span className="t-label">{next === 'zh' ? '中文' : 'EN'}</span>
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
  const t = useT()
  if (pathname === '/_og') return <OgImage />
  return (
    <>
      <ScrollToTop />
      <a href="#main" className="skip-link">{t.nav.skipToContent}</a>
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
            <span className="t-caption">{t.nav.tagline}</span>
          </div>
          <nav className="app-footer__links" aria-label={t.nav.footer}>
            <Link to="/">{t.nav.bounties}</Link>
            <Link to="/post">{t.nav.post}</Link>
            <Link to="/how">{t.nav.how}</Link>
            <Link to="/design">{t.nav.designSystem}</Link>
          </nav>
          <div className="cluster gap-3">
            <span className="t-label">{chain.name}</span>
            <LanguageToggle />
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
      <LanguageProvider>
        <Shell />
      </LanguageProvider>
    </HashRouter>
  )
}
