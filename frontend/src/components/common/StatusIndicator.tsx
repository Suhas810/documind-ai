import { CheckCircle2, AlertCircle } from 'lucide-react'

export function StatusIndicator({ label, status, demo = false }: { label: string; status: boolean; demo?: boolean }) {
  const Icon = status ? CheckCircle2 : AlertCircle
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-muted">{label}</span>
      <span className={`flex items-center gap-1.5 text-xs font-medium ${status ? 'text-mint' : 'text-red-400'}`}>
        <Icon size={13} /> {status ? 'Connected' : 'Unavailable'}{demo && <span className="text-[10px] text-muted">(demo)</span>}
      </span>
    </div>
  )
}
