import { useEffect, useState, type ReactNode } from 'react'
import { List as Menu } from '../../icons'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useApp } from '../../context/AppContext'
import { SessionExpiredDialog } from '../common/UIStates'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export function AppShell({ children }: { children?: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { resolvedTheme } = useApp()
  const [sessionExpired, setSessionExpired] = useState(false)
  const { logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const handleExpired = () => {
      logout()
      setSessionExpired(true)
    }
    window.addEventListener('documind:session-expired', handleExpired)
    return () => window.removeEventListener('documind:session-expired', handleExpired)
  }, [logout])

  return (
    <div className="app-shell flex h-dvh overflow-hidden bg-canvas text-[#F4F5F7]" data-theme={resolvedTheme}>
      <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
      <main className="app-main relative min-w-0 flex-1 overflow-y-auto">
        <button onClick={() => setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen} className="mobile-nav-trigger fixed left-4 top-4 z-30 rounded-lg border border-line bg-card p-2 lg:hidden"><Menu size={18} /></button>
        {children ?? <Outlet />}
      </main>
      <SessionExpiredDialog open={sessionExpired} onSignIn={() => { setSessionExpired(false); navigate('/login', { replace: true }) }} />
    </div>
  )
}
