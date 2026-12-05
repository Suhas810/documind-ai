import { useState } from 'react'
import { LogOut, UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function UserProfile({ compact = false }: { compact?: boolean }) {
  const { user, logout } = useAuth()
  const [error, setError] = useState('')

  function handleLogout() {
    try {
      logout()
    } catch {
      setError('Could not clear the local session. Check browser storage settings.')
    }
  }

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2 rounded-lg px-2 py-2">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-elevated text-accent">
          <UserRound size={16} />
        </div>
        {!compact && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">{user?.name || 'Your account'}</p>
            <p className="truncate text-[10px] text-muted">{user?.email}</p>
          </div>
        )}
        <button onClick={handleLogout} className="icon-button" title="Log out" aria-label="Log out">
          <LogOut size={15} />
        </button>
      </div>
      {error && <p role="alert" className="px-2 text-[10px] text-red-400">{error}</p>}
    </div>
  )
}
