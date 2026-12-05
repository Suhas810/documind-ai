import { CheckCircle2, CircleHelp, CircleX, LoaderCircle } from 'lucide-react'
import type { ServiceState } from '../../services/healthService'

export function StatusIndicator({ label, status, demo = false }: { label: string; status: boolean | ServiceState; demo?: boolean }) {
  const state: ServiceState = typeof status === 'boolean' ? status ? 'connected' : 'unavailable' : status
  const Icon = state === 'connected'
    ? CheckCircle2
    : state === 'loading'
      ? LoaderCircle
      : state === 'not-configured'
        ? CircleHelp
        : CircleX
  const labelText = state === 'connected' ? 'Connected' : state === 'loading' ? 'Checking' : state === 'not-configured' ? 'Not configured' : 'Unavailable'
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-muted">{label}</span>
      <span className={`flex items-center gap-1.5 text-xs font-medium ${state === 'connected' ? 'text-mint' : state === 'loading' ? 'text-amber-300' : state === 'not-configured' ? 'text-muted' : 'text-red-400'}`}>
        <Icon size={13} className={state === 'loading' ? 'animate-spin' : ''} /> {labelText}{demo && <span className="text-[10px] text-muted">(demo)</span>}
      </span>
    </div>
  )
}
