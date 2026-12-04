import { useEffect, useId, useRef, useState } from 'react'
import { CalendarDays, CircleAlert, CircleCheck, ListChecks, LoaderCircle, LogOut, TrendingUp, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { inputClass, labelClass } from './formStyles'

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'
const formatMonth = value => {
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? new Date(ms).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '–'
}

/** The student's profile: their details, a few numbers from their practice, an editable name, and Sign out. */
export default function ProfileModal({ open, onClose, user, stats, onViewProgress, onSignOut }) {
  const uid = useId()
  const dialogRef = useRef(null)
  const nameRef = useRef(null)
  const [name, setName] = useState(user.user_metadata?.full_name || '')
  const [savedName, setSavedName] = useState(user.user_metadata?.full_name || '')
  const [since, setSince] = useState(user.created_at)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null) // { ok: boolean, text: string }

  // Open: stop the page behind from scrolling and focus the name field. Close: give focus back.
  useEffect(() => {
    if (!open) return
    setMessage(null)
    const previous = document.activeElement
    const scroll = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = setTimeout(() => nameRef.current?.focus(), 30)
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { clearTimeout(timer); window.removeEventListener('keydown', onKey); document.body.style.overflow = scroll; previous?.focus?.() }
  }, [open, onClose])

  // Load the saved name and sign-up date from the student's own profile row.
  useEffect(() => {
    if (!open || !supabase) return
    let cancelled = false
    supabase.from('profiles').select('full_name, created_at').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (cancelled || !data) return
      setName(data.full_name || '')
      setSavedName(data.full_name || '')
      if (data.created_at) setSince(data.created_at)
    })
    return () => { cancelled = true }
  }, [open, user.id])

  if (!open) return null

  const trapTab = e => {
    if (e.key !== 'Tab' || !dialogRef.current) return
    const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null)
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  const save = async e => {
    e.preventDefault()
    if (saving || !supabase) return
    const clean = name.trim().slice(0, 80)
    setSaving(true)
    setMessage(null)
    const { error } = await supabase.from('profiles').update({ full_name: clean || null }).eq('id', user.id)
    setSaving(false)
    if (error) return setMessage({ ok: false, text: 'Could not save your name. Please try again.' })
    setName(clean)
    setSavedName(clean)
    setMessage({ ok: true, text: 'Your name has been saved.' })
  }

  const email = user.email || ''
  const shownName = savedName || email.split('@')[0] || 'Student'
  const tiles = [
    { Icon: CalendarDays, label: 'Member since', value: formatMonth(since) },
    { Icon: ListChecks, label: 'Quizzes completed', value: stats.quizzes },
    { Icon: TrendingUp, label: 'Average score', value: stats.average === null ? '–' : `${stats.average}%` },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-6" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`} onKeyDown={trapTab}
        className="auth-panel flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border-2 border-[var(--ink)] bg-[var(--card)] text-[var(--ink)] shadow-2xl sm:rounded-[8px_32px_8px_32px]">
        <div aria-hidden="true" className="flex h-1.5 shrink-0"><i className="flex-1 bg-[#0b6b3a]" /><i className="flex-1 bg-[#f2b705]" /><i className="flex-1 bg-[#cf3b2f]" /></div>
        <div className="overflow-y-auto p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-3xl font-extrabold uppercase text-[var(--paper)] [font-family:var(--hd)]">{shownName[0]}</span>
            <div className="min-w-0 flex-1 pt-1">
              <h2 id={`${uid}-title`} className="truncate text-2xl font-extrabold">{shownName}</h2>
              <p className="m-0 truncate text-sm text-[var(--mute)]">{email}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--line)] hover:text-[var(--ink)]">
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3">
            {tiles.map(({ Icon, label, value }) => (
              <div key={label} className="rounded-2xl border-2 border-[var(--line)] p-3 text-center">
                <Icon aria-hidden="true" className="mx-auto size-4 text-[var(--mute)]" />
                <p className="m-0 mt-1 text-xl font-extrabold leading-tight [font-family:var(--hd)]">{value}</p>
                <p className="m-0 text-[11px] font-semibold leading-tight text-[var(--mute)]">{label}</p>
              </div>
            ))}
          </div>

          <form onSubmit={save} className="mt-6 grid gap-3">
            <div>
              <label htmlFor={`${uid}-name`} className={labelClass}>Your name</label>
              <input id={`${uid}-name`} ref={nameRef} className={`${inputClass}`} type="text" maxLength={80} autoComplete="name" placeholder="Add your name" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div aria-live="polite">
              {message && (
                <p role={message.ok ? 'status' : 'alert'} className={`m-0 flex gap-2 rounded-xl p-3 text-sm font-semibold ${message.ok ? 'bg-[color-mix(in_srgb,var(--ok)_14%,var(--card))] text-[var(--ok)]' : 'bg-[color-mix(in_srgb,var(--no)_12%,var(--card))] text-[var(--no)]'}`}>
                  {message.ok ? <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}{message.text}
                </p>
              )}
            </div>
            <button type="submit" disabled={saving || name.trim() === savedName}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--green)] px-6 text-base font-bold text-[var(--paper)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
              {saving && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Save name
            </button>
          </form>

          <div className="mt-5 grid gap-3 border-t border-[var(--line)] pt-5 sm:grid-cols-2">
            <button type="button" onClick={onViewProgress} className="inline-flex h-12 items-center justify-center rounded-xl border-2 border-[var(--ink)] px-4 font-bold text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)]">View my progress</button>
            <button type="button" onClick={onSignOut} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-[var(--no)] px-4 font-bold text-[var(--no)] transition hover:bg-[var(--no)] hover:text-white">
              <LogOut aria-hidden="true" className="size-4" />Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
