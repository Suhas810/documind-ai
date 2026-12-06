import { useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Upload, MessageSquarePlus, Files, MessagesSquare, CheckCircle2, HardDrive, MoreHorizontal, ArrowRight } from 'lucide-react'
import { StatusIndicator } from '../components/common/StatusIndicator'
import { useSystemHealth } from '../context/SystemHealthContext'
import { documentService } from '../services/documentService'
import { chatService } from '../services/chatService'
import type { Conversation, DocFile } from '../types'

export function Dashboard() {
  const navigate = useNavigate()
  const health = useSystemHealth()
  const [documents, setDocuments] = useState<DocFile[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])

  useEffect(() => {
    documentService.list().then(setDocuments).catch(() => setDocuments([]))
    chatService.history().then(setConversations).catch(() => setConversations([]))
  }, [])

  const stats = [
    { label: 'Total Documents', value: String(documents.length), icon: Files, change: 'Local workspace' },
    { label: 'Conversations', value: String(conversations.length), icon: MessagesSquare, change: 'Saved locally' },
    { label: 'Processed', value: String(documents.filter(document => document.status === 'Indexed').length), icon: CheckCircle2, change: 'Ready for RAG' },
    { label: 'Storage Used', value: 'Local', icon: HardDrive, change: 'Private' },
  ]
  return (
    <div className="mx-auto max-w-[1480px] px-6 py-8 md:px-9">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="mb-1 text-xs font-medium text-mint">Monday, November 30</p><h1 className="text-2xl font-semibold tracking-tight">Welcome to DocuMind</h1><p className="mt-1 text-sm text-muted">Your documents. Your knowledge. Your local AI.</p></div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/documents')} className="button-secondary"><Upload size={16} /> Upload Document</button>
          <button onClick={() => navigate('/chat')} className="button-primary"><MessageSquarePlus size={16} /> Start New Chat</button>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, change }) => <div key={label} className="card p-5"><div className="flex items-start justify-between"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-elevated text-accent"><Icon size={18} /></div><MoreHorizontal size={16} className="text-muted" /></div><p className="mt-5 text-2xl font-semibold">{value}</p><div className="mt-1 flex justify-between text-xs"><span className="text-muted">{label}</span><span className="text-mint">{change}</span></div></div>)}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_.75fr]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="text-sm font-semibold">Recent documents</h2><button onClick={() => navigate('/documents')} className="text-xs text-accent">View all</button></div>
          <div className="divide-y divide-line">
            {documents.slice(0, 4).map(doc => <div key={doc.id} className="flex items-center gap-3 px-5 py-3.5"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-elevated"><Files size={16} className="text-accent" /></div><button onClick={() => navigate('/chat')} className="min-w-0 flex-1 text-left"><p className="truncate text-sm font-medium">{doc.name}</p><p className="mt-0.5 text-[10px] text-muted">{doc.format} · {doc.size} · {doc.uploadedAt}</p></button><span className={`rounded-full px-2 py-1 text-[10px] ${doc.status === 'Indexed' ? 'bg-mint/10 text-mint' : 'bg-amber-400/10 text-amber-300'}`}>{doc.status}</span><button onClick={() => navigate('/chat')} className="rounded-md p-2 text-muted hover:bg-elevated hover:text-white" title="Open in chat"><ArrowRight size={15} /></button></div>)}
            {documents.length === 0 && <p className="px-5 py-10 text-center text-sm text-muted">No documents uploaded yet.</p>}
          </div>
        </div>

        <div className="card">
          <div className="border-b border-line px-5 py-4"><h2 className="text-sm font-semibold">Local AI status</h2></div>
          <div className="px-5 py-3">
            <StatusIndicator label="API backend" status={health.backend} />
            <StatusIndicator label="Ollama runtime" status={health.ollama} />
            <StatusIndicator label="DeepSeek-R1 1.5B" status={health.model} />
            <StatusIndicator label="Embedding engine" status={health.embeddings} />
            <StatusIndicator label="ChromaDB" status={health.chromaDb} />
          </div>
        </div>
      </section>

      <section className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="text-sm font-semibold">Recent conversations</h2><button onClick={() => navigate('/history')} className="text-xs text-accent">View history</button></div>
        <div className="divide-y divide-line">
          {conversations.slice(0, 3).map(conversation => <div key={conversation.id} className="flex items-center gap-3 px-5 py-3.5"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent"><MessagesSquare size={16} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{conversation.title}</p><p className="mt-0.5 truncate text-[10px] text-muted">{conversation.documentName} · {conversation.updatedAt}</p></div><button onClick={() => navigate('/chat')} className="button-secondary py-2">Continue</button></div>)}
          {conversations.length === 0 && <p className="px-5 py-10 text-center text-sm text-muted">No conversations yet.</p>}
        </div>
      </section>
    </div>
  )
}
