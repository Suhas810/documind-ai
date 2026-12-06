import { useCallback, useEffect, useMemo, useState } from 'react'
import { useDropzone, type FileRejection } from 'react-dropzone'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowDownRight, ArrowRight, BarChart3, BookOpenText, BrainCircuit, Check, CheckCircle2,
  Clock3, FileImage, FileText, Files, HelpCircle, History, LoaderCircle, LockKeyhole,
  MessageSquareText, Moon, Plus, SearchCheck, Settings2, ShieldCheck, Sparkles, Sun,
  Trash2, UploadCloud, WandSparkles, X,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { StatusIndicator } from '../components/common/StatusIndicator'
import { UserProfile } from '../components/UserProfile'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useSystemHealth } from '../context/SystemHealthContext'
import { chatService } from '../services/chatService'
import { documentService } from '../services/documentService'
import type { Conversation, DocFile } from '../types'

interface UploadTask {
  id: string
  file: File
  progress: number
  status: 'uploading' | 'failed'
  error?: string
}

interface ActivityDay {
  date: Date
  documents: number
  conversations: number
}

const acceptedFiles = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt'],
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
}

const featureActions = [
  { icon: MessageSquareText, title: 'Chat with documents', detail: 'Ask about files in your workspace.', prompt: 'I would like to explore my documents.' },
  { icon: WandSparkles, title: 'Summarize documents', detail: 'Get a concise overview of a selected file.', prompt: 'Summarize the selected document.' },
  { icon: SearchCheck, title: 'Extract key information', detail: 'Find important facts and takeaways.', prompt: 'Extract the key information from the selected document.' },
  { icon: BookOpenText, title: 'Ask questions', detail: 'Get grounded answers from your files.', prompt: 'I have a question about my document.' },
]

const comingSoonFeatures = [
  { icon: Files, title: 'Document search', detail: 'Search across all files at once.' },
  { icon: BarChart3, title: 'Text analysis', detail: 'Compare themes across your library.' },
]

const motionEase = [0.22, 1, 0.36, 1] as const

export function DashboardHome() {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const { user } = useAuth()
  const { theme, setTheme } = useApp()
  const health = useSystemHealth()
  const [documents, setDocuments] = useState<DocFile[] | null>(null)
  const [conversations, setConversations] = useState<Conversation[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([])
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)

  const loadWorkspace = useCallback(async () => {
    setLoadError('')
    const [documentsResult, conversationsResult] = await Promise.allSettled([
      documentService.list(),
      chatService.history(),
    ])
    if (documentsResult.status === 'fulfilled') setDocuments(documentsResult.value)
    else setDocuments(null)
    if (conversationsResult.status === 'fulfilled') setConversations(conversationsResult.value)
    else setConversations(null)
    if (documentsResult.status === 'rejected' || conversationsResult.status === 'rejected') {
      setLoadError('Some workspace data could not be loaded. Check the backend connection and retry.')
    }
  }, [])

  useEffect(() => { void loadWorkspace() }, [loadWorkspace])
  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(null), 5500)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const onDrop = useCallback(async (accepted: File[], rejected: FileRejection[]) => {
    if (rejected.length) {
      const fileError = rejected[0].errors[0]
      const message = fileError.code === 'file-too-large'
        ? `${rejected[0].file.name} exceeds the 25 MB upload limit.`
        : `${rejected[0].file.name}: ${fileError.message}`
      setNotice({ type: 'error', message })
    }
    if (!accepted.length) return

    const tasks = accepted.map(file => ({
      id: crypto.randomUUID(),
      file,
      progress: 0,
      status: 'uploading' as const,
    }))
    setUploadTasks(current => [...tasks, ...current])
    let uploadedCount = 0
    const failures: string[] = []

    await Promise.all(tasks.map(async task => {
      try {
        const uploaded = await documentService.upload([task.file], progress => {
          setUploadTasks(current => current.map(item => item.id === task.id ? { ...item, progress } : item))
        })
        setDocuments(current => [...uploaded, ...(current || []).filter(doc => !uploaded.some(item => item.id === doc.id))])
        setUploadTasks(current => current.filter(item => item.id !== task.id))
        uploadedCount += uploaded.length
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Upload failed. Please try again.'
        failures.push(`${task.file.name}: ${message}`)
        setUploadTasks(current => current.map(item => item.id === task.id ? { ...item, status: 'failed', error: message } : item))
      }
    }))

    if (uploadedCount && failures.length) {
      setNotice({ type: 'error', message: `${uploadedCount} file${uploadedCount === 1 ? '' : 's'} uploaded. ${failures.join(' ')}` })
    } else if (uploadedCount) {
      setNotice({ type: 'success', message: `${uploadedCount} file${uploadedCount === 1 ? '' : 's'} uploaded and indexed.` })
    } else if (failures.length) {
      setNotice({ type: 'error', message: failures.join(' ') })
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: acceptedFiles,
    maxSize: 25 * 1024 * 1024,
    multiple: true,
    noClick: true,
  })

  const activity = useMemo(() => buildActivity(documents || [], conversations || []), [documents, conversations])
  const hasActivity = activity.some(day => day.documents + day.conversations > 0)
  const maxActivity = Math.max(1, ...activity.map(day => day.documents + day.conversations))
  const processedCount = documents?.filter(document => document.status === 'Indexed').length
  const systemOnline = health.backend === 'connected' && health.ollama === 'connected' && health.model === 'connected'
  const firstName = user?.name.trim().split(/\s+/)[0] || 'there'

  async function removeDocument(document: DocFile) {
    setRemovingId(document.id)
    try {
      await documentService.remove(document.id)
      setDocuments(current => current?.filter(item => item.id !== document.id) ?? null)
      setNotice({ type: 'success', message: `${document.name} removed from your workspace.` })
    } catch (error) {
      setNotice({ type: 'error', message: error instanceof Error ? error.message : 'Could not remove this document.' })
    } finally {
      setRemovingId(null)
    }
  }

  function startFeature(prompt: string) {
    navigate('/chat', { state: { initialPrompt: prompt } })
  }

  const entrance = (index: number) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0 : 0.42, delay: reduceMotion ? 0 : index * 0.055, ease: motionEase },
  })

  return (
    <div className="dashboard-page">
      <div className="dashboard-aurora" aria-hidden="true" />
      <div className="dashboard-content">
        <motion.header className="workspace-topbar" {...entrance(0)}>
          <div className="workspace-breadcrumb"><span>Workspace</span><span className="breadcrumb-separator">/</span><b>Home</b></div>
          <div className="workspace-controls">
            <button
              className="theme-toggle"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >{theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}</button>
            <UserProfile />
          </div>
        </motion.header>

        <motion.section className="dashboard-hero" {...entrance(1)}>
          <div className="dashboard-hero-copy">
            <div className="welcome-badge"><span className="welcome-badge-dot" /> YOUR PRIVATE AI WORKSPACE</div>
            <h1>Hello, <span>{firstName}!</span></h1>
            <p>Your AI-powered document assistant is ready to help.</p>
            <div className="hero-trust-note"><LockKeyhole size={13} /><span>Your files, your knowledge, your control.</span></div>
          </div>
          <div className="assistant-art" aria-label="DocuMind AI assistant">
            <div className="assistant-orbit assistant-orbit-one" />
            <div className="assistant-orbit assistant-orbit-two" />
            <motion.div
              className="assistant-core"
              animate={reduceMotion ? undefined : { y: [0, -7, 0], rotate: [0, 3, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            ><BrainCircuit size={34} strokeWidth={1.5} /></motion.div>
            <span className="assistant-spark assistant-spark-one"><Sparkles size={13} /></span>
            <span className="assistant-spark assistant-spark-two"><span /></span>
            <span className="assistant-floating-chip"><FileText size={13} /> Ready to read</span>
          </div>
        </motion.section>

        {loadError && <div className="dashboard-notice dashboard-notice-error" role="alert">
          <span>{loadError}</span><button onClick={() => void loadWorkspace()}>Retry</button>
        </div>}
        <AnimatePresence>
          {notice && <motion.div
            className={`dashboard-notice dashboard-notice-${notice.type}`}
            role={notice.type === 'error' ? 'alert' : 'status'}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            {notice.type === 'success' ? <CheckCircle2 size={16} /> : <X size={16} />}
            <span>{notice.message}</span>
            <button aria-label="Dismiss notification" onClick={() => setNotice(null)}><X size={15} /></button>
          </motion.div>}
        </AnimatePresence>

        <motion.section className="workspace-stat-grid" {...entrance(2)} aria-label="Workspace analytics">
          <StatCard icon={Files} label="Documents" value={documents?.length} note="In your workspace" tone="violet" />
          <StatCard icon={MessageSquareText} label="Conversations" value={conversations?.length} note="On this backend" tone="blue" />
          <StatCard icon={CheckCircle2} label="Processed files" value={processedCount} note="Ready to chat with" tone="mint" />
          <div className="stat-card system-stat-card">
            <div className="stat-card-heading"><span className="stat-icon stat-icon-green"><ShieldCheck size={17} /></span><span className="stat-card-label">Local AI system</span></div>
            <p className="stat-card-value system-stat-value"><span className={`system-pulse ${systemOnline ? 'is-online' : health.backend === 'loading' || health.ollama === 'loading' ? 'is-loading' : 'is-offline'}`} />{health.backend === 'loading' ? 'Checking…' : systemOnline ? 'Online' : 'Needs attention'}</p>
            <span className="stat-card-note">{health.backend === 'connected' ? 'Backend connected' : 'Backend unavailable'}</span>
          </div>
        </motion.section>

        <section className="dashboard-main-grid">
          <motion.div className="dashboard-column" {...entrance(3)}>
            <section className="dashboard-panel upload-panel">
              <div className="panel-heading">
                <div><span className="panel-kicker">ADD TO YOUR KNOWLEDGE</span><h2>Upload documents</h2><p>Bring your files in. Get clear answers out.</p></div>
                <span className="panel-heading-icon"><UploadCloud size={19} /></span>
              </div>
              <div {...getRootProps({ className: `upload-dropzone ${isDragActive ? 'is-drag-active' : ''}` })}>
                <input {...getInputProps()} />
                <div className="upload-illustration"><UploadCloud size={25} /></div>
                <h3>{isDragActive ? 'Drop your files to upload' : 'Drop your documents here'}</h3>
                <p>or <button type="button" onClick={open}>browse files</button> from your device</p>
                <div className="upload-format-list"><span>PDF</span><span>DOCX</span><span>TXT</span><span>PNG / JPG</span><i /> Up to 25 MB each</div>
              </div>
              <AnimatePresence initial={false}>
                {uploadTasks.map(task => (
                  <motion.div key={task.id} className={`upload-task ${task.status === 'failed' ? 'upload-task-failed' : ''}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                    <span className="upload-task-icon">{fileIcon(task.file)}</span>
                    <span className="upload-task-info"><b>{task.file.name}</b><small>{formatFileSize(task.file.size)} · {task.status === 'failed' ? task.error : 'Uploading and processing'}</small>
                      {task.status === 'uploading' && <span className="upload-progress-track"><span style={{ width: `${Math.min(task.progress, 96)}%` }} /></span>}
                    </span>
                    {task.status === 'failed' ? <button className="task-remove" onClick={() => setUploadTasks(current => current.filter(item => item.id !== task.id))} aria-label={`Remove failed upload ${task.file.name}`}><X size={15} /></button> : <LoaderCircle size={16} className="upload-spinner" />}
                  </motion.div>
                ))}
              </AnimatePresence>
            </section>

            <section className="dashboard-panel quick-actions-panel">
              <div className="section-title-row"><div><span className="panel-kicker">PICK UP WHERE YOU NEED</span><h2>Quick actions</h2></div><span className="section-title-aside">Your workspace, one click away</span></div>
              <div className="quick-action-grid">
                <QuickAction icon={MessageSquareText} title="Start a chat" detail="Ask your local AI" tone="violet" onClick={() => navigate('/chat')} />
                <QuickAction icon={Files} title="My documents" detail="Browse your library" tone="blue" onClick={() => navigate('/documents')} />
                <QuickAction icon={History} title="Recent history" detail="Pick up a thread" tone="purple" onClick={() => navigate('/history')} />
                <QuickAction icon={HelpCircle} title="Quick help" detail="Get to know DocuMind" tone="amber" onClick={() => setHelpOpen(true)} />
              </div>
            </section>

            <section className="dashboard-panel popular-panel">
              <div className="section-title-row"><div><span className="panel-kicker">MAKE MORE OF YOUR FILES</span><h2>Popular features</h2></div><span className="section-title-aside">Powered by local AI</span></div>
              <div className="popular-feature-grid">
                {featureActions.map(({ icon: Icon, title, detail, prompt }, index) => (
                  <motion.button key={title} className={`popular-feature feature-tone-${index + 1}`} onClick={() => startFeature(prompt)} whileHover={reduceMotion ? undefined : { y: -3 }} whileTap={reduceMotion ? undefined : { scale: .98 }}>
                    <span className="popular-feature-icon"><Icon size={17} /></span><span className="popular-feature-copy"><b>{title}</b><small>{detail}</small></span><ArrowRight size={14} className="popular-feature-arrow" />
                  </motion.button>
                ))}
                {comingSoonFeatures.map(({ icon: Icon, title, detail }) => (
                  <div key={title} className="popular-feature popular-feature-disabled" aria-label={`${title}, coming soon`}>
                    <span className="popular-feature-icon"><Icon size={17} /></span><span className="popular-feature-copy"><b>{title}</b><small>{detail}</small></span><span className="coming-soon-pill">Soon</span>
                  </div>
                ))}
              </div>
            </section>
          </motion.div>

          <motion.aside className="dashboard-column dashboard-side-column" {...entrance(4)}>
            <section className="dashboard-panel activity-panel">
              <div className="section-title-row"><div><span className="panel-kicker">YOUR WORKSPACE, IN MOTION</span><h2>Recent activity</h2></div><span className="activity-range"><Clock3 size={12} /> 7 days</span></div>
              {documents === null || conversations === null ? <div className="activity-empty">
                <span><LoaderCircle size={20} className="upload-spinner" /></span>
                <b>{loadError ? 'Activity is unavailable' : 'Loading recent activity'}</b>
                <p>{loadError ? 'Retry to load your workspace activity.' : 'Your uploads and conversations will appear here.'}</p>
              </div> : hasActivity ? <>
                <div className="activity-chart" role="img" aria-label="Recent activity chart based on documents uploaded and conversations started in the last seven days">
                  {activity.map(day => {
                    const total = day.documents + day.conversations
                    const totalHeight = total ? Math.max(8, (total / maxActivity) * 90) : 0
                    const documentsHeight = total ? totalHeight * day.documents / total : 0
                    return <div key={day.date.toISOString()} className="activity-chart-column" title={`${day.date.toLocaleDateString()}: ${day.documents} documents, ${day.conversations} conversations`}>
                      <div className="activity-chart-bar" style={{ height: `${totalHeight}px` }}>
                        {day.conversations > 0 && <span className="activity-bar-conversations" style={{ height: `${totalHeight - documentsHeight}px` }} />}
                        {day.documents > 0 && <span className="activity-bar-documents" style={{ height: `${documentsHeight}px` }} />}
                      </div>
                      <span className="activity-chart-day">{day.date.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                    </div>
                  })}
                </div>
                <div className="activity-legend"><span><i className="legend-document" /> Documents</span><span><i className="legend-conversation" /> Conversations</span></div>
              </> : <div className="activity-empty"><span><BarChart3 size={20} /></span><b>No activity in the last 7 days</b><p>Your uploads and conversations will appear here.</p></div>}
            </section>

            <section className="dashboard-panel system-panel">
              <div className="section-title-row"><div><span className="panel-kicker">RUNNING ON YOUR MACHINE</span><h2>Local AI status</h2></div><button className="status-refresh" onClick={() => void health.refresh()} title="Refresh system status" aria-label="Refresh system status"><Settings2 size={15} /></button></div>
              {health.detail && health.ollama === 'unavailable' && <p className="system-status-detail">{health.detail}</p>}
              <div className="system-status-list">
                <StatusIndicator label="API backend" status={health.backend} />
                <StatusIndicator label="Ollama runtime" status={health.ollama} />
                <StatusIndicator label="DeepSeek-R1 1.5B" status={health.model} />
                <StatusIndicator label="Embedding engine" status={health.embeddings} />
                <StatusIndicator label="ChromaDB" status={health.chromaDb} />
              </div>
              <div className="system-status-foot"><span>Health check</span><b>{health.checkedAt ? `Updated ${health.checkedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Checking services'}</b></div>
            </section>

            <section className="dashboard-panel recent-documents-panel">
              <div className="section-title-row"><div><span className="panel-kicker">YOUR KNOWLEDGE LIBRARY</span><h2>Recent documents</h2></div><Link to="/documents" className="text-link">View all <ArrowRight size={13} /></Link></div>
              {documents && documents.length > 0 ? <div className="recent-document-list">
                {documents.slice(0, 5).map(document => (
                  <article key={document.id} className="recent-document-row">
                    <span className={`document-type-icon type-${document.format.toLowerCase()}`}>{fileIcon(document)}</span>
                    <button className="recent-document-main" onClick={() => navigate('/documents')} title={`Open ${document.name}`}>
                      <b>{document.name}</b><small>{document.format} <i /> {document.size} <i /> {formatUploadDate(document)}</small>
                    </button>
                    <div className={`document-status status-${document.status.toLowerCase()}`} title={document.status}>
                      {document.status === 'Indexed' ? <Check size={12} /> : <span className="status-mini-dot" />}
                      <span>{document.status === 'Indexed' ? 'Ready' : document.status}</span>
                    </div>
                    <div className="recent-document-actions">
                      <button onClick={() => navigate('/chat', { state: { documentId: document.id, initialPrompt: `Help me understand ${document.name}.` } })} title="Chat with document" aria-label={`Chat with ${document.name}`}><MessageSquareText size={14} /></button>
                      <button onClick={() => void removeDocument(document)} disabled={removingId === document.id} title="Remove document" aria-label={`Remove ${document.name}`}><Trash2 size={14} /></button>
                    </div>
                  </article>
                ))}
              </div> : documents ? <div className="documents-empty"><span><FileText size={21} /></span><b>Your library is ready</b><p>Upload a document to start building your knowledge workspace.</p><button onClick={open}><Plus size={14} /> Add your first file</button></div> : <div className="dashboard-data-loading"><LoaderCircle size={16} className="upload-spinner" />{loadError ? 'Documents are unavailable. Retry above.' : 'Loading documents…'}</div>}
            </section>
          </motion.aside>
        </section>

        <footer className="dashboard-footer"><span><BrainCircuit size={14} /> DocuMind AI</span><span><ShieldCheck size={13} /> Local-first document intelligence</span><Link to="/settings">Workspace settings <ArrowRight size={12} /></Link></footer>
      </div>

      <AnimatePresence>
        {helpOpen && <motion.div className="help-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => { if (event.target === event.currentTarget) setHelpOpen(false) }}>
          <motion.section className="help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title" initial={{ opacity: 0, scale: .96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .98 }}>
            <button className="help-modal-close" onClick={() => setHelpOpen(false)} aria-label="Close quick help"><X size={17} /></button>
            <span className="help-modal-icon"><HelpCircle size={20} /></span><span className="panel-kicker">A QUICK START</span>
            <h2 id="help-title">Your documents, in conversation.</h2>
            <p>Upload a PDF, DOCX, TXT, or image. When indexing is complete, start a chat and select your file to ask questions grounded in its contents.</p>
            <div className="help-steps"><span><i>01</i><b>Upload a file</b><small>Up to 25 MB per file</small></span><span><i>02</i><b>Choose AI Chat</b><small>Attach or select a document</small></span><span><i>03</i><b>Ask away</b><small>Explore with local DeepSeek</small></span></div>
            <div className="help-modal-actions"><button className="dashboard-button-secondary" onClick={() => setHelpOpen(false)}>Got it</button><button className="dashboard-button-primary" onClick={() => { setHelpOpen(false); navigate('/chat') }}>Start a chat <ArrowRight size={15} /></button></div>
          </motion.section>
        </motion.div>}
      </AnimatePresence>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, note, tone }: {
  icon: typeof Files
  label: string
  value: number | undefined
  note: string
  tone: 'violet' | 'blue' | 'mint'
}) {
  return <div className="stat-card">
    <div className="stat-card-heading"><span className={`stat-icon stat-icon-${tone}`}><Icon size={17} /></span><span className="stat-card-label">{label}</span><ArrowDownRight size={14} className="stat-card-arrow" /></div>
    <p className="stat-card-value">{value === undefined ? <span className="stat-loading">—</span> : value.toLocaleString()}</p>
    <span className="stat-card-note">{value === undefined ? 'Waiting for workspace data' : note}</span>
  </div>
}

function QuickAction({ icon: Icon, title, detail, tone, onClick }: {
  icon: typeof Files
  title: string
  detail: string
  tone: string
  onClick: () => void
}) {
  const reduceMotion = useReducedMotion()
  return <motion.button className={`quick-action quick-action-${tone}`} onClick={onClick} whileHover={reduceMotion ? undefined : { y: -3 }} whileTap={reduceMotion ? undefined : { scale: .98 }}>
    <span className="quick-action-icon"><Icon size={17} /></span><span className="quick-action-copy"><b>{title}</b><small>{detail}</small></span><ArrowRight size={14} className="quick-action-arrow" />
  </motion.button>
}

function buildActivity(documents: DocFile[], conversations: Conversation[]): ActivityDay[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (6 - index))
    return { date, documents: 0, conversations: 0 }
  })
  const dayIndexes = new Map(days.map((day, index) => [dateKey(day.date), index]))

  for (const document of documents) {
    if (!document.createdAt) continue
    const date = new Date(document.createdAt)
    const index = Number.isNaN(date.getTime()) ? undefined : dayIndexes.get(dateKey(date))
    if (index !== undefined) days[index].documents += 1
  }
  for (const conversation of conversations) {
    if (!conversation.createdAt) continue
    const date = new Date(conversation.createdAt)
    const index = Number.isNaN(date.getTime()) ? undefined : dayIndexes.get(dateKey(date))
    if (index !== undefined) days[index].conversations += 1
  }
  return days
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function fileIcon(file: Pick<DocFile, 'format'> | File) {
  const format = 'format' in file ? file.format : file.name.split('.').pop()?.toUpperCase()
  return format === 'PNG' || format === 'JPG' || format === 'JPEG' || format === 'WEBP'
    ? <FileImage size={16} />
    : <FileText size={16} />
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatUploadDate(document: DocFile) {
  if (!document.createdAt) return document.uploadedAt
  const date = new Date(document.createdAt)
  return Number.isNaN(date.getTime()) ? document.uploadedAt : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
