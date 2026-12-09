import { useState, type ReactNode } from 'react'
import { Monitor, Moon, Sun, SlidersHorizontal, MessageSquareText, Files, ShieldCheck, UserRound, LogOut, Trash2, Check } from '../icons'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { chatService } from '../services/chatService'
import { documentService } from '../services/documentService'
import { useToast } from '../hooks/useToast'
import { useNavigate } from 'react-router-dom'

export function Settings() {
  const { theme, setTheme } = useApp()
  const { user, logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [enterToSend, setEnterToSendState] = useState(() => localStorage.getItem('documind.enterToSend') !== 'false')
  const [showTimestamps, setShowTimestampsState] = useState(() => localStorage.getItem('documind.showTimestamps') !== 'false')
  const [confirmClearChat, setConfirmClearChatState] = useState(() => localStorage.getItem('documind.confirmClearChat') !== 'false')
  const [confirmDocumentUpload, setConfirmDocumentUpload] = useState(() => localStorage.getItem('documind.confirmDocumentUpload') !== 'false')
  const [working, setWorking] = useState<'history' | 'documents' | null>(null)

  function setPreference(key: string, value: boolean, setter: (value: boolean) => void) {
    localStorage.setItem(key, String(value))
    setter(value)
  }

  async function clearHistory() {
    if (!window.confirm('Clear all chat history? This cannot be undone.')) return
    setWorking('history')
    try {
      await chatService.clear()
      toast({ kind: 'success', title: 'Chat history cleared', description: 'Saved conversations have been removed.' })
    } catch {
      toast({ kind: 'error', title: 'Could not clear chat history', description: 'Please try again.' })
    } finally {
      setWorking(null)
    }
  }

  async function clearDocuments() {
    if (!window.confirm('Clear all uploaded documents? Their uploaded files and indexed content will be removed.')) return
    setWorking('documents')
    try {
      await documentService.clear()
      toast({ kind: 'success', title: 'Documents cleared', description: 'Uploaded documents have been removed.' })
    } catch {
      toast({ kind: 'error', title: 'Could not clear documents', description: 'Please try again.' })
    } finally {
      setWorking(null)
    }
  }

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return <div className="mx-auto max-w-[1100px] px-6 py-8 md:px-9"><header className="mb-6"><h1 className="text-2xl font-semibold">Settings</h1><p className="mt-1 text-sm text-muted">Manage your workspace, preferences, and account.</p></header>
    <div className="space-y-5">
      <SettingSection icon={SlidersHorizontal} title="Appearance" description="Choose how DocuMind looks on this device.">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">{([{ id: 'dark', label: 'Dark', icon: Moon }, { id: 'light', label: 'Light', icon: Sun }, { id: 'system', label: 'System default', icon: Monitor }] as const).map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setTheme(id)} className={`flex min-h-20 items-center gap-3 rounded-lg border p-4 text-left text-sm ${theme === id ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted'}`}><Icon size={18} /><span className="flex-1">{label}</span>{theme === id && <Check size={15} />}</button>)}</div>
      </SettingSection>
      <SettingSection icon={MessageSquareText} title="Chat preferences" description="Adjust how the chat behaves.">
        <ToggleRow label="Enter to send" description="Press Enter to send and Shift + Enter for a new line." checked={enterToSend} onChange={value => setPreference('documind.enterToSend', value, setEnterToSendState)} />
        <ToggleRow label="Show timestamps" description="Display the time beside chat messages." checked={showTimestamps} onChange={value => setPreference('documind.showTimestamps', value, setShowTimestampsState)} />
        <ToggleRow label="Confirm before clearing chat" description="Ask before removing current conversation messages." checked={confirmClearChat} onChange={value => setPreference('documind.confirmClearChat', value, setConfirmClearChatState)} />
      </SettingSection>
      <SettingSection icon={Files} title="Document preferences" description="Review the document options available in this workspace.">
        <div className="grid gap-3 sm:grid-cols-2"><InfoRow label="Maximum upload size" value="25 MB per file" /><InfoRow label="Supported formats" value="PDF, DOCX, TXT, PNG, JPG, JPEG, WEBP" /></div>
        <div className="mt-3"><ToggleRow label="Confirm document removal" description="Ask before removing a document from the workspace." checked={confirmDocumentUpload} onChange={value => setPreference('documind.confirmDocumentUpload', value, setConfirmDocumentUpload)} /></div>
      </SettingSection>
      <SettingSection icon={ShieldCheck} title="Privacy and data" description="Control saved workspace content. Document processing stays local where supported.">
        <div className="flex flex-col gap-2 sm:flex-row">
          <button className="button-secondary" disabled={working === 'history'} onClick={clearHistory}><Trash2 size={15} />{working === 'history' ? 'Clearing...' : 'Clear chat history'}</button>
          <button className="button-secondary text-red-400" disabled={working === 'documents'} onClick={clearDocuments}><Trash2 size={15} />{working === 'documents' ? 'Clearing...' : 'Clear uploaded documents'}</button>
        </div>
      </SettingSection>
      <SettingSection icon={UserRound} title="Account" description="Your local demo account details.">
        <div className="grid gap-3 sm:grid-cols-2"><InfoRow label="Name" value={user?.name || 'Not signed in'} /><InfoRow label="Email" value={user?.email || 'Not signed in'} /></div>
        <button className="button-secondary mt-4" onClick={handleLogout}><LogOut size={15} />Log out</button>
      </SettingSection>
    </div>
  </div>
}

function SettingSection({ icon: Icon, title, description, children }: { icon: typeof SlidersHorizontal; title: string; description: string; children: ReactNode }) {
  return <section className="card p-5"><div className="mb-4 flex items-start gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated text-accent"><Icon size={17} /></div><div><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-xs text-muted">{description}</p></div></div>{children}</section>
}
function InfoRow({ label, value }: { label: string; value: string }) { return <div className="rounded-lg border border-line px-3 py-3"><p className="text-[10px] text-muted">{label}</p><p className="mt-1 text-xs font-medium">{value}</p></div> }

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <div className="flex items-center justify-between gap-4 border-t border-line py-3 first:border-t-0"><div><p className="text-xs font-medium">{label}</p><p className="mt-1 text-[11px] text-muted">{description}</p></div><button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-10 shrink-0 rounded-full border transition ${checked ? 'border-accent bg-accent' : 'border-line bg-elevated'}`}><span className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow transition ${checked ? 'left-[20px]' : 'left-1'}`} /></button></div>
}
