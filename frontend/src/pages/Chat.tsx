import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { motion } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bot, FileText, PanelRightClose, PanelRightOpen, Copy, RefreshCw, ThumbsUp, ThumbsDown, ChevronDown, Trash2 } from '../icons'
import type { ChatMessage, DocFile } from '../types'
import { chatService } from '../services/chatService'
import { documentService } from '../services/documentService'
import { ChatComposer, type AttachmentItem } from '../components/chat/ChatComposer'
import { EmptyState, ErrorState, SlowNetworkIndicator } from '../components/common/UIStates'
import { getApiErrorMessage } from '../services/api'
import { useToast } from '../hooks/useToast'

const prompts = ['Summarize my document.', 'Find key insights.', 'Explain complex concepts.', 'Compare two documents.']

export function Chat({ embedded = false }: { embedded?: boolean }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [initialPrompt, setInitialPrompt] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [panelOpen, setPanelOpen] = useState(true)
  const [attachments, setAttachments] = useState<AttachmentItem[]>([])
  const [chatMode, setChatMode] = useState<'document' | 'general'>('document')
  const [documents, setDocuments] = useState<DocFile[]>([])
  const [selectedExisting, setSelectedExisting] = useState<DocFile[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)
  const [chatError, setChatError] = useState('')
  const [slowResponse, setSlowResponse] = useState(false)
  const slowTimer = useRef<number | null>(null)
  const { toast } = useToast()
  const activeDocumentCount =
    attachments.filter(item => item.status === 'Indexed' && item.documentId).length +
    selectedExisting.length
  const activeDocumentName =
    selectedExisting[0]?.name ||
    attachments.find(item => item.status === 'Indexed' && item.documentId)?.file.name

  useEffect(() => {
    documentService.list().then(setDocuments).catch(() => setDocuments([]))
  }, [])

  useEffect(() => {
    const routeState = location.state as { initialPrompt?: string; documentId?: string } | null
    if (!routeState) return
    if (routeState.initialPrompt) setInitialPrompt(routeState.initialPrompt)
    if (routeState.documentId && documents.length === 0) return
    if (routeState.documentId) {
      const selected = documents.find(document => document.id === routeState.documentId)
      if (selected) setSelectedExisting(current => current.some(document => document.id === selected.id) ? current : [...current, selected])
    }
    navigate(location.pathname, { replace: true, state: null })
  }, [documents, location.key, location.pathname, location.state, navigate])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  async function addFiles(files: File[]) {
    const supported = /\.(pdf|docx|txt|png|jpe?g|webp)$/i
    const valid = files.filter(file => supported.test(file.name) && file.size <= 25 * 1024 * 1024)
    const rejected = files.filter(file => !supported.test(file.name) || file.size > 25 * 1024 * 1024)
    const items: AttachmentItem[] = valid.map(file => ({
      id: `attachment-${crypto.randomUUID()}`,
      file,
      previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
      status: 'Uploading',
      progress: 12,
    }))
    if (valid.length) setChatMode('document')
    if (rejected.length) {
      for (const file of rejected) items.push({
        id: `attachment-${crypto.randomUUID()}`,
        file,
        status: 'Failed',
        progress: 0,
        error: file.size > 25 * 1024 * 1024 ? 'Exceeds 25 MB' : 'Unsupported format',
      })
    }
    setAttachments(current => [...current, ...items])

    for (const item of items.filter(value => value.status !== 'Failed')) {
      try {
        setAttachments(current => current.map(value => value.id === item.id ? { ...value, progress: 55, status: 'Processing' } : value))
        const uploaded = await documentService.upload([item.file])
        const uploadedDocument = uploaded[0]
        setDocuments(current => [uploadedDocument, ...current.filter(document => document.id !== uploadedDocument.id)])
        setAttachments(current => current.map(value => value.id === item.id ? { ...value, progress: 100, status: 'Indexed', documentId: uploadedDocument.id } : value))
      } catch (error) {
        setAttachments(current => current.map(value => value.id === item.id ? { ...value, status: 'Failed', progress: 0, error: error instanceof Error ? error.message : 'Upload failed' } : value))
      }
    }
  }

  function removeAttachment(id: string) {
    setAttachments(current => {
      const removed = current.find(item => item.id === id)
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl)
      return current.filter(item => item.id !== id)
    })
  }

  function clearDocumentContext() {
    for (const attachment of attachments) {
      if (attachment.previewUrl) URL.revokeObjectURL(attachment.previewUrl)
    }
    setAttachments([])
    setSelectedExisting([])
  }

  function selectDocument(document: DocFile) {
    setChatMode('document')
    setSelectedExisting(current =>
      current.some(item => item.id === document.id) ? current : [...current, document],
    )
  }

  async function send(text: string) {
    const question = text.trim()
    if (!question || loading) return
    setMessages(current => [...current, { id: `user-${Date.now()}`, role: 'user', content: question, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }])
    setLoading(true)
    setChatError('')
    setSlowResponse(false)
    slowTimer.current = window.setTimeout(() => setSlowResponse(true), 7000)
    try {
      const documentIds = [
        ...attachments.filter(item => item.status === 'Indexed' && item.documentId).map(item => item.documentId!),
        ...selectedExisting.map(document => document.id),
      ]
      const answer = await chatService.ask(question, documentIds[0], documentIds, chatMode)
      setMessages(current => [...current, answer])
    } catch (error) {
      setChatError(getApiErrorMessage(error, 'I could not reach the local backend or Ollama. Please verify FastAPI and Ollama are running.'))
      setMessages(current => [...current, { id: `error-${Date.now()}`, role: 'assistant', content: 'I could not generate a response. Use Retry to try again; your question is preserved.', timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }])
    } finally {
      if (slowTimer.current) window.clearTimeout(slowTimer.current)
      setSlowResponse(false)
      setLoading(false)
    }
  }

  return (
    <div className={embedded ? 'relative flex min-h-0 flex-1 overflow-hidden' : 'relative flex h-dvh overflow-hidden'}>
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[64px] shrink-0 items-center px-5 md:px-7">
<<<<<<< HEAD
          <div><h1 className="text-sm font-semibold">New conversation</h1><p className="mt-0.5 text-[10px] text-muted">{chatMode === 'general' ? 'General chat' : activeDocumentName || 'Document mode · attach or select a document'}</p></div>
          <div className="ml-auto mr-3 flex rounded-lg border border-line bg-card p-0.5" role="group" aria-label="Chat mode">
            <button type="button" aria-pressed={chatMode === 'document'} onClick={() => setChatMode('document')} className={`rounded-md px-2.5 py-1.5 text-[10px] ${chatMode === 'document' ? 'bg-accent/15 text-accent' : 'text-muted'}`}>Document</button>
            <button type="button" aria-pressed={chatMode === 'general'} onClick={() => setChatMode('general')} className={`rounded-md px-2.5 py-1.5 text-[10px] ${chatMode === 'general' ? 'bg-accent/15 text-accent' : 'text-muted'}`}>General</button>
          </div>
          {activeDocumentCount > 0 && <button onClick={clearDocumentContext} className="mr-2 text-[10px] text-muted hover:text-foreground">Clear documents</button>}
=======
          <div><h1 className="text-sm font-semibold">New conversation</h1><p className="mt-0.5 text-[10px] text-muted">{selectedExisting[0]?.name || attachments[0]?.file.name || 'Local workspace'}</p></div>
>>>>>>> origin/main
          <button onClick={() => {
            if (messages.length && localStorage.getItem('documind.confirmClearChat') !== 'false' && !window.confirm('Clear the messages in this conversation?')) return
            setMessages([])
          }} className="ml-auto mr-2 icon-button" title="Clear chat"><Trash2 size={16} /></button>
          <button onClick={() => setPanelOpen(!panelOpen)} className="icon-button border border-line"><PanelRightClose className={panelOpen ? '' : 'hidden'} size={16} /><PanelRightOpen className={panelOpen ? 'hidden' : ''} size={16} /></button>
        </header>
        <div ref={scrollRef} className="chat-scroll flex-1 overflow-y-auto pb-44">
          {messages.length === 0 ? (
            <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center px-5 pb-24 text-center">
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-card text-muted"><Bot size={23} /></div>
              <h2 className="text-3xl font-semibold tracking-tight">What can I help you understand?</h2>
              <p className="mt-3 max-w-lg text-sm leading-6 text-muted">Upload documents, ask questions, and explore your knowledge with local AI.</p>
              <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">{prompts.map(prompt => <button key={prompt} onClick={() => send(prompt)} className="rounded-xl border border-line bg-card px-4 py-3.5 text-left text-sm text-[#C9CDD6] transition hover:border-[#3A4254] hover:bg-elevated">{prompt}</button>)}</div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-7 px-5 py-7">{messages.map(message => <Message key={message.id} message={message} />)}{loading && <div className="flex items-center gap-2 text-xs text-muted"><div className="typing"><i /><i /><i /></div> Thinking locally</div>}{slowResponse && <SlowNetworkIndicator message="Still generating locally. This may take longer than usual." />}{chatError && <ErrorState title="AI response unavailable" description={chatError} onRetry={() => {
              const lastQuestion = [...messages].reverse().find(message => message.role === 'user')
              if (lastQuestion) void send(lastQuestion.content)
            }} />}</div>
          )}
        </div>
        <ChatComposer
          attachments={attachments}
          loading={loading}
          onAddFiles={addFiles}
          onRemoveAttachment={removeAttachment}
          onSend={send}
          initialValue={initialPrompt}
          existingDocuments={documents}
          onBrowseDocument={document => selectDocument(document as DocFile)}
        />
      </section>
      {panelOpen && <aside className="hidden w-[290px] shrink-0 border-l border-line bg-sidebar p-5 2xl:block"><DocumentContextPanel attachments={attachments} selectedExisting={selectedExisting} messages={messages} onClose={() => setPanelOpen(false)} /></aside>}
    </div>
  )
}

function DocumentContextPanel({
  attachments,
  selectedExisting,
  messages,
  onClose,
}: {
  attachments: AttachmentItem[]
  selectedExisting: DocFile[]
  messages: ChatMessage[]
  onClose: () => void
}) {
  const activeAttachments = attachments.filter(item => item.status !== 'Failed')
  const sources = messages.flatMap(message => message.sources || []).slice(0, 8)

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Document context</h2>
        <button onClick={onClose} className="icon-button" title="Close document panel"><PanelRightClose size={16} /></button>
      </div>
      <div className="mt-4 space-y-2">
        {activeAttachments.map(item => (
          <div key={item.id} className="rounded-xl border border-line bg-card p-3">
            <div className="flex items-center gap-3">
              {item.previewUrl ? <img src={item.previewUrl} alt="" className="h-9 w-9 rounded-lg object-cover" /> : <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-elevated text-accent"><FileText size={16} /></div>}
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{item.file.name}</p><p className="mt-1 text-[10px] text-muted">{item.status}{item.status === 'Indexed' ? ' · Ready' : ''}</p></div>
            </div>
          </div>
        ))}
        {selectedExisting.map(document => (
          <div key={document.id} className="rounded-xl border border-line bg-card p-3">
            <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-elevated text-accent"><FileText size={16} /></div><div className="min-w-0"><p className="truncate text-xs font-medium">{document.name}</p><p className="mt-1 text-[10px] text-muted">{document.pages ? `${document.pages} pages · ` : ''}{document.chunks ?? 0} chunks</p></div></div>
          </div>
        ))}
        {activeAttachments.length === 0 && selectedExisting.length === 0 && <p className="rounded-xl border border-dashed border-line p-4 text-xs leading-5 text-muted">Attach a document or image to give this conversation local context.</p>}
      </div>
      {sources.length > 0 && <>
        <h3 className="mb-2 mt-6 text-[10px] font-bold uppercase tracking-widest text-muted">Retrieved sources</h3>
        <div className="space-y-2">{sources.map((source, index) => (
          <details key={`${source.document}-${source.page}-${index}`} className="rounded-xl border border-line bg-card p-3">
            <summary className="cursor-pointer list-none text-xs"><span className="text-mint">{source.document}</span>{source.page != null && <span className="float-right text-muted">Page {source.page}</span>}</summary>
            <p className="mt-2 border-t border-line pt-2 text-[11px] leading-5 text-muted">{source.snippet}</p>
          </details>
        ))}</div>
      </>}
    </>
  )
}

function Message({ message }: { message: ChatMessage }) {
  async function copy() { await navigator.clipboard.writeText(message.content) }
  const showTimestamps = localStorage.getItem('documind.showTimestamps') !== 'false'
  if (message.role === 'user') return <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto max-w-[75%]"><div className="chat-user-message rounded-2xl rounded-br-md px-4 py-3 text-sm leading-6">{message.content}</div>{showTimestamps && <p className="mt-1 text-right text-[9px] text-muted">{message.timestamp}</p>}</motion.div>
<<<<<<< HEAD
  return <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-[90%]"><div className="flex gap-3"><div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent"><Bot size={16} /></div><div className="min-w-0 flex-1"><div className="markdown text-sm leading-6"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown></div>{message.sources && <div className="mt-4 space-y-2">{message.sources.map((source, i) => <details key={i} className="rounded-lg border border-line bg-card p-3"><summary className="cursor-pointer text-xs text-mint">{source.document}{source.page != null ? ` · Page ${source.page}` : ''}</summary><p className="mt-2 border-t border-line pt-2 text-xs leading-5 text-muted">{source.snippet}</p></details>)}</div>}<div className="mt-3 flex items-center gap-1 text-muted">{showTimestamps && <span className="mr-2 text-[9px]">{message.timestamp}</span>}<button onClick={copy} className="icon-button" title="Copy"><Copy size={13} /></button><button className="icon-button" title="Regenerate"><RefreshCw size={13} /></button><button className="icon-button" title="Helpful"><ThumbsUp size={13} /></button><button className="icon-button" title="Not helpful"><ThumbsDown size={13} /></button></div></div></div></motion.div>
=======
  return <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-[90%]"><div className="flex gap-3"><div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent"><Bot size={16} /></div><div className="min-w-0 flex-1"><div className="markdown text-sm leading-6"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown></div>{message.sources && <div className="mt-4 space-y-2">{message.sources.map((source, i) => <details key={i} className="rounded-lg border border-line bg-card p-3"><summary className="cursor-pointer text-xs text-mint">{source.document} · Page {source.page}</summary><p className="mt-2 border-t border-line pt-2 text-xs leading-5 text-muted">{source.snippet}</p></details>)}</div>}<div className="mt-3 flex items-center gap-1 text-muted">{showTimestamps && <span className="mr-2 text-[9px]">{message.timestamp}</span>}<button onClick={copy} className="icon-button" title="Copy"><Copy size={13} /></button><button className="icon-button" title="Regenerate"><RefreshCw size={13} /></button><button className="icon-button" title="Helpful"><ThumbsUp size={13} /></button><button className="icon-button" title="Not helpful"><ThumbsDown size={13} /></button></div></div></div></motion.div>
>>>>>>> origin/main
}
