import { useEffect, useId, useRef, useState } from 'react'
import { Check, CircleAlert, Eye, EyeOff, LoaderCircle, Lock, Mail, ShieldCheck, Smartphone, TrendingUp, User, X } from 'lucide-react'
import Logo from './Logo'
import { useAuth } from '../auth/AuthContext'
import { iconInputClass, labelClass } from './formStyles'

const TABS = [
  { id: 'signin', label: 'Sign In' },
  { id: 'signup', label: 'Sign Up' },
]
const BENEFITS = [
  { Icon: TrendingUp, title: 'Track your progress', text: 'See your scores and which topics need more practice.' },
  { Icon: Smartphone, title: 'Continue on any device', text: 'Start on your phone and carry on from a computer.' },
  { Icon: ShieldCheck, title: 'Free and private', text: 'We only keep your email and your quiz scores.' },
]
const MAX_FAILURES = 5
const COOLDOWN_SECONDS = 30
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'

export default function AuthModal({ open, onClose, initialTab = 'signin' }) {
  const { signIn, signUp, configured } = useAuth()
  const [tab, setTab] = useState(initialTab)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [failures, setFailures] = useState(0)
  const [wait, setWait] = useState(0)
  const dialogRef = useRef(null)
  const emailRef = useRef(null)
  const uid = useId()

  // Open: reset the form, stop the page behind from scrolling, focus the first field. Close: give focus back.
  useEffect(() => {
    if (!open) return
    setTab(initialTab)
    setError(null)
    setPassword('')
    setShowPassword(false)
    const previous = document.activeElement
    const scroll = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = setTimeout(() => emailRef.current?.focus(), 30)
    return () => { clearTimeout(timer); document.body.style.overflow = scroll; previous?.focus?.() }
  }, [open, initialTab])

  useEffect(() => {
    if (!open) return
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Short pause after repeated failures. The real rate limits are enforced by Supabase on the server.
  useEffect(() => {
    if (wait <= 0) return
    const id = setTimeout(() => setWait(w => w - 1), 1000)
    return () => clearTimeout(id)
  }, [wait])

  if (!open) return null

  // Keep Tab inside the window while it is open.
  const trapTab = e => {
    if (e.key !== 'Tab' || !dialogRef.current) return
    const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null)
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  const switchTab = next => { setTab(next); setError(null) }
  const signingUp = tab === 'signup'
  const longEnough = password.length >= 8

  const handleSubmit = async e => {
    e.preventDefault()
    if (busy || wait > 0) return
    if (password.length < 8 || password.length > 72) return setError('Your password must be 8 to 72 characters long.')
    setBusy(true)
    setError(null)
    const cleanEmail = email.trim().toLowerCase()
    const result = signingUp ? await signUp(cleanEmail, password, fullName.trim().slice(0, 80)) : await signIn(cleanEmail, password)
    setBusy(false)
    if (result.error) {
      setError(result.error)
      const next = failures + 1
      setFailures(next >= MAX_FAILURES ? 0 : next)
      if (next >= MAX_FAILURES) setWait(COOLDOWN_SECONDS)
      return
    }
    setFailures(0)
    setPassword('')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-6" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        onKeyDown={trapTab}
        className="auth-panel flex max-h-[94dvh] w-full max-w-[56rem] flex-col overflow-hidden rounded-t-[28px] border-2 border-[var(--ink)] bg-[var(--card)] text-[var(--ink)] shadow-2xl sm:rounded-[8px_32px_8px_32px] md:flex-row"
      >
        {/* Brand side, shown from tablets up */}
        <aside
          className="relative hidden flex-col justify-between gap-10 overflow-hidden bg-[#0b6b3a] p-10 text-white md:flex md:w-[45%] md:shrink-0"
          style={{ backgroundImage: 'radial-gradient(circle, transparent 9px, rgba(255,255,255,.10) 10px, rgba(255,255,255,.10) 12px, transparent 13px)', backgroundSize: '46px 46px' }}
        >
          <div aria-hidden="true" className="absolute inset-x-0 top-0 flex h-1.5">
            <i className="flex-1 bg-[#3fb37a]" /><i className="flex-1 bg-[#f2b705]" /><i className="flex-1 bg-[#cf3b2f]" />
          </div>
          <div className="relative">
            <span className="grid size-14 place-items-center rounded-2xl bg-white"><Logo size={36} /></span>
            <p className="m-0 mt-8 text-4xl font-extrabold leading-tight [font-family:var(--hd)]">Your practice, saved.</p>
            <p className="m-0 mt-3 text-white/80">A free account keeps every score, so you always know what to study next.</p>
          </div>
          <ul className="relative m-0 grid list-none gap-5 p-0 [@media(max-height:640px)]:hidden">
            {BENEFITS.map(({ Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15"><Icon aria-hidden="true" className="size-5" /></span>
                <span><strong className="block">{title}</strong><span className="text-sm text-white/75">{text}</span></span>
              </li>
            ))}
          </ul>
        </aside>

        {/* Form side: the fields scroll if the screen is short, the button below them never does */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-5 sm:px-10 sm:pt-8">
            <div className="mb-5 flex items-center justify-between">
              <span className="flex items-center gap-2 font-extrabold md:hidden"><Logo size={30} />Exam Prep Buddy</span>
              <button type="button" onClick={onClose} aria-label="Close" className="ml-auto grid size-10 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--line)] hover:text-[var(--ink)]">
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <div role="tablist" aria-label="Account" className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-[var(--line)] p-1">
              {TABS.map(({ id, label }) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => switchTab(id)}
                  className={`h-10 rounded-full text-sm font-bold transition ${tab === id ? 'bg-[var(--ink)] text-[var(--paper)] shadow' : 'text-[var(--mute)] hover:text-[var(--ink)]'}`}>
                  {label}
                </button>
              ))}
            </div>

            <h2 id={`${uid}-title`} className="text-3xl font-extrabold">{signingUp ? 'Create your account' : 'Welcome back'}</h2>
            <p className="m-0 mb-5 mt-1 text-[var(--mute)]">{signingUp ? 'Free, and it only takes a minute.' : 'Sign in to see your saved progress.'}</p>

            {!configured && (
              <p className="m-0 mb-5 flex gap-2 rounded-xl bg-[color-mix(in_srgb,var(--gold)_22%,var(--card))] p-3 text-sm font-semibold">
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                Sign-in is not set up yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.
              </p>
            )}

            <div className="grid gap-5 pb-5">
              {signingUp && (
                <div>
                  <label htmlFor={`${uid}-name`} className={labelClass}>Full name <span className="font-medium text-[var(--mute)]">(optional)</span></label>
                  <div className="relative">
                    <User aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[var(--mute)]" />
                    <input id={`${uid}-name`} className={iconInputClass} type="text" maxLength={80} autoComplete="name" placeholder="Your name" value={fullName} onChange={e => setFullName(e.target.value)} />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor={`${uid}-email`} className={labelClass}>Email</label>
                <div className="relative">
                  <Mail aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[var(--mute)]" />
                  <input id={`${uid}-email`} ref={emailRef} className={iconInputClass} type="email" required maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
                </div>
              </div>

              <div>
                <label htmlFor={`${uid}-password`} className={labelClass}>Password</label>
                <div className="relative">
                  <Lock aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[var(--mute)]" />
                  <input id={`${uid}-password`} className={`${iconInputClass} pr-12`} type={showPassword ? 'text' : 'password'} required minLength={8} maxLength={72}
                    autoComplete={signingUp ? 'new-password' : 'current-password'} placeholder={signingUp ? 'Create a password' : 'Your password'} value={password} onChange={e => setPassword(e.target.value)} />
                  <button type="button" onClick={() => setShowPassword(s => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-[var(--mute)] transition hover:text-[var(--ink)]">
                    {showPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                  </button>
                </div>
                {signingUp && (
                  <p className={`m-0 mt-2 flex items-center gap-1.5 text-xs font-semibold transition-colors ${longEnough ? 'text-[var(--ok)]' : 'text-[var(--mute)]'}`}>
                    <Check aria-hidden="true" className="size-3.5" />At least 8 characters
                  </p>
                )}
              </div>

              <div aria-live="polite">
                {error && (
                  <p role="alert" className="m-0 flex gap-2 rounded-xl bg-[color-mix(in_srgb,var(--no)_12%,var(--card))] p-3 text-sm font-semibold text-[var(--no)]">
                    <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{error}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-[var(--line)] bg-[var(--card)] px-6 pb-5 pt-4 sm:px-10">
            <button type="submit" disabled={busy || !configured || wait > 0}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--green)] px-6 text-base font-bold text-[var(--paper)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
              {busy && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
              {wait > 0 ? `Try again in ${wait}s` : signingUp ? 'Sign up' : 'Sign in'}
            </button>
            <p className="m-0 mt-3 text-center text-sm text-[var(--mute)]">
              {signingUp ? 'Already have an account?' : 'New to Exam Prep Buddy?'}{' '}
              <button type="button" onClick={() => switchTab(signingUp ? 'signin' : 'signup')} className="font-bold text-[var(--green)] underline underline-offset-4">
                {signingUp ? 'Sign in' : 'Sign up'}
              </button>
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
