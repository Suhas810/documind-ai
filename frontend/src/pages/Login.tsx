import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { FormField } from '../components/common/UIStates'
import { useToast } from '../hooks/useToast'

export function Login() {
  const { user, login, storageError } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({})
  const { toast } = useToast()
  const emailError = touched.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'Please enter a valid email address.' : ''
  const passwordError = touched.password && !password ? 'Please enter your password.' : ''

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTouched({ email: true, password: true })
    if (!email.trim() || !password || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      toast({ kind: 'success', title: 'Signed in successfully', description: 'Your workspace is ready.' })
      navigate('/dashboard', { replace: true })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" description="Sign in to pick up where you left off.">
      <form className="auth-form" onSubmit={handleSubmit}>
        {storageError && <p className="auth-error" role="alert">{storageError}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <FormField label="Email address" htmlFor="login-email" error={emailError}>
        <input id="login-email" className={`auth-input ${emailError ? 'auth-input-error' : ''}`} type="email" autoComplete="email" required value={email} onBlur={() => setTouched(value => ({ ...value, email: true }))} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" />
        </FormField>
        <div className="auth-password-label"><label className="auth-label" htmlFor="login-password">Password</label><Link to="/register">Create account</Link></div>
        <div className="auth-password-wrap">
          <input id="login-password" className={`auth-input ${passwordError ? 'auth-input-error' : ''}`} type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onBlur={() => setTouched(value => ({ ...value, password: true }))} onChange={event => setPassword(event.target.value)} placeholder="Enter your password" />
          <button type="button" className="auth-toggle-password" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
        </div>
        {passwordError && <p className="form-field-error" role="alert">{passwordError}</p>}
        <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
        <p className="auth-switch">New to DocuMind? <Link to="/register">Create an account</Link></p>
      </form>
    </AuthLayout>
  )
}
