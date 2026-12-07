import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { FormField } from '../components/common/UIStates'
import { useToast } from '../hooks/useToast'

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
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const { toast } = useToast()
  const nameError = touched.name && !name.trim() ? 'Please enter your full name.' : ''
  const emailError = touched.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'Please enter a valid email address.' : ''
  const passwordError = touched.password && password.length < 6 ? 'Password must be at least 6 characters.' : ''
  const confirmError = touched.confirm && password !== confirmPassword ? 'Your passwords do not match.' : ''

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setTouched({ name: true, email: true, password: true, confirm: true })
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || password.length < 6) return
    if (password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await register(name, email, password)
      toast({ kind: 'success', title: 'Account created', description: 'Welcome to your private workspace.' })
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
        <FormField label="Full name" htmlFor="register-name" error={nameError}><input id="register-name" className={`auth-input ${nameError ? 'auth-input-error' : ''}`} type="text" autoComplete="name" required maxLength={80} value={name} onBlur={() => setTouched(value => ({ ...value, name: true }))} onChange={event => setName(event.target.value)} placeholder="Your name" /></FormField>
        <FormField label="Email address" htmlFor="register-email" error={emailError}><input id="register-email" className={`auth-input ${emailError ? 'auth-input-error' : ''}`} type="email" autoComplete="email" required value={email} onBlur={() => setTouched(value => ({ ...value, email: true }))} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" /></FormField>
        <FormField label="Password" htmlFor="register-password" error={passwordError}>
        <div className="auth-password-wrap">
          <input id="register-password" className={`auth-input ${passwordError ? 'auth-input-error' : ''}`} type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={6} required value={password} onBlur={() => setTouched(value => ({ ...value, password: true }))} onChange={event => setPassword(event.target.value)} placeholder="At least 6 characters" />
          <button type="button" className="auth-toggle-password" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
        </div>
        </FormField>
        <FormField label="Confirm password" htmlFor="register-confirm" error={confirmError}><input id="register-confirm" className={`auth-input ${confirmError ? 'auth-input-error' : ''}`} type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={confirmPassword} onBlur={() => setTouched(value => ({ ...value, confirm: true }))} onChange={event => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" /></FormField>
        <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Creating account…' : 'Create account'}</button>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </AuthLayout>
  )
}
