import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from 'react'
import { ChevronDown, FileText, Image as ImageIcon, Plus, Send, Upload, X, FolderOpen } from 'lucide-react'

export interface AttachmentItem {
  id: string
  file: File
  previewUrl?: string
  status: 'Uploading' | 'Processing' | 'Indexed' | 'Failed'
  progress: number
  documentId?: string
  error?: string
}

interface ChatComposerProps {
  attachments: AttachmentItem[]
  loading: boolean
  onAddFiles: (files: File[]) => void
  onRemoveAttachment: (id: string) => void
  onSend: (text: string) => void
  existingDocuments: { id: string; name: string; format: string }[]
  onBrowseDocument: (document: { id: string; name: string; format: string }) => void
  initialValue?: string
}

const imageTypes = ['png', 'jpg', 'jpeg', 'webp']

export function ChatComposer({
  attachments,
  loading,
  onAddFiles,
  onRemoveAttachment,
  onSend,
  existingDocuments,
  onBrowseDocument,
  initialValue = '',
}: ChatComposerProps) {
  const [input, setInput] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [browseOpen, setBrowseOpen] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const documentInput = useRef<HTMLInputElement>(null)
  const imageInput = useRef<HTMLInputElement>(null)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const sendingBlocked = loading || attachments.some(item => item.status === 'Uploading' || item.status === 'Processing')

  useEffect(() => {
    if (initialValue) setInput(initialValue)
  }, [initialValue])

  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const imageFiles = Array.from(event.clipboardData?.files || []).filter(file => imageTypes.includes(file.type.split('/')[1]))
      if (imageFiles.length) onAddFiles(imageFiles)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [onAddFiles])

  function submit() {
    const text = input.trim()
    if (!text || sendingBlocked) return
    onSend(text)
    setInput('')
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragActive(false)
    onAddFiles(Array.from(event.dataTransfer.files))
  }

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    onAddFiles(Array.from(event.target.files || []))
    event.target.value = ''
  }

  return (
    <div className="absolute bottom-0 left-0 right-0 z-20 px-4 pb-4 md:px-7" onDragEnter={e => { e.preventDefault(); setDragActive(true) }} onDragOver={e => e.preventDefault()} onDragLeave={e => { if (e.currentTarget === e.target) setDragActive(false) }} onDrop={handleDrop}>
      {dragActive && <div className="pointer-events-none absolute inset-3 flex items-center justify-center rounded-2xl border border-dashed border-accent bg-[#151923]/95 text-sm text-accent">Drop files to attach</div>}
      <div className="mx-auto max-w-3xl">
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2 rounded-t-2xl border border-b-0 border-line bg-card px-3 pt-3">
            {attachments.map(item => (
              <div key={item.id} className="mb-2 flex min-w-0 max-w-[280px] flex-1 items-center gap-2 rounded-xl border border-line bg-elevated px-2.5 py-2">
                {item.previewUrl ? <img src={item.previewUrl} alt="" className="h-9 w-9 rounded-md object-cover" /> : <div className="flex h-9 w-9 items-center justify-center rounded-md bg-card text-accent"><FileText size={17} /></div>}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{item.file.name}</p>
                  <div className="mt-0.5 flex items-center gap-1 text-[10px] text-muted"><span>{formatBytes(item.file.size)}</span><span>·</span><span className={item.status === 'Failed' ? 'text-red-400' : item.status === 'Indexed' ? 'text-mint' : 'text-amber-300'}>{item.status}</span></div>
                  {(item.status === 'Uploading' || item.status === 'Processing') && <div className="mt-1 h-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${item.progress}%` }} /></div>}
                  {item.error && <p className="mt-1 truncate text-[9px] text-red-400">{item.error}</p>}
                </div>
                <button onClick={() => onRemoveAttachment(item.id)} className="icon-button h-7 w-7" title="Remove attachment"><X size={14} /></button>
              </div>
            ))}
          </div>
        )}

        <div className="relative rounded-2xl border border-line bg-card shadow-[0_18px_45px_rgba(0,0,0,.28)] transition focus-within:border-[#454D60]">
          {menuOpen && (
            <div className="absolute bottom-[58px] left-2 z-30 w-[230px] rounded-xl border border-line bg-card p-1.5 shadow-2xl">
              <button onClick={() => { documentInput.current?.click(); setMenuOpen(false) }} className="menu-item"><Upload size={16} /><span><b>Upload documents</b><small>PDF, DOCX, TXT</small></span></button>
              <button onClick={() => { imageInput.current?.click(); setMenuOpen(false) }} className="menu-item"><ImageIcon size={16} /><span><b>Upload images</b><small>PNG, JPG, WEBP</small></span></button>
              <button onClick={() => { setBrowseOpen(!browseOpen); setMenuOpen(false) }} className="menu-item"><FolderOpen size={16} /><span><b>Browse existing documents</b><small>{existingDocuments.length} available</small></span></button>
            </div>
          )}
          {browseOpen && (
            <div className="absolute bottom-[58px] left-[238px] z-30 max-h-64 w-[260px] overflow-y-auto rounded-xl border border-line bg-card p-2 shadow-2xl">
              {existingDocuments.length === 0 ? <p className="p-3 text-xs text-muted">No documents available.</p> : existingDocuments.map(document => (
                <button key={document.id} onClick={() => { onBrowseDocument(document); setBrowseOpen(false) }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs hover:bg-elevated"><FileText size={15} className="text-accent" /><span className="truncate">{document.name}</span></button>
              ))}
            </div>
          )}
          <input ref={documentInput} type="file" accept=".pdf,.docx,.txt" multiple className="hidden" onChange={handleInput} />
          <input ref={imageInput} type="file" accept=".png,.jpg,.jpeg,.webp" multiple className="hidden" onChange={handleInput} />
          <textarea ref={textarea} value={input} onChange={event => setInput(event.target.value)} onKeyDown={onKeyDown} rows={2} placeholder="Ask anything about your documents..." className="max-h-32 min-h-[56px] w-full resize-none bg-transparent px-4 pb-10 pt-3 text-sm outline-none placeholder:text-[#747C8D]" />
          <div className="absolute bottom-2 left-2 flex items-center gap-1">
            <button onClick={() => setMenuOpen(!menuOpen)} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-white" title="Add attachments"><Plus size={18} /></button>
            <button className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs text-muted hover:bg-elevated hover:text-white"><span>DeepSeek-R1 1.5B</span><ChevronDown size={13} /></button>
          </div>
          <button onClick={submit} disabled={!input.trim() || sendingBlocked} className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white transition hover:bg-[#9A8EFF] disabled:cursor-not-allowed disabled:opacity-35" title="Send message"><Send size={16} /></button>
        </div>
      </div>
    </div>
  )
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
