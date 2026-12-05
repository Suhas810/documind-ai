import type { ReactNode } from 'react'
import { ArrowLeft, BrainCircuit } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'

export function AuthLayout({ children, title, description }: {
  children: ReactNode
  title: string
  description: string
}) {
  const reduceMotion = useReducedMotion()
  return (
    <main className="auth-page">
      <div className="auth-glow" aria-hidden="true" />
      <Link to="/" className="auth-home-link"><ArrowLeft size={16} /> Back to home</Link>
      <motion.section
        className="auth-card"
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.45 }}
      >
        <Link to="/" className="auth-brand">
          <span className="brand-mark"><BrainCircuit size={20} /></span>
          <span>DocuMind <b>AI</b></span>
        </Link>
        <h1>{title}</h1>
        <p className="auth-description">{description}</p>
        {children}
        <p className="auth-demo-note">Demo authentication is stored in this browser only. It is not production-secure.</p>
      </motion.section>
    </main>
  )
}
