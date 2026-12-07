import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MessageSquare, Trash2, ArrowRight } from 'lucide-react'
import type { Conversation } from '../types'
import { chatService } from '../services/chatService'
import { getApiErrorMessage } from '../services/api'
import { EmptyState, ErrorState, NoSearchResults, SkeletonLoader } from '../components/common/UIStates'
import { useToast } from '../hooks/useToast'

export function History() {
  const [items, setItems] = useState<Conversation[]>([])
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const { toast } = useToast()
  async function loadHistory() {
    setLoading(true); setLoadError('')
    try { setItems(await chatService.history()) } catch (error) { setLoadError(getApiErrorMessage(error, 'Chat history could not be loaded.')) }
    finally { setLoading(false) }
  }
  useEffect(() => { void loadHistory() }, [])
  async function remove(id: string) {
    try { await chatService.remove(id); setItems(current => current.filter(item => item.id !== id)); toast({ kind: 'success', title: 'Conversation deleted' }) }
    catch (error) { toast({ kind: 'error', title: 'Could not delete conversation', description: getApiErrorMessage(error) }) }
  }
  const filtered = items.filter(item => `${item.title} ${item.documentName}`.toLowerCase().includes(query.toLowerCase()))
  const groups = ['Today', 'Yesterday', 'Previous 7 Days', 'Older'] as const
  return <div className="mx-auto max-w-[1100px] px-6 py-8 md:px-9"><header className="mb-6"><h1 className="text-2xl font-semibold">Chat History</h1><p className="mt-1 text-sm text-muted">Resume and manage your conversations.</p></header><label className="relative block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search conversations" className="input pl-9" /></label>
    {loading ? <div className="card mt-6 p-4"><SkeletonLoader rows={5} /></div> : loadError ? <div className="mt-6"><ErrorState description={loadError} onRetry={() => void loadHistory()} /></div> : items.length === 0 ? <div className="card mt-6"><EmptyState icon={MessageSquare} title="No conversations yet" description="Start a chat to build your conversation history." action="Start a chat" onAction={() => navigate('/chat')} /></div> : query && filtered.length === 0 ? <div className="card mt-6"><NoSearchResults query={query} onClear={() => setQuery('')} /></div> :
    <div className="mt-6 space-y-7">{groups.map(group => { const groupItems = filtered.filter(item => item.group === group); if (!groupItems.length) return null; return <section key={group}><h2 className="mb-2 text-xs font-semibold text-muted">{group}</h2><div className="card divide-y divide-line">{groupItems.map(item => <div key={item.id} className="flex items-center gap-3 px-4 py-3.5"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent"><MessageSquare size={16} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.title}</p><p className="mt-0.5 truncate text-[10px] text-muted">{item.documentName} · {item.updatedAt}</p></div><button onClick={() => navigate('/chat')} className="icon-button border border-line" title="Continue"><ArrowRight size={14} /></button><button onClick={() => remove(item.id)} className="icon-button text-red-400" title="Delete"><Trash2 size={14} /></button></div>)}</div></section> })}</div>}
  </div>
}
