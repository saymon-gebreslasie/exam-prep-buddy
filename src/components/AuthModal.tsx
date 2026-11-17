import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { CircleAlert, CircleCheck, Eye, EyeOff, LoaderCircle, Lock, Mail, User, X } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'

type Tab = 'signin' | 'signup'

interface AuthModalProps {
  open: boolean
  onClose: () => void
  initialTab?: Tab
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'signin', label: 'Sign In' },
  { id: 'signup', label: 'Sign Up' },
]

const inputClass =
  'w-full rounded-lg border-2 border-[var(--line)] bg-[var(--paper)] py-3 pl-10 pr-3 font-medium text-[var(--ink)] outline-none transition focus:border-[var(--ink)]'

export default function AuthModal({ open, onClose, initialTab = 'signin' }: AuthModalProps) {
  const { signIn, signUp, configured } = useAuth()
  const [tab, setTab] = useState<Tab>(initialTab)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const uid = useId()

  useEffect(() => {
    if (!open) return
    setTab(initialTab)
    setError(null)
    setNotice(null)
    setPassword('')
    emailRef.current?.focus()
  }, [open, initialTab])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const switchTab = (next: Tab) => { setTab(next); setError(null); setNotice(null) }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    const result =
      tab === 'signin'
        ? await signIn(email.trim(), password)
        : await signUp(email.trim(), password, fullName.trim() || undefined)
    setBusy(false)
    if (result.error) return setError(result.error)
    if (result.needsConfirmation) return setNotice('Check your email and click the confirmation link to finish creating your account.')
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        className="auth-panel relative w-full max-w-md rounded-[6px_28px_6px_28px] border-2 border-[var(--ink)] bg-[var(--card)] p-6 sm:p-8"
      >
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--line)] hover:text-[var(--ink)]">
          <X aria-hidden="true" className="size-5" />
        </button>

        <h2 id={`${uid}-title`} className="mb-1 pr-8 text-3xl">{tab === 'signin' ? 'Welcome back' : 'Create your account'}</h2>
        <p className="mb-5 text-sm text-[var(--mute)]">
          {tab === 'signin' ? 'Sign in to keep practising.' : 'Free, and it only takes a minute.'}
        </p>

        <div role="tablist" aria-label="Account" className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-[var(--line)] p-1">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => switchTab(id)}
              className={`rounded-full px-4 py-2 text-sm font-bold transition ${tab === id ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--mute)] hover:text-[var(--ink)]'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {!configured && (
          <p className="mb-4 flex gap-2 rounded-lg bg-[color-mix(in_srgb,var(--gold)_22%,var(--card))] p-3 text-sm font-semibold">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Sign-in is not set up yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.
          </p>
        )}

        <form onSubmit={handleSubmit} className="grid gap-4" noValidate={false}>
          {tab === 'signup' && (
            <div>
              <label htmlFor={`${uid}-name`} className="mb-1 block text-sm font-bold">Full name <span className="font-medium text-[var(--mute)]">(optional)</span></label>
              <div className="relative">
                <User aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--mute)]" />
                <input id={`${uid}-name`} className={inputClass} type="text" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
            </div>
          )}

          <div>
            <label htmlFor={`${uid}-email`} className="mb-1 block text-sm font-bold">Email</label>
            <div className="relative">
              <Mail aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--mute)]" />
              <input id={`${uid}-email`} ref={emailRef} className={inputClass} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>

          <div>
            <label htmlFor={`${uid}-password`} className="mb-1 block text-sm font-bold">Password</label>
            <div className="relative">
              <Lock aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--mute)]" />
              <input
                id={`${uid}-password`}
                className={`${inputClass} pr-11`}
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-[var(--mute)] hover:text-[var(--ink)]">
                {showPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
              </button>
            </div>
            {tab === 'signup' && <p className="mt-1 text-xs text-[var(--mute)]">At least 6 characters.</p>}
          </div>

          <div aria-live="polite">
            {error && (
              <p role="alert" className="flex gap-2 rounded-lg bg-[color-mix(in_srgb,var(--no)_12%,var(--card))] p-3 text-sm font-semibold text-[var(--no)]">
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{error}
              </p>
            )}
            {notice && (
              <p className="flex gap-2 rounded-lg bg-[color-mix(in_srgb,var(--ok)_14%,var(--card))] p-3 text-sm font-semibold text-[var(--ok)]">
                <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{notice}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy || !configured}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--green)] px-6 font-bold text-[var(--paper)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
            {tab === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  )
}
