// Vercel serverless function: POST /api/send-feedback
// The Resend key is read from the server environment only. It is never sent to the browser.
import { Resend } from 'resend'

const CATEGORIES = ['Question error', 'Wrong answer or explanation', 'General feedback', 'Suggestion', 'Bug or problem']
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 5
const hits = new Map() // Best effort only: Vercel can start a fresh instance at any time. Add a Firewall rate limit too.

// Trim, cap the length and strip control characters (new lines and tabs are kept).
const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max) : '')

function limited(ip) {
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > MAX_PER_WINDOW
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  // Only accept requests that come from this site's own pages.
  const origin = req.headers.origin
  if (origin) {
    try { if (new URL(origin).host !== req.headers.host) return res.status(403).json({ error: 'Not allowed.' }) }
    catch { return res.status(403).json({ error: 'Not allowed.' }) }
  }
  if (!String(req.headers['content-type'] || '').includes('application/json')) return res.status(415).json({ error: 'Unsupported request.' })

  const { RESEND_API_KEY, FEEDBACK_TO_EMAIL, FEEDBACK_FROM_EMAIL } = process.env
  if (!RESEND_API_KEY || !FEEDBACK_TO_EMAIL) {
    console.error('Feedback email is not configured: set RESEND_API_KEY and FEEDBACK_TO_EMAIL')
    return res.status(500).json({ error: 'Feedback is not available right now.' })
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {}
  if (clean(body.website, 100)) return res.status(200).json({ ok: true }) // Hidden field that only bots fill in.

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown'
  if (limited(ip)) return res.status(429).json({ error: 'Too many messages. Please try again later.' })

  const name = clean(body.name, 80)
  const email = clean(body.email, 254).toLowerCase()
  const category = clean(body.category, 60)
  const where = clean(body.where, 120)
  const message = clean(body.message, 2000)

  if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Please choose a category.' })
  if (message.length < 10) return res.status(400).json({ error: 'Please write at least 10 characters.' })
  if (email && !EMAIL.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' })

  const text = [
    `Category: ${category}`,
    `From: ${name || 'Not given'}${email ? ` <${email}>` : ''}`,
    where ? `Where: ${where}` : null,
    '',
    message,
    '',
    '-- Sent from the Exam Prep Buddy Help page',
  ].filter(line => line !== null).join('\n')

  try {
    const resend = new Resend(RESEND_API_KEY)
    const { error } = await resend.emails.send({
      from: FEEDBACK_FROM_EMAIL || 'Exam Prep Buddy <onboarding@resend.dev>',
      to: [FEEDBACK_TO_EMAIL],
      replyTo: email || undefined,
      subject: `[Exam Prep Buddy] ${category}`,
      text, // Plain text only, so nothing a student types can be treated as HTML.
    })
    if (error) throw new Error(error.message || 'Resend error')
  } catch (err) {
    console.error('Feedback email failed:', err?.message || 'unknown error')
    return res.status(502).json({ error: 'Could not send your message. Please try again later.' })
  }

  return res.status(200).json({ ok: true })
}
