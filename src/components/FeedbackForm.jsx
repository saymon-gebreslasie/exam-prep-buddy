import { useEffect, useId, useState } from 'react'
import { Bug, CircleAlert, CircleCheck, CircleX, Lightbulb, LoaderCircle, Lock, MessageSquare, Send } from 'lucide-react'
import { fieldBase, inputClass, labelClass } from './formStyles'

// The labels must match the list in api/send-feedback.js.
const CATEGORIES = [
  { label: 'Question error', Icon: CircleAlert, tip: 'Tell us which question has the problem and what looks wrong.' },
  { label: 'Wrong answer or explanation', Icon: CircleX, tip: 'Tell us the question, the answer you expected and why.' },
  { label: 'General feedback', Icon: MessageSquare, tip: 'Tell us anything about how the site works for you.' },
  { label: 'Suggestion', Icon: Lightbulb, tip: 'What would make practising easier or better?' },
  { label: 'Bug or problem', Icon: Bug, tip: 'What happened, and which phone or browser were you using?' },
]
const MAX_MESSAGE = 2000

export default function FeedbackForm({ prefillEmail = '' }) {
  const uid = useId()
  const [status, setStatus] = useState('idle') // idle | loading | success | error
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', email: prefillEmail, category: CATEGORIES[0].label, where: '', message: '', hp: '' })
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))
  const current = CATEGORIES.find(c => c.label === form.category) || CATEGORIES[0]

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
        setForm(f => ({ ...f, where: '', message: '', hp: '' }))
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
    <section aria-labelledby={`${uid}-title`} className="overflow-hidden rounded-[8px_28px_8px_28px] border-2 border-[var(--ink)] bg-[var(--card)]">
      <div className="flex items-center gap-4 border-b-2 border-[var(--ink)] bg-[color-mix(in_srgb,var(--gold)_22%,var(--card))] p-5 sm:p-6">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-[var(--paper)]"><MessageSquare className="size-6" /></span>
        <div>
          <h3 id={`${uid}-title`} className="text-2xl">Send feedback</h3>
          <p className="m-0 text-sm text-[var(--mute)]">Found a mistake or have an idea? We read every message.</p>
        </div>
      </div>

      {status === 'success' ? (
        <div role="status" className="grid justify-items-center gap-4 p-8 text-center sm:p-12">
          <span className="grid size-16 place-items-center rounded-full bg-[color-mix(in_srgb,var(--ok)_16%,var(--card))] text-[var(--ok)]"><CircleCheck aria-hidden="true" className="size-9" /></span>
          <div>
            <p className="m-0 text-2xl font-extrabold [font-family:var(--hd)]">Thank you!</p>
            <p className="m-0 mt-1 text-[var(--mute)]">Your message has been sent. We will look at it soon.</p>
          </div>
          <button type="button" onClick={() => setStatus('idle')} className="inline-flex min-h-11 items-center rounded-full border-2 border-[var(--ink)] px-5 font-bold text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)]">
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-5 p-5 sm:p-6">
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-2 p-0 text-sm font-bold">What is it about?</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map(({ label, Icon }) => (
                <label key={label} className="cursor-pointer">
                  <input type="radio" name="category" value={label} checked={form.category === label} onChange={set('category')} className="peer sr-only" />
                  <span className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-[var(--line)] px-4 text-sm font-bold text-[var(--mute)] transition hover:border-[var(--ink)] peer-checked:border-[var(--ink)] peer-checked:bg-[var(--ink)] peer-checked:text-[var(--paper)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--gold)]">
                    <Icon aria-hidden="true" className="size-4" />{label}
                  </span>
                </label>
              ))}
            </div>
            <p className="m-0 mt-2 text-sm text-[var(--mute)]">{current.tip}</p>
          </fieldset>

          <div>
            <label htmlFor={`${uid}-where`} className={labelClass}>Which question or page? <span className="font-medium text-[var(--mute)]">(optional)</span></label>
            <input id={`${uid}-where`} className={inputClass} type="text" maxLength={120} placeholder="e.g. Physics, Waves, Q4" value={form.where} onChange={set('where')} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-name`} className={labelClass}>Your name <span className="font-medium text-[var(--mute)]">(optional)</span></label>
              <input id={`${uid}-name`} className={inputClass} type="text" maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} />
            </div>
            <div>
              <label htmlFor={`${uid}-email`} className={labelClass}>Email for a reply <span className="font-medium text-[var(--mute)]">(optional)</span></label>
              <input id={`${uid}-email`} className={inputClass} type="email" maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false} value={form.email} onChange={set('email')} />
            </div>
          </div>

          <div>
            <label htmlFor={`${uid}-message`} className={labelClass}>Your message</label>
            <textarea id={`${uid}-message`} className={`${fieldBase} min-h-36 resize-y py-3`} required minLength={10} maxLength={MAX_MESSAGE} rows={5} placeholder="Write your message here" value={form.message} onChange={set('message')} />
            <p className="m-0 mt-1 text-right text-xs text-[var(--mute)]">{form.message.length} / {MAX_MESSAGE}</p>
          </div>

          {/* Hidden field. Real students never see or fill it; bots often do. */}
          <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden opacity-0">
            <label>Leave this field empty<input type="text" name="hp" tabIndex={-1} autoComplete="off" value={form.hp} onChange={set('hp')} /></label>
          </div>

          <div aria-live="polite">
            {status === 'error' && error && (
              <p role="alert" className="flex gap-2 rounded-xl bg-[color-mix(in_srgb,var(--no)_12%,var(--card))] p-3 text-sm font-semibold text-[var(--no)]">
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{error}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="m-0 flex items-center gap-1.5 text-xs text-[var(--mute)]"><Lock aria-hidden="true" className="size-3.5 shrink-0" />Your email is only used to reply to you.</p>
            <button type="submit" disabled={status === 'loading'}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--green)] px-8 text-base font-bold text-[var(--paper)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
              {status === 'loading' ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Send aria-hidden="true" className="size-4" />}
              {status === 'loading' ? 'Sending...' : 'Send feedback'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
