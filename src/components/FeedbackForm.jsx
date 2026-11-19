import { useEffect, useId, useState } from 'react'
import { ChevronDown, CircleAlert, CircleCheck, LoaderCircle, Send } from 'lucide-react'

const CATEGORIES = ['Question error', 'Wrong answer or explanation', 'General feedback', 'Suggestion', 'Bug or problem']
const MAX_MESSAGE = 2000

const inputClass =
  'w-full rounded-lg border-2 border-[var(--line)] bg-[var(--paper)] px-3 py-3 font-medium text-[var(--ink)] outline-none transition focus:border-[var(--ink)]'
const labelClass = 'mb-1 block text-sm font-bold'
const optional = <span className="font-medium text-[var(--mute)]"> (optional)</span>

export default function FeedbackForm({ prefillEmail = '' }) {
  const uid = useId()
  const [status, setStatus] = useState('idle') // idle | loading | success | error
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', email: prefillEmail, category: CATEGORIES[0], where: '', message: '', website: '' })
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  useEffect(() => {
    if (prefillEmail) setForm(f => (f.email ? f : { ...f, email: prefillEmail }))
  }, [prefillEmail])

  const submit = async e => {
    e.preventDefault()
    if (status === 'loading') return
    if (form.message.trim().length < 10) {
      setError('Please write at least 10 characters so we can understand your message.')
      setStatus('error')
      return
    }
    setStatus('loading')
    setError('')
    try {
      const res = await fetch('/api/send-feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (res.ok) {
        setForm(f => ({ ...f, where: '', message: '', website: '' }))
        setStatus('success')
        return
      }
      const data = await res.json().catch(() => ({}))
      setError(res.status === 429 ? 'You have sent several messages already. Please try again in a few minutes.' : data.error || 'Something went wrong. Please try again.')
    } catch {
      setError('Could not reach the server. Check your internet connection and try again.')
    }
    setStatus('error')
  }

  return (
    <section aria-labelledby={`${uid}-title`} className="rounded-[6px_22px_6px_22px] border-2 border-[var(--ink)] bg-[var(--card)] p-6 sm:p-8">
      <h3 id={`${uid}-title`} className="text-2xl">Send feedback</h3>
      <p className="mb-5 mt-1 text-[var(--mute)]">Found a mistake in a question or have an idea? Tell us and we will read it.</p>

      {status === 'success' ? (
        <div role="status" className="grid gap-4">
          <p className="flex gap-2 rounded-lg bg-[color-mix(in_srgb,var(--ok)_14%,var(--card))] p-4 font-semibold text-[var(--ok)]">
            <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            Thank you! Your message has been sent.
          </p>
          <button type="button" onClick={() => setStatus('idle')} className="inline-flex min-h-11 w-fit items-center rounded-lg border-2 border-[var(--ink)] px-4 font-bold text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)]">
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <div>
            <label htmlFor={`${uid}-category`} className={labelClass}>Category</label>
            <div className="relative">
              <select id={`${uid}-category`} className={`${inputClass} appearance-none pr-10`} value={form.category} onChange={set('category')}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[var(--mute)]" />
            </div>
          </div>

          <div>
            <label htmlFor={`${uid}-where`} className={labelClass}>Which question or page?{optional}</label>
            <input id={`${uid}-where`} className={inputClass} type="text" maxLength={120} placeholder="For example: Physics, Waves, question 4" value={form.where} onChange={set('where')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-name`} className={labelClass}>Your name{optional}</label>
              <input id={`${uid}-name`} className={inputClass} type="text" maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} />
            </div>
            <div>
              <label htmlFor={`${uid}-email`} className={labelClass}>Email, if you want a reply{optional}</label>
              <input id={`${uid}-email`} className={inputClass} type="email" maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false} value={form.email} onChange={set('email')} />
            </div>
          </div>

          <div>
            <label htmlFor={`${uid}-message`} className={labelClass}>Message</label>
            <textarea id={`${uid}-message`} className={`${inputClass} min-h-32 resize-y`} required minLength={10} maxLength={MAX_MESSAGE} rows={5} value={form.message} onChange={set('message')} />
            <p className="mt-1 text-right text-xs text-[var(--mute)]">{form.message.length}/{MAX_MESSAGE}</p>
          </div>

          {/* Hidden field. Real students never see or fill it; bots often do. */}
          <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden opacity-0">
            <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></label>
          </div>

          <div aria-live="polite">
            {status === 'error' && error && (
              <p role="alert" className="flex gap-2 rounded-lg bg-[color-mix(in_srgb,var(--no)_12%,var(--card))] p-3 text-sm font-semibold text-[var(--no)]">
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{error}
              </p>
            )}
          </div>

          <button type="submit" disabled={status === 'loading'}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--green)] px-6 font-bold text-[var(--paper)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 sm:w-fit">
            {status === 'loading' ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Send aria-hidden="true" className="size-4" />}
            {status === 'loading' ? 'Sending...' : 'Send feedback'}
          </button>
        </form>
      )}
    </section>
  )
}
