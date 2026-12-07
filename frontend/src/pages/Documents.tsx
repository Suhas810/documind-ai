import { useCallback, useEffect, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, Search, Grid2X2, List, FileText, MoreHorizontal, Trash2, MessageSquare, WandSparkles, X, CheckCircle2 } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import type { DocFile } from '../types'
import { documentService } from '../services/documentService'
import { getApiErrorMessage } from '../services/api'
import { EmptyState, ErrorState, NoSearchResults, SkeletonLoader } from '../components/common/UIStates'
import { useToast } from '../hooks/useToast'

export function Documents() {
  const [documents, setDocuments] = useState<DocFile[]>([])
  const [query, setQuery] = useState('')
  const [type, setType] = useState('ALL')
  const [sort, setSort] = useState('date')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [deleteDoc, setDeleteDoc] = useState<DocFile | null>(null)
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const { toast } = useToast()

  async function loadDocuments() {
    setLoading(true)
    setLoadError('')
    try { setDocuments(await documentService.list()) }
    catch (error) { setLoadError(getApiErrorMessage(error, 'Documents could not be loaded.')) }
    finally { setLoading(false) }
  }
  useEffect(() => { void loadDocuments() }, [])

  const onDrop = useCallback(async (files: File[]) => {
    setUploading(true)
    setUploadError('')
    setUploadProgress(0)
    try {
      const uploaded = await documentService.upload(files, progress => setUploadProgress(progress))
      setDocuments(current => [...uploaded, ...current])
      toast({ kind: 'success', title: 'Document uploaded successfully', description: 'Your file is ready for analysis.' })
      setUploadOpen(false)
    } catch (error) {
      setUploadError(getApiErrorMessage(error, 'Upload failed. Please try again.'))
    } finally {
      setUploading(false)
      setUploadProgress(null)
    }
  }, [toast, uploadError])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected: rejected => setUploadError(rejected[0]?.errors[0]?.code === 'file-too-large'
      ? `${rejected[0].file.name} exceeds the 25 MB limit.`
      : 'Unsupported file type. Choose PDF, DOCX, TXT, PNG, JPG, JPEG, or WEBP.'),
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'], 'text/plain': ['.txt'], 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/webp': ['.webp'] },
    maxSize: 25 * 1024 * 1024,
    multiple: true,
  })

  const filtered = documents.filter(d => d.name.toLowerCase().includes(query.toLowerCase()) && (type === 'ALL' || d.format === type)).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'size' ? b.size.localeCompare(a.size) : 0)

  async function confirmDelete() {
    if (!deleteDoc) return
    try {
      await documentService.remove(deleteDoc.id)
      setDocuments(current => current.filter(d => d.id !== deleteDoc.id))
      toast({ kind: 'success', title: 'Document deleted', description: `${deleteDoc.name} was removed.` })
      setDeleteDoc(null)
    } catch (error) {
      setUploadError(getApiErrorMessage(error, 'Could not delete this document.'))
    }
  }

  return (
    <div className="mx-auto max-w-[1480px] px-6 py-8 md:px-9">
      <header className="mb-6 flex items-end justify-between"><div><h1 className="text-2xl font-semibold">My Documents</h1><p className="mt-1 text-sm text-muted">Manage and index your local knowledge base.</p></div><button onClick={() => setUploadOpen(true)} className="button-primary"><Upload size={16} /> Upload Document</button></header>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search documents" className="input pl-9" /></label>
        <select value={type} onChange={e => setType(e.target.value)} className="input w-auto"><option value="ALL">All file types</option><option>PDF</option><option>DOCX</option><option>TXT</option><option>PNG</option><option>JPG</option><option>JPEG</option><option>WEBP</option></select>
        <select value={sort} onChange={e => setSort(e.target.value)} className="input w-auto"><option value="date">Sort by date</option><option value="name">Sort by name</option><option value="size">Sort by size</option></select>
        <div className="flex rounded-lg border border-line p-1"><button onClick={() => setView('grid')} className={`icon-button ${view === 'grid' ? 'bg-elevated text-white' : ''}`}><Grid2X2 size={15} /></button><button onClick={() => setView('list')} className={`icon-button ${view === 'list' ? 'bg-elevated text-white' : ''}`}><List size={15} /></button></div>
      </div>

      {loading ? <div className="card p-4"><SkeletonLoader rows={4} /></div> : loadError ? <ErrorState description={loadError} onRetry={() => void loadDocuments()} /> : documents.length === 0 ? <div className="card"><EmptyState title="Your workspace is waiting" description="Upload a document to start asking questions and exploring your files." action="Upload Document" onAction={() => setUploadOpen(true)} /></div> : query && filtered.length === 0 ? <div className="card"><NoSearchResults query={query} onClear={() => setQuery('')} /></div> : view === 'grid' ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{filtered.map(doc => <DocumentCard key={doc.id} doc={doc} onDelete={setDeleteDoc} />)}</div> : <div className="card divide-y divide-line">{filtered.map(doc => <DocumentCard key={doc.id} doc={doc} onDelete={setDeleteDoc} list />)}</div>}

      <AnimatePresence>{uploadOpen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4" onMouseDown={() => setUploadOpen(false)}><motion.div initial={{ scale: .96, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: .96 }} onMouseDown={e => e.stopPropagation()} className="card w-full max-w-lg p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Upload documents</h2><button onClick={() => setUploadOpen(false)}><X size={18} /></button></div><div {...getRootProps()} className={`flex cursor-pointer flex-col items-center rounded-xl border border-dashed p-10 text-center transition ${isDragActive ? 'border-accent bg-accent/5' : 'border-line'}`}><input {...getInputProps()} /><div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-elevated text-accent"><Upload size={22} /></div><p className="text-sm font-medium">{uploading ? 'Uploading and processing...' : 'Drop documents here'}</p><p className="mt-1 text-xs text-muted">PDF, DOCX, TXT or images · 25 MB maximum</p>{uploadProgress !== null && <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${uploadProgress}%` }} /></div>}</div>{uploadError && <ErrorState title="Upload could not be completed" description={uploadError} />}</motion.div></motion.div>}</AnimatePresence>
      <AnimatePresence>{deleteDoc && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"><motion.div initial={{ scale: .96 }} animate={{ scale: 1 }} className="card w-full max-w-sm p-5"><div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-red-400/10 text-red-400"><Trash2 size={18} /></div><h2 className="font-semibold">Delete document?</h2><p className="mt-2 text-sm text-muted">This removes <b className="text-white">{deleteDoc.name}</b> and its indexed content.</p><div className="mt-5 flex justify-end gap-2"><button onClick={() => setDeleteDoc(null)} className="button-secondary">Cancel</button><button onClick={confirmDelete} className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium hover:bg-red-400">Delete</button></div></motion.div></motion.div>}</AnimatePresence>
    </div>
  )
}

function DocumentCard({ doc, onDelete, list }: { doc: DocFile; onDelete: (doc: DocFile) => void; list?: boolean }) {
  if (list) return <div className="flex items-center gap-3 px-4 py-3"><FileText size={18} className="text-accent" /><div className="min-w-0 flex-1"><p className="truncate text-sm">{doc.name}</p><p className="text-[10px] text-muted">{doc.format} · {doc.size}</p></div><span className="text-xs text-mint">{doc.status}</span><button onClick={() => onDelete(doc)} className="icon-button"><Trash2 size={15} /></button></div>
  return <motion.article layout className="card p-4"><div className="flex items-start justify-between"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-elevated"><FileText size={19} className="text-accent" /></div><button className="icon-button"><MoreHorizontal size={16} /></button></div><h3 className="mt-4 truncate text-sm font-medium">{doc.name}</h3><p className="mt-1 text-[11px] text-muted">{doc.format} · {doc.size} · {doc.uploadedAt}</p><div className="mt-4 flex items-center justify-between"><span className={`flex items-center gap-1 text-[10px] ${doc.status === 'Indexed' ? 'text-mint' : 'text-amber-300'}`}>{doc.status === 'Indexed' && <CheckCircle2 size={12} />}{doc.status}</span><span className="text-[10px] text-muted">{doc.pages ? `${doc.pages} pages · ` : ''}{doc.chunks ?? 0} chunks</span></div><div className="mt-4 flex gap-2 border-t border-line pt-3"><button className="button-secondary flex-1 py-2"><MessageSquare size={14} /> Ask</button><button className="icon-button border border-line" title="Summarize"><WandSparkles size={14} /></button><button onClick={() => onDelete(doc)} className="icon-button border border-line text-red-400" title="Delete"><Trash2 size={14} /></button></div></motion.article>
}
