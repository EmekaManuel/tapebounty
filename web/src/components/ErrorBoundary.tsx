import { Component, type ReactNode } from 'react'
import { Button, Callout } from '../design'

/** Keeps one bad page from taking down the whole app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="container section">
        <Callout tone="danger" title="Something on this page went wrong">
          <Button size="sm" onClick={() => this.setState({ failed: false })}>Try again</Button>
        </Callout>
      </div>
    )
  }
}
