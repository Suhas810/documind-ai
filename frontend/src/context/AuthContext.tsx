import { createContext, useContext, useState, type ReactNode } from 'react'

export interface AuthUser {
  id: string
  name: string
  email: string
}

interface StoredAccount extends AuthUser {
  passwordHash: string
  passwordSalt: string
}

interface AuthContextValue {
  user: AuthUser | null
  storageError: string | null
  register: (name: string, email: string, password: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const USERS_KEY = 'documind.demo.users'
const SESSION_KEY = 'documind.demo.session'
const AuthContext = createContext<AuthContextValue | null>(null)

function readAccounts(): StoredAccount[] {
  const stored = localStorage.getItem(USERS_KEY)
  if (!stored) return []

  const accounts: unknown = JSON.parse(stored)
  if (!Array.isArray(accounts) || accounts.some(account =>
    !account || typeof account.id !== 'string' || typeof account.name !== 'string' ||
    typeof account.email !== 'string' || typeof account.passwordHash !== 'string' ||
    typeof account.passwordSalt !== 'string'
  )) {
    throw new Error('Stored demo account data is invalid. Clear the DocuMind demo data to continue.')
  }
  return accounts as StoredAccount[]
}

function readInitialState(): { user: AuthUser | null; error: string | null } {
  try {
    const storedSession = localStorage.getItem(SESSION_KEY)
    if (!storedSession) return { user: null, error: null }

    const session: unknown = JSON.parse(storedSession)
    if (!session || typeof session !== 'object' || !('id' in session) || typeof session.id !== 'string') {
      return { user: null, error: 'Your saved demo session is invalid. Please sign in again.' }
    }

    const account = readAccounts().find(candidate => candidate.id === session.id)
    if (!account) return { user: null, error: 'Your saved demo session has expired. Please sign in again.' }
    return { user: { id: account.id, name: account.name, email: account.email }, error: null }
  } catch {
    return { user: null, error: 'Unable to read your local demo session. Check browser storage and try again.' }
  }
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const encoded = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', encoded)
  return toHex(new Uint8Array(digest))
}

function publicUser(account: StoredAccount): AuthUser {
  return { id: account.id, name: account.name, email: account.email }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialState] = useState(readInitialState)
  const [user, setUser] = useState<AuthUser | null>(initialState.user)
  const [storageError, setStorageError] = useState<string | null>(initialState.error)

  async function register(name: string, email: string, password: string) {
    const trimmedName = name.trim()
    const normalizedEmail = email.trim().toLowerCase()
    if (!trimmedName) throw new Error('Enter your full name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new Error('Enter a valid email address.')
    if (password.length < 6) throw new Error('Your password must be at least 6 characters.')

    const accounts = readAccounts()
    if (accounts.some(account => account.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with this email already exists. Please sign in.')
    }

    const saltBytes = crypto.getRandomValues(new Uint8Array(16))
    const passwordSalt = toHex(saltBytes)
    const account: StoredAccount = {
      id: crypto.randomUUID(),
      name: trimmedName,
      email: normalizedEmail,
      passwordSalt,
      passwordHash: await hashPassword(password, passwordSalt),
    }
    localStorage.setItem(USERS_KEY, JSON.stringify([...accounts, account]))
    const nextUser = publicUser(account)
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser))
    setStorageError(null)
    setUser(nextUser)
  }

  async function login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase()
    const account = readAccounts().find(candidate => candidate.email.toLowerCase() === normalizedEmail)
    if (!account || account.passwordHash !== await hashPassword(password, account.passwordSalt)) {
      throw new Error('The email or password you entered is incorrect.')
    }

    const nextUser = publicUser(account)
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser))
    setStorageError(null)
    setUser(nextUser)
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, storageError, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}
