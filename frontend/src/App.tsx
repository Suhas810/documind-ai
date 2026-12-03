import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import { AppShell } from './components/layout/AppShell'
import { Dashboard } from './pages/Dashboard'
import { Chat } from './pages/Chat'
import { Documents } from './pages/Documents'
import { History } from './pages/History'
import { Settings } from './pages/Settings'

export default function App() {
  return <AppProvider><BrowserRouter><AppShell><Routes><Route path="/" element={<Dashboard />} /><Route path="/chat" element={<Chat />} /><Route path="/documents" element={<Documents />} /><Route path="/history" element={<History />} /><Route path="/settings" element={<Settings />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></AppShell></BrowserRouter></AppProvider>
}
