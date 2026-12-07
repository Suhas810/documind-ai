import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import { AppShell } from './components/layout/AppShell'
import { AuthProvider } from './context/AuthContext'
import { SystemHealthProvider } from './context/SystemHealthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { DashboardHome } from './pages/DashboardHome'
import { Dashboard as Overview } from './pages/Dashboard'
import { Chat } from './pages/Chat'
import { Documents } from './pages/Documents'
import { History } from './pages/History'
import { Settings } from './pages/Settings'
import { useNetworkStatus } from './hooks/useNetworkStatus'
import { OfflineBanner } from './components/common/UIStates'

export default function App() {
  const online = useNetworkStatus()
  return (
    <>
      {!online && <OfflineBanner />}
      <BrowserRouter>
      <AuthProvider>
        <SystemHealthProvider>
          <AppProvider>
            <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
              <Route path="/dashboard" element={<DashboardHome />} />
              <Route path="/overview" element={<Overview />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/history" element={<History />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppProvider>
        </SystemHealthProvider>
      </AuthProvider>
      </BrowserRouter>
    </>
  )
}
