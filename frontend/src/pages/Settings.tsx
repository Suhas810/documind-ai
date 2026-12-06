import { Monitor, Moon, Sun, Cpu, Database, SlidersHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'
import { useApp } from '../context/AppContext'
import { StatusIndicator } from '../components/common/StatusIndicator'
import { useSystemHealth } from '../context/SystemHealthContext'

export function Settings() {
  const { theme, setTheme } = useApp()
  const health = useSystemHealth()
  return <div className="mx-auto max-w-[1100px] px-6 py-8 md:px-9"><header className="mb-6"><h1 className="text-2xl font-semibold">Settings</h1><p className="mt-1 text-sm text-muted">Configure DocuMind for your local workspace.</p></header>
    <div className="space-y-5">
      <SettingSection icon={Cpu} title="AI Configuration"><div className="grid gap-3 sm:grid-cols-2"><InfoRow label="Model" value="DeepSeek-R1 1.5B" /><InfoRow label="Runtime" value="Ollama" /></div><div className="mt-4 border-t border-line pt-3"><StatusIndicator label="API backend" status={health.backend} /><StatusIndicator label="Ollama runtime" status={health.ollama} /><StatusIndicator label="DeepSeek-R1 1.5B" status={health.model} /><StatusIndicator label="Embedding engine" status={health.embeddings} /><StatusIndicator label="ChromaDB" status={health.chromaDb} /></div></SettingSection>
      <SettingSection icon={Monitor} title="Appearance"><div className="grid grid-cols-3 gap-2">{([{ id: 'dark', label: 'Dark', icon: Moon }, { id: 'light', label: 'Light', icon: Sun }, { id: 'system', label: 'System', icon: Monitor }] as const).map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setTheme(id)} className={`flex flex-col items-center gap-2 rounded-lg border p-4 text-xs ${theme === id ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted'}`}><Icon size={18} />{label}</button>)}</div></SettingSection>
      <SettingSection icon={SlidersHorizontal} title="Document Settings"><div className="grid gap-3 sm:grid-cols-2"><InfoRow label="Maximum upload size" value="25 MB" /><InfoRow label="Supported formats" value="PDF, DOCX, TXT" /><InfoRow label="Chunk size" value="1,000 characters" /><InfoRow label="Chunk overlap" value="200 characters" /></div></SettingSection>
      <SettingSection icon={Database} title="System Information"><div className="grid gap-3 sm:grid-cols-2"><InfoRow label="Frontend version" value="1.0.0" /><InfoRow label="Backend URL" value={import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'} /><InfoRow label="Ollama endpoint" value="http://localhost:11434" /><InfoRow label="Processing" value="100% local" /></div></SettingSection>
    </div>
  </div>
}

function SettingSection({ icon: Icon, title, children }: { icon: typeof Cpu; title: string; children: ReactNode }) {
  return <section className="card p-5"><div className="mb-4 flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-elevated text-accent"><Icon size={16} /></div><h2 className="text-sm font-semibold">{title}</h2></div>{children}</section>
}
function InfoRow({ label, value }: { label: string; value: string }) { return <div className="rounded-lg border border-line px-3 py-3"><p className="text-[10px] text-muted">{label}</p><p className="mt-1 text-xs font-medium">{value}</p></div> }
