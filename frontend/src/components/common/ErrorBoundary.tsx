import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorState } from './UIStates'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('DocuMind UI error', error, info) }
  render() {
    if (this.state.failed) return <div className="mx-auto max-w-xl p-6"><ErrorState title="The workspace could not load" description="An unexpected interface error occurred. Retry to reopen this page." onRetry={() => window.location.reload()} /></div>
    return this.props.children
  }
}
