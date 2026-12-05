import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'

export function Register() {
  const { user, register, storageError } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await register(name, email, password)
      navigate('/dashboard', { replace: true })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to create your account. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Create your account" description="Set up your private document workspace.">
      <form className="auth-form" onSubmit={handleSubmit}>
        {storageError && <p className="auth-error" role="alert">{storageError}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <label className="auth-label" htmlFor="register-name">Full name</label>
        <input id="register-name" className="auth-input" type="text" autoComplete="name" required maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder="Your name" />
        <label className="auth-label" htmlFor="register-email">Email address</label>
        <input id="register-email" className="auth-input" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" />
        <label className="auth-label" htmlFor="register-password">Password</label>
        <div className="auth-password-wrap">
          <input id="register-password" className="auth-input" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={6} required value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 6 characters" />
          <button type="button" className="auth-toggle-password" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
        </div>
        <label className="auth-label" htmlFor="register-confirm">Confirm password</label>
        <input id="register-confirm" className="auth-input" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" />
        <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Creating account…' : 'Create account'}</button>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </AuthLayout>
  )
}
