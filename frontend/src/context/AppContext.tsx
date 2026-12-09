import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface AppContextValue {
  collapsed: boolean
  setCollapsed: (value: boolean) => void
  theme: 'dark' | 'light' | 'system'
  setTheme: (value: 'dark' | 'light' | 'system') => void
  resolvedTheme: 'dark' | 'light'
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [theme, setThemeState] = useState<'dark' | 'light' | 'system'>(() => {
    const saved = localStorage.getItem('documind.theme')
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system'
  })
  const [resolvedTheme, setResolvedTheme] = useState<'dark' | 'light'>(() =>
    theme === 'dark' ? 'dark'
      : theme === 'light' ? 'light'
        : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  )

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
      setResolvedTheme(dark ? 'dark' : 'light')
    }
    applyTheme()
    media.addEventListener('change', applyTheme)
    return () => media.removeEventListener('change', applyTheme)
  }, [theme])

  function setTheme(value: 'dark' | 'light' | 'system') {
    localStorage.setItem('documind.theme', value)
    setThemeState(value)
  }

  return <AppContext.Provider value={{ collapsed, setCollapsed, theme, setTheme, resolvedTheme }}>{children}</AppContext.Provider>
}

export function useApp() {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used within AppProvider')
  return value
}
