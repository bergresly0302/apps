import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Icon } from './Icon'
import { Button } from './primitives'
import { currentLang, translate } from '../../lib/i18n'

/**
 * Error containment.
 *
 * A render error anywhere in a React tree unmounts that whole tree — with no
 * boundary, one bad record blanks the entire app. Boundaries are placed at three
 * levels so a failure is always contained at the smallest possible scope:
 *
 *   app shell  → full-page recovery screen
 *   map stage  → the map is replaced, the toolbar/list/panel keep working
 *   popup      → the panel shows an inline notice, the map stays interactive
 */
interface State {
  error: Error | null
}

interface Props {
  children: ReactNode
  /** What failed, in the user's terms ("the map", "this company's summary"). */
  scope: string
  /** Compact rendering for small surfaces such as the popup. */
  compact?: boolean
  /** Called when the user asks to recover. */
  onReset?: () => void
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    /* Kept in the console so a bug report can include the component stack. */
    console.error(`[GeoCorp] ${this.props.scope} failed:`, error, info.componentStack)
  }

  private reset = () => {
    this.setState({ error: null })
    this.props.onReset?.()
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    const message = error.message || 'Unknown error'

    if (this.props.compact) {
      return (
        <div className="crash crash--compact" role="alert">
          <Icon name="warning" size={15} />
          <div>
            <div className="t-xs fw-600">{this.props.scope}</div>
            <code className="crash__message">{message}</code>
            <button className="crash__retry" onClick={this.reset}>{translate(currentLang(), 'boundary.retry', undefined, 'Try again')}</button>
          </div>
        </div>
      )
    }

    return (
      <div className="crash" role="alert">
        <span className="crash__icon"><Icon name="warning" size={20} /></span>
        <div style={{ minWidth: 0 }}>
          <div className="t-sm fw-600">{this.props.scope}</div>
          <p className="t-xs t-muted" style={{ marginTop: 3 }}>
            The rest of the app is still usable. Nothing was lost — your records are stored locally.
          </p>
          <code className="crash__message">{message}</code>
          <div className="row" style={{ gap: 'var(--sp-2)', marginTop: 'var(--sp-3)' }}>
            <Button size="sm" variant="primary" icon="refresh" onClick={this.reset}>{translate(currentLang(), 'boundary.retry', undefined, 'Try again')}</Button>
            <Button size="sm" variant="ghost" icon="dashboard" onClick={() => { window.location.href = '/' }}>
              Back to dashboard
            </Button>
          </div>
        </div>
      </div>
    )
  }
}
