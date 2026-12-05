import { useState } from 'react'
import { Clock3, MessageSquarePlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Chat } from './Chat'

export function DashboardHome() {
  const { user } = useAuth()
  const [chatSession, setChatSession] = useState(0)

  return (
    <div className="dashboard-home">
      <header className="dashboard-header">
        <div>
          <p className="dashboard-eyebrow">YOUR PRIVATE AI WORKSPACE</p>
          <h1>Welcome, {user?.name.split(' ')[0]}</h1>
          <p className="dashboard-subtitle">Ask a question, explore a document, or start with a fresh conversation.</p>
        </div>
        <div className="dashboard-actions">
          <Link className="dashboard-history-link" to="/history"><Clock3 size={15} /> Chat history</Link>
          <button className="dashboard-new-chat" onClick={() => setChatSession(value => value + 1)}><MessageSquarePlus size={16} /> New chat</button>
        </div>
      </header>
      <div className="dashboard-chat"><Chat key={chatSession} embedded /></div>
    </div>
  )
}
