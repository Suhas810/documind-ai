import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { fetchSystemHealth, type SystemHealth } from '../services/healthService'

interface SystemHealthValue extends SystemHealth {
  refresh: () => Promise<void>
}

const initialHealth: SystemHealth = {
  backend: 'loading',
  ollama: 'loading',
  model: 'loading',
  embeddings: 'not-configured',
  chromaDb: 'not-configured',
  checkedAt: null,
  detail: null,
}

const SystemHealthContext = createContext<SystemHealthValue | null>(null)

export function SystemHealthProvider({ children }: { children: ReactNode }) {
  const [health, setHealth] = useState(initialHealth)

  const refresh = useCallback(async () => {
    setHealth(initialHealth)
    const result = await fetchSystemHealth()
    setHealth(result)
  }, [])

  useEffect(() => {
    let active = true
    const check = async () => {
      const result = await fetchSystemHealth()
      if (active) setHealth(result)
    }

    void check()
    const timer = window.setInterval(() => { void check() }, 30_000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  return (
    <SystemHealthContext.Provider value={{ ...health, refresh }}>
      {children}
    </SystemHealthContext.Provider>
  )
}

export function useSystemHealth() {
  const value = useContext(SystemHealthContext)
  if (!value) throw new Error('useSystemHealth must be used within SystemHealthProvider')
  return value
}
