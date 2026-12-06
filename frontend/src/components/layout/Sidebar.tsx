import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, MessageSquarePlus, Files, History, Settings, PanelLeftClose, PanelLeftOpen, FileText, X, Search } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { documentService } from '../../services/documentService'
import type { DocFile } from '../../types'
import { UserProfile } from '../UserProfile'
import { useSystemHealth } from '../../context/SystemHealthContext'
import { StatusIndicator } from '../common/StatusIndicator'

const nav = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/chat', label: 'AI Chat', icon: MessageSquarePlus },
  { to: '/documents', label: 'Documents', icon: Files },
  { to: '/history', label: 'Chat History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function Sidebar({ mobileOpen, onMobileClose }: { mobileOpen: boolean; onMobileClose: () => void }) {
  const { collapsed, setCollapsed } = useApp()
  const { ollama, model } = useSystemHealth()
  const [documents, setDocuments] = useState<DocFile[]>([])
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    documentService.list().then(setDocuments).catch(() => setDocuments([]))
  }, [])

  return (
    <>
      {mobileOpen && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={onMobileClose} />}
      <aside className={`saas-sidebar fixed lg:relative z-50 flex h-dvh shrink-0 flex-col border-r border-line bg-sidebar transition-all duration-300 ${collapsed ? 'sidebar-collapsed lg:w-[78px]' : 'lg:w-[260px]'} ${mobileOpen ? 'w-[260px] translate-x-0' : 'w-[260px] -translate-x-full lg:translate-x-0'}`}>
        <div className="sidebar-brand flex h-[68px] items-center px-5">
          <img src="/logo.svg" alt="" className="h-8 w-8" />
          {!collapsed && <div className="ml-3 min-w-0"><div className="flex items-center gap-2"><b className="text-sm">DocuMind</b><span className="rounded border border-mint/30 px-1.5 py-0.5 text-[8px] font-bold text-mint">LOCAL AI</span></div></div>}
          <button aria-label="Close navigation" className="ml-auto text-muted lg:hidden" onClick={onMobileClose}><X size={18} /></button>
        </div>

        <nav className="sidebar-nav space-y-1 px-3" aria-label="Main navigation">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={onMobileClose} className={({ isActive }) => `nav-item ${isActive ? 'nav-active' : ''}`} title={collapsed ? label : undefined}>
              <Icon size={18} /><span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
            </NavLink>
          ))}
        </nav>

        {!collapsed && <div className="px-3 pt-5">
          <label className="flex h-9 items-center gap-2 rounded-lg border border-line bg-card px-3 text-muted">
            <Search size={14} />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search recent documents" className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-[#697184]" />
          </label>
        </div>}

        {!collapsed && <div className="sidebar-recent mt-7 px-5">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted">Recent documents</p>
          <div className="space-y-1">
            {documents.filter(doc => doc.name.toLowerCase().includes(search.toLowerCase())).slice(0, 3).map(doc => (
              <button key={doc.id} onClick={() => navigate('/documents')} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs text-muted hover:bg-elevated hover:text-white">
                <FileText size={15} className={doc.format === 'PDF' ? 'text-red-400' : 'text-accent'} />
                <span className="truncate">{doc.name}</span>
              </button>
            ))}
          </div>
        </div>}

        <div className="sidebar-bottom mt-auto border-t border-line p-3">
          {!collapsed && <div className="sidebar-upgrade">
            <div className="flex items-center justify-between"><span>YOUR WORKSPACE</span><b>LOCAL</b></div>
            <p>Private AI, right here.</p>
            <button type="button" disabled title="Pro plans are coming soon">Explore Pro <span>Coming soon</span></button>
          </div>}
          {!collapsed && <div className="sidebar-service-status">
            <p className="sidebar-section-label">LOCAL AI STATUS</p>
            <StatusIndicator label="Ollama runtime" status={ollama} />
            <StatusIndicator label="DeepSeek-R1" status={model} />
          </div>}
          <UserProfile compact={collapsed} />
        </div>
        <button onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="sidebar-collapse absolute -right-3 top-[84px] hidden h-6 w-6 items-center justify-center rounded-md border border-line bg-card text-muted lg:flex">
          {collapsed ? <PanelLeftOpen size={13} /> : <PanelLeftClose size={13} />}
        </button>
      </aside>
    </>
  )
}
