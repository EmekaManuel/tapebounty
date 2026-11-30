import { Component, type ReactNode } from 'react'
import { Button, Callout } from '../design'
import { getLang } from '../i18n/lang'
import { DICTS } from '../i18n/dictionary'

/** Keeps one bad page from taking down the whole app. A class component can't call useT(), so it reads the dictionary directly. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    const t = DICTS[getLang()].errorBoundary
    return (
      <div className="container section">
        <Callout tone="danger" title={t.title}>
          <Button size="sm" onClick={() => this.setState({ failed: false })}>{t.tryAgain}</Button>
        </Callout>
      </div>
    )
  }
}
