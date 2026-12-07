import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastKind, type ToastOptions } from '../../hooks/useToast'

interface ToastItem extends ToastOptions { id: number }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)
  const reduced = useReducedMotion()
  const remove = useCallback((id: number) => setItems(current => current.filter(item => item.id !== id)), [])
  const toast = useCallback((options: ToastOptions) => {
    const id = nextId.current++
    setItems(current => [...current.slice(-3), { ...options, kind: options.kind || 'info', id }])
    window.setTimeout(() => remove(id), 5000)
  }, [remove])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="toast-region" aria-live="polite">
        <AnimatePresence>
          {items.map(item => {
            const Icon = item.kind === 'success' ? CheckCircle2 : item.kind === 'error' ? AlertCircle : Info
            return (
              <motion.div key={item.id} className={`toast toast-${item.kind}`} initial={reduced ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, x: 24 }}>
                <Icon size={18} /><div><b>{item.title}</b>{item.description && <p>{item.description}</p>}</div>
                <button onClick={() => remove(item.id)} aria-label="Dismiss notification"><X size={14} /></button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
