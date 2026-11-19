import { supabase } from './supabase'
import bank from '../data/bank.json'

const KEY = 'epb-history-v1'
const MAX = 2000
const MIN_TIME = Date.UTC(2020, 0, 1)

export const uuid = () =>
  globalThis.crypto?.randomUUID?.() ??
  ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16))

/**
 * Check one result and return a safe copy, or null. Used for everything read from localStorage or the server,
 * so edited or corrupted data can never crash the app or reach the database in a bad shape.
 */
export function clean(e) {
  if (!e || typeof e !== 'object') return null
  const subject = bank.subjects.find(s => s.id === e.s)
  if (!subject || !subject.topics.some(t => t.id === e.tid)) return null
  const score = Number(e.score)
  const total = Number(e.total)
  const t = Number(e.t)
  if (!Number.isInteger(score) || !Number.isInteger(total) || total < 1 || total > 100 || score < 0 || score > total) return null
  return {
    id: typeof e.id === 'string' && /^[0-9a-f-]{36}$/i.test(e.id) ? e.id : uuid(),
    t: Number.isFinite(t) && t >= MIN_TIME && t <= Date.now() + 86400000 ? t : Date.now(),
    s: e.s,
    tid: e.tid,
    score,
    total,
    uid: typeof e.uid === 'string' ? e.uid : null,
  }
}

export const saveLocal = list => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))) } catch { /* storage full or blocked */ } }

export const loadLocal = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    const list = Array.isArray(raw) ? raw.map(clean).filter(Boolean).slice(-MAX) : []
    saveLocal(list)
    return list
  } catch { return [] }
}

/** Read the signed-in student's saved results. Row-level security also limits this to their own rows. */
export async function fetchCloud(userId) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('quiz_results')
    .select('client_id, subject, topic, score, total, taken_at, user_id')
    .eq('user_id', userId)
    .order('taken_at', { ascending: true })
    .limit(MAX)
  if (error) throw error
  return data.map(r => clean({ id: r.client_id, t: Date.parse(r.taken_at), s: r.subject, tid: r.topic, score: r.score, total: r.total, uid: r.user_id })).filter(Boolean)
}

/** Save results. Sending the same result twice is harmless: the database ignores duplicates. */
export async function uploadCloud(userId, entries) {
  if (!supabase || !entries.length) return
  const rows = entries.map(e => ({ user_id: userId, client_id: e.id, subject: e.s, topic: e.tid, score: e.score, total: e.total, taken_at: new Date(e.t).toISOString() }))
  for (let i = 0; i < rows.length; i += 100) {
    const { error } = await supabase.from('quiz_results').upsert(rows.slice(i, i + 100), { onConflict: 'user_id,client_id', ignoreDuplicates: true })
    if (error) throw error
  }
}
