import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface AppContextValue {
  collapsed: boolean
  setCollapsed: (value: boolean) => void
  theme: 'dark' | 'light' | 'system'
  setTheme: (value: 'dark' | 'light' | 'system') => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light' | 'system'>('dark')

  useEffect(() => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const dark = theme === 'dark' || (theme === 'system' && prefersDark)
    document.documentElement.classList.toggle('dark', dark)
  }, [theme])

  return <AppContext.Provider value={{ collapsed, setCollapsed, theme, setTheme }}>{children}</AppContext.Provider>
}

export function useApp() {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used within AppProvider')
  return value
}
