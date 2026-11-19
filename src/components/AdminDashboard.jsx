import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, CircleAlert, LoaderCircle, RefreshCw, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'

const PAGE_SIZE = 25
const WEEK = 7 * 24 * 60 * 60 * 1000

const SORTS = {
  newest: { label: 'Newest sign-ups first', fn: (a, b) => b.created - a.created },
  oldest: { label: 'Oldest sign-ups first', fn: (a, b) => a.created - b.created },
  quizzes: { label: 'Most quizzes completed', fn: (a, b) => b.quizzes - a.quizzes },
  average: { label: 'Highest average score', fn: (a, b) => (b.average ?? -1) - (a.average ?? -1) },
}

const formatDate = ms => (Number.isFinite(ms) ? new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Unknown')

// Turn a database row into a plain, predictable object.
const toRow = r => ({
  id: String(r.id),
  email: String(r.email || ''),
  name: String(r.full_name || ''),
  created: Date.parse(r.created_at),
  quizzes: Number(r.quizzes_completed) || 0,
  average: r.average_score === null || r.average_score === undefined ? null : Number(r.average_score),
})

const inputClass = 'rounded-lg border-2 border-[var(--line)] bg-[var(--paper)] px-3 py-2.5 font-medium text-[var(--ink)] outline-none transition focus:border-[var(--ink)]'

export default function AdminDashboard() {
  const [rows, setRows] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(0)

  const load = useCallback(async () => {
    setStatus('loading')
    const { data, error } = await supabase.rpc('admin_user_stats')
    if (error || !Array.isArray(data)) return setStatus('error')
    setRows(data.map(toRow))
    setStatus('ready')
  }, [])

  useEffect(() => { load() }, [load])

  const q = query.trim().toLowerCase()
  const filtered = rows.filter(r => !q || r.email.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)).sort(SORTS[sort].fn)
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const visible = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  const cards = [
    ['Registered users', rows.length],
    ['Joined in the last 7 days', rows.filter(r => r.created > Date.now() - WEEK).length],
    ['Quizzes completed', rows.reduce((n, r) => n + r.quizzes, 0)],
  ]

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold">Users</h1>
          <p className="text-[var(--mute)]">Everyone who has signed up, newest first by default.</p>
        </div>
        <button type="button" onClick={load} disabled={status === 'loading'} className="inline-flex min-h-10 items-center gap-2 rounded-full border-2 border-[var(--ink)] px-4 text-sm font-bold text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)] disabled:opacity-50">
          <RefreshCw aria-hidden="true" className={`size-4 ${status === 'loading' ? 'animate-spin' : ''}`} />Refresh
        </button>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-[6px_22px_6px_22px] border-2 border-[var(--ink)] bg-[var(--card)] p-5">
            <p className="text-4xl font-extrabold leading-none">{status === 'ready' ? value : '–'}</p>
            <p className="mt-2 text-sm font-semibold text-[var(--mute)]">{label}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <label htmlFor="admin-search" className="sr-only">Search by email or name</label>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--mute)]" />
          <input id="admin-search" type="search" placeholder="Search by email or name" value={query} onChange={e => { setQuery(e.target.value); setPage(0) }} className={`${inputClass} w-full pl-10`} />
        </div>
        <div>
          <label htmlFor="admin-sort" className="sr-only">Sort users</label>
          <select id="admin-sort" value={sort} onChange={e => { setSort(e.target.value); setPage(0) }} className={inputClass}>
            {Object.entries(SORTS).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {status === 'error' && (
        <p role="alert" className="mb-4 flex gap-2 rounded-lg bg-[color-mix(in_srgb,var(--no)_12%,var(--card))] p-3 text-sm font-semibold text-[var(--no)]">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />Could not load users. Check that the admin SQL has been run and try again.
        </p>
      )}

      <div className="overflow-x-auto rounded-[6px_22px_6px_22px] border-2 border-[var(--ink)] bg-[var(--card)]">
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">Registered users</caption>
          <thead className="bg-[var(--line)] text-xs uppercase tracking-wide text-[var(--mute)]">
            <tr>
              <th scope="col" className="px-4 py-3 font-bold">Email</th>
              <th scope="col" className="px-4 py-3 font-bold">Signed up</th>
              <th scope="col" className="px-4 py-3 text-right font-bold">Quizzes completed</th>
              <th scope="col" className="px-4 py-3 text-right font-bold">Average score</th>
            </tr>
          </thead>
          <tbody>
            {status === 'loading' && (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-[var(--mute)]"><LoaderCircle aria-hidden="true" className="mx-auto mb-2 size-6 animate-spin" />Loading users...</td></tr>
            )}
            {status === 'ready' && visible.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-[var(--mute)]">{rows.length ? 'No users match your search.' : 'No one has signed up yet.'}</td></tr>
            )}
            {status === 'ready' && visible.map(r => (
              <tr key={r.id} className="border-t border-[var(--line)]">
                <td className="px-4 py-3">
                  <span className="font-semibold">{r.email || 'No email'}</span>
                  {r.name && <span className="block text-xs text-[var(--mute)]">{r.name}</span>}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-[var(--mute)]">{formatDate(r.created)}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{r.quizzes}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{r.average === null ? '–' : `${r.average}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {status === 'ready' && filtered.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--mute)]">
          <p>Showing {current * PAGE_SIZE + 1} to {current * PAGE_SIZE + visible.length} of {filtered.length}</p>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous page" disabled={current === 0} onClick={() => setPage(current - 1)} className="grid size-10 place-items-center rounded-full border-2 border-[var(--ink)] text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)] disabled:opacity-40"><ChevronLeft aria-hidden="true" className="size-4" /></button>
            <span className="font-semibold text-[var(--ink)]">Page {current + 1} of {pages}</span>
            <button type="button" aria-label="Next page" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="grid size-10 place-items-center rounded-full border-2 border-[var(--ink)] text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)] disabled:opacity-40"><ChevronRight aria-hidden="true" className="size-4" /></button>
          </div>
        </div>
      )}
    </section>
  )
}
