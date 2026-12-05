import { useState, type ReactNode } from 'react'
import { Menu } from 'lucide-react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'

export function AppShell({ children }: { children?: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <div className="flex h-dvh overflow-hidden bg-canvas text-[#F4F5F7]">
      <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
      <main className="relative min-w-0 flex-1 overflow-y-auto">
        <button onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="fixed left-4 top-4 z-30 rounded-lg border border-line bg-card p-2 lg:hidden"><Menu size={18} /></button>
        {children ?? <Outlet />}
      </main>
    </div>
  )
}
