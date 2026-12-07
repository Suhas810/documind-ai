import { AlertTriangle, CheckCircle2, FileQuestion, FolderOpen, LockKeyhole, RefreshCw, SearchX, WifiOff, X } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({
  icon = FolderOpen,
  title,
  description,
  action,
  onAction,
}: {
  icon?: typeof FolderOpen
  title: string
  description: string
  action?: string
  onAction?: () => void
}) {
  const Icon = icon
  return (
    <div className="empty-state">
      <div className="empty-state-icon"><Icon size={22} /></div>
      <h2>{title}</h2>
      <p>{description}</p>
      {action && onAction && <button className="button-primary" onClick={onAction}>{action}</button>}
    </div>
  )
}

export function LoadingState({ message = 'Loading...', compact = false }: { message?: string; compact?: boolean }) {
  return (
    <div className={compact ? 'loading-state loading-state-compact' : 'loading-state'} role="status">
      <div className="loading-spinner" />
      <span>{message}</span>
    </div>
  )
}

export function SkeletonLoader({ rows = 3 }: { rows?: number }) {
  return <div className="skeleton-list" aria-label="Loading content" role="status">{Array.from({ length: rows }).map((_, index) => <div className="skeleton-row" key={index}><div className="skeleton skeleton-icon" /><div className="skeleton-lines"><div className="skeleton skeleton-line" /><div className="skeleton skeleton-line-short" /></div></div>)}</div>
}

export function ErrorState({ title = 'Something went wrong', description, onRetry }: { title?: string; description: string; onRetry?: () => void }) {
  return (
    <div className="error-state" role="alert">
      <div className="error-state-icon"><AlertTriangle size={20} /></div>
      <div className="min-w-0 flex-1"><h3>{title}</h3><p>{description}</p></div>
      {onRetry && <button className="button-secondary" onClick={onRetry}><RefreshCw size={14} /> Retry</button>}
    </div>
  )
}

export function OfflineBanner() {
  return <div className="offline-banner" role="status"><WifiOff size={16} /><span><b>You are offline.</b> Internet features may be unavailable, while local backend and Ollama features can still work.</span></div>
}

export function SlowNetworkIndicator({ message = 'Taking longer than usual...' }: { message?: string }) {
  return <div className="slow-network" role="status"><div className="loading-spinner loading-spinner-small" /><span>{message}</span></div>
}

export function NoSearchResults({ query, onClear }: { query: string; onClear: () => void }) {
  return <div className="empty-state no-search-results"><div className="empty-state-icon"><SearchX size={22} /></div><h2>No results found</h2><p>{query ? `Nothing matches "${query}".` : 'No matches found.'} Try different keywords or simplify your search.</p><button className="button-secondary" onClick={onClear}>Clear search</button></div>
}

export function PermissionDenied({ status, onRetry }: { status: 401 | 403; onRetry?: () => void }) {
  const isAuth = status === 401
  return <div className="error-state"><div className="error-state-icon"><LockKeyhole size={20} /></div><div className="min-w-0 flex-1"><h3>{isAuth ? 'Sign-in required' : 'Access denied'}</h3><p>{isAuth ? 'Your credentials are required to access this resource.' : 'You do not have permission to access or modify this resource.'}</p></div>{onRetry && <button className="button-secondary" onClick={onRetry}>Try again</button>}</div>
}

export function SessionExpiredDialog({ open, onSignIn }: { open: boolean; onSignIn: () => void }) {
  if (!open) return null
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4"><div className="session-expired-dialog" role="dialog" aria-modal="true" aria-labelledby="session-expired-title"><div className="session-expired-icon"><LockKeyhole size={20} /></div><h2 id="session-expired-title">Your session has expired</h2><p>Please sign in again to continue.</p><button className="button-primary" onClick={onSignIn}>Sign in again</button></div></div>
}

export function FormField({ label, htmlFor, error, children }: { label: string; htmlFor: string; error?: string; children: ReactNode }) {
  return <div className="form-field"><label className="auth-label" htmlFor={htmlFor}>{label}</label>{children}{error && <p className="form-field-error" role="alert"><AlertTriangle size={12} />{error}</p>}</div>
}

export function SuccessToast({ title, description, onClose }: { title: string; description?: string; onClose: () => void }) {
  return <div className="toast toast-success" role="status"><CheckCircle2 size={18} /><div><b>{title}</b>{description && <p>{description}</p>}</div><button onClick={onClose} aria-label="Dismiss notification"><X size={14} /></button></div>
}
