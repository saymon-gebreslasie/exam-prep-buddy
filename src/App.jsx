import { useState, useEffect, useRef } from 'react'
import { TriangleAlert, ArrowLeft, SkipForward } from 'lucide-react'
import AuthModal from './components/AuthModal'
import FeedbackForm from './components/FeedbackForm'
import HeaderAccount from './components/HeaderAccount'
import ProfileModal from './components/ProfileModal'
import ResourcesCard from './components/ResourcesCard'
import Logo from './components/Logo'
import { useAuth } from './auth/AuthContext'
import { loadLocal, saveLocal, fetchCloud, uploadCloud, uuid } from './lib/progress'
import bank from './data/bank.json'

const sub = id => bank.subjects.find(s => s.id === id)
const top = (s, t) => sub(s).topics.find(x => x.id === t) || { name: t }
const qsFor = (s, t) => bank.questions.filter(q => q.subject === s && q.topic === t)
const total = (s, t) => bank.questions.filter(q => q.subject === s && (!t || q.topic === t)).length
const mmss = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
const pct = h => Math.round((h.score / h.total) * 100)
const avg = a => (a.length ? Math.round(a.reduce((n, h) => n + pct(h), 0) / a.length) : null)
const L = ['A', 'B', 'C', 'D']
const NAV = [['home', 'Home'], ['subjects', 'Subjects'], ['progress', 'Progress'], ['help', 'Help']]
const DEMO = bank.questions[0]

const BlankWarning = ({ onStay, onSkip, stayRef }) => (
  <div role="alert" className="blank-warning mb-6 flex flex-col gap-4 rounded-xl border-2 border-[var(--gold)] bg-[color-mix(in_srgb,var(--gold)_22%,var(--card))] p-4 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex items-start gap-3">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-[var(--ink)]" />
      <div>
        <p className="m-0 font-bold">You left this question blank.</p>
        <p className="m-0 text-sm text-[var(--mute)]">Do you want to skip it or answer it now?</p>
      </div>
    </div>
    <div className="flex flex-wrap gap-2">
      <button ref={stayRef} onClick={onStay} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--green)] px-4 font-bold text-[var(--paper)] transition hover:brightness-110">
        <ArrowLeft aria-hidden="true" className="size-4" />Go Back &amp; Answer
      </button>
      <button onClick={onSkip} className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-[var(--ink)] px-4 font-bold text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)]">
        <SkipForward aria-hidden="true" className="size-4" />Skip Anyway
      </button>
    </div>
  </div>
)

const Passage = ({ text }) => <div className="passage">{text.split('\n\n').map((p, i) => (i ? <p key={i}>{p}</p> : <h4 key={i}>{p}</h4>))}</div>

export default function App() {
  const [view, setView] = useState('home')
  const [sid, setSid] = useState(bank.subjects[0].id)
  const [timed, setTimed] = useState(false)
  const [run, setRun] = useState(null)
  const [res, setRes] = useState(null)
  const [local, setLocal] = useState(loadLocal)
  const [cloud, setCloud] = useState([])
  const [sync, setSync] = useState('idle')
  const [demo, setDemo] = useState(null)
  const [warn, setWarn] = useState(null) // index the student tried to move to, or null
  const stayRef = useRef(null)
  const { user, loading: authLoading, signOut } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)
  const [authTab, setAuthTab] = useState('signin')
  const [profileOpen, setProfileOpen] = useState(false)
  const openAuth = tab => { setAuthTab(tab); setAuthOpen(true) }

  // Results come from the student's account when signed in, plus any not yet uploaded from this device.
  // Results saved by a different account on a shared device stay hidden.
  const uid = user ? user.id : null
  const seen = new Set(cloud.map(e => e.id))
  const hist = [...cloud, ...local.filter(e => (!e.uid || e.uid === uid) && !seen.has(e.id))].sort((x, y) => x.t - y.t)

  useEffect(() => {
    if (!uid) { setCloud([]); setSync('idle'); return }
    let cancelled = false
    const run = async () => {
      setSync('syncing')
      try {
        const pending = loadLocal().filter(e => !e.uid || e.uid === uid).map(e => ({ ...e, uid }))
        await uploadCloud(uid, pending)
        const done = new Set(pending.map(e => e.id))
        saveLocal(loadLocal().filter(e => !done.has(e.id)))
        const rows = await fetchCloud(uid)
        if (!cancelled) { setLocal(loadLocal()); setCloud(rows); setSync('idle') }
      } catch { if (!cancelled) setSync('error') }
    }
    run()
    window.addEventListener('online', run)
    return () => { cancelled = true; window.removeEventListener('online', run) }
  }, [uid])

  const saveEntry = entry => {
    const next = [...loadLocal(), entry]
    saveLocal(next); setLocal(next)
    if (!uid) return
    setSync('syncing')
    uploadCloud(uid, [entry])
      .then(() => {
        saveLocal(loadLocal().filter(e => e.id !== entry.id))
        setLocal(l => l.filter(e => e.id !== entry.id))
        setCloud(c => [...c, entry])
        setSync('idle')
      })
      .catch(() => setSync('error'))
  }
  const optsRef = useRef(null)
  const go = v => { setView(v); window.scrollTo(0, 0) }

  const start = (s, t) => {
    const qs = qsFor(s, t).map(q => { const o = q.options.map((_, i) => i).sort(() => Math.random() - 0.5); return { ...q, options: o.map(i => q.options[i]), correctIndex: o.indexOf(q.correctIndex) } })
    if (!qs.length) return
    setRun({ sid: s, tid: t, qs, ans: qs.map(() => null), i: 0, skipped: [], left: timed ? 900 : null })
    setWarn(null)
    go('quiz')
  }
  const submit = r => {
    const score = r.qs.reduce((n, q, k) => n + (r.ans[k] === q.correctIndex ? 1 : 0), 0)
    saveEntry({ id: uuid(), t: Date.now(), s: r.sid, tid: r.tid, score, total: r.qs.length, uid })
    setWarn(null); setRes({ ...r, score, k: 0 }); go('results')
  }
  const pick = k => { setWarn(null); setRun(r => ({ ...r, ans: r.ans.map((a, j) => (j === r.i ? k : a)) })) }
  const goTo = k => { setWarn(null); setRun(r => ({ ...r, i: k })) }
  const tryGo = k => {
    if (k === run.i) return
    if (run.ans[run.i] === null && !run.skipped.includes(run.i)) setWarn(k)
    else goTo(k)
  }
  const skipAnyway = () => { const to = warn; setWarn(null); setRun(r => ({ ...r, i: to, skipped: [...r.skipped, r.i] })) }
  const stay = () => { setWarn(null); optsRef.current?.querySelector('button')?.focus() }
  useEffect(() => { if (warn !== null) stayRef.current?.focus({ preventScroll: true }) }, [warn])
  useEffect(() => {
    if (warn === null) return
    const onKey = e => { if (e.key === 'Escape') stay() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [warn])

  const ticking = view === 'quiz' && run && run.left !== null
  useEffect(() => {
    if (!ticking) return
    const id = setInterval(() => setRun(r => (r && r.left > 0 ? { ...r, left: r.left - 1 } : r)), 1000)
    return () => clearInterval(id)
  }, [ticking])
  useEffect(() => { if (ticking && run.left === 0) submit(run) }, [run && run.left])

  const cur = view === 'quiz' || view === 'results' ? 'subjects' : view
  const tabs = cls => NAV.map(([v, l]) => <button key={v} className={cur === v ? 'on' : ''} onClick={() => go(v)}>{l}</button>)

  const home = (
    <>
      <section className="hero wrap">
        <div>
          <h1>Practise smarter for your Grade 12 exams.</h1>
          <p className="lede">Questions sorted by subject and topic, marked the moment you answer, with a clear explanation for every one. Made to work on your phone.</p>
          <div className="row">
            <button className="btn" onClick={() => go('subjects')}>Start Practising</button>
            <button className="btn ghost" onClick={() => go('progress')}>See my progress</button>
          </div>
        </div>
        <div className="sheet">
          <Logo size={30} className="stamp" />
          <p className="tiny">Try one now: {sub(DEMO.subject).name}, {top(DEMO.subject, DEMO.topic).name}</p>
          <h2>{DEMO.question}</h2>
          <div className="opts">
            {DEMO.options.map((o, k) => (
              <button key={k} disabled={demo !== null} className={'opt' + (demo !== null ? (k === DEMO.correctIndex ? ' good' : k === demo ? ' bad' : '') : '')} onClick={() => setDemo(k)}>
                <i>{L[k]}</i>{o}
              </button>))}
          </div>
          <p className="verdict" aria-live="polite">
            {demo === null ? 'Tap an answer to see it marked.' : (demo === DEMO.correctIndex ? 'Correct. ' : 'Not quite. ') + DEMO.explanation}
            {demo !== null && <button className="link" onClick={() => setDemo(null)}> Try again</button>}
          </p>
        </div>
      </section>
      <section className="wrap subjects">
        {bank.subjects.map(s => (
          <button key={s.id} className="scard" onClick={() => { setSid(s.id); go('subjects') }}>
            <span className="glyph">{s.glyph}</span>
            <strong>{s.name}</strong>
            <small>{s.topics.length} topics, {total(s.id)} questions</small>
          </button>))}
      </section>
      <section className="wrap benefits">
        {[['Instant marking', 'See your score the moment you submit.'], ['Clear explanations', 'Learn why each answer is right.'], ['Track your progress', 'Find the topics you need to practise.']].map(([t, d]) => (
          <div key={t}><h3>{t}</h3><p>{d}</p></div>))}
      </section>
    </>
  )

  const s = sub(sid)
  const subjects = (
    <section className="wrap page">
      <p className="crumb">Subjects / {s.name}</p>
      <div className="head">
        <h2>Choose a topic</h2>
        <div className="pills">{bank.subjects.map(x => <button key={x.id} className={'pill' + (x.id === sid ? ' on' : '')} onClick={() => setSid(x.id)}>{x.name}</button>)}</div>
      </div>
      <label className="switch"><input type="checkbox" checked={timed} onChange={e => setTimed(e.target.checked)} /><i />Timed mode: exam simulation, 15 minutes</label>
      <div className="topics">
        {s.topics.map(t => { const n = total(s.id, t.id); return (
          <div key={t.id} className="tcard">
            <h3>{t.name}</h3>
            <small>{n ? n + (n === 1 ? ' question' : ' questions') : 'Questions coming soon'}</small>
            <div className="foot"><span className={'tag ' + t.level}>{t.level}</span>
              <button className="btn sm" disabled={!n} onClick={() => start(s.id, t.id)}>Start</button></div>
          </div>) })}
      </div>
    </section>
  )

  const q = run && run.qs[run.i]
  const quiz = run && (
    <section className="wrap page">
      <div className="qtop">
        <p className="crumb">{sub(run.sid).name} / {top(run.sid, run.tid).name}</p>
        <span className="count">Question {run.i + 1} of {run.qs.length}</span>
        <div className="meter"><i style={{ width: ((run.i + 1) / run.qs.length) * 100 + '%' }} /></div>
        {run.left !== null && <span className={'timer' + (run.left < 60 ? ' low' : '')}>{mmss(run.left)}</span>}
      </div>
      <div className="qlayout">
        <div>
          {q.passage && <Passage text={q.passage} />}<h2 className="q">{q.question}</h2>
          <div className="opts" ref={optsRef}>{q.options.map((o, k) => (
            <button key={k} className={'opt' + (run.ans[run.i] === k ? ' sel' : '')} onClick={() => pick(k)}><i>{L[k]}</i>{o}</button>))}</div>
          {warn !== null && <BlankWarning stayRef={stayRef} onStay={stay} onSkip={skipAnyway} />}
          <div className="nav2">
            <button className="btn ghost" disabled={!run.i} onClick={() => goTo(run.i - 1)}>Previous</button>
            {run.i < run.qs.length - 1
              ? <button className="btn" onClick={() => tryGo(run.i + 1)}>Next</button>
              : <button className="btn gold" onClick={() => submit(run)}>Submit quiz</button>}
          </div>
        </div>
        <aside className="side">
          <b>Questions</b>
          <div className="qgrid">{run.qs.map((_, k) => <button key={k} aria-label={'Question ' + (k + 1) + (run.skipped.includes(k) && run.ans[k] === null ? ', skipped' : '')} className={(k === run.i ? 'cur ' : '') + (run.ans[k] !== null ? 'done' : run.skipped.includes(k) ? 'skip' : '')} onClick={() => tryGo(k)}>{k + 1}</button>)}</div>
          <button className="btn gold wide" onClick={() => submit(run)}>Submit quiz</button>
          <small>You can change answers before you submit.</small>
        </aside>
      </div>
    </section>
  )

  const rq = res && res.qs[res.k]
  const p = res ? Math.round((res.score / res.qs.length) * 100) : 0
  const missed = res ? res.qs.map((x, k) => (res.ans[k] === x.correctIndex ? 0 : k + 1)).filter(Boolean) : []
  const results = res && (
    <>
    <section className="wrap page rlayout">
      <div>
        <div className="card center">
          <div className="donut" style={{ '--p': p }}><div className="hole"><b>{res.score}/{res.qs.length}</b><small>{p}%</small></div></div>
          <h2>{p >= 80 ? 'Excellent work' : p >= 50 ? 'Good work' : 'Keep going'}</h2>
          <small>{top(res.sid, res.tid).name}, {sub(res.sid).name}</small>
          <p><span className="ok">{res.score} correct</span> &nbsp; <span className="no">{res.qs.length - res.score} incorrect</span></p>
        </div>
        <div className="card"><h3>What to improve</h3>
          <p>{missed.length ? `Study the explanation for question${missed.length > 1 ? 's' : ''} ${missed.join(', ')}, then practise this topic again.` : 'No mistakes this time. Try a harder topic or switch on timed mode.'}</p></div>
        <button className="btn wide" onClick={() => setRes({ ...res, k: 0 })}>Review every question</button>
        <button className="btn ghost wide" onClick={() => start(res.sid, res.tid)}>Try again</button>
      </div>
      <div>
        <p className="crumb">Answer review: question {res.k + 1} of {res.qs.length}</p>
        {rq.passage && <Passage text={rq.passage} />}<h2 className="q">{rq.question}</h2>
        <div className="opts">{rq.options.map((o, k) => (
          <div key={k} className={'opt ' + (k === rq.correctIndex ? 'good' : k === res.ans[res.k] ? 'bad' : '')}>
            <i>{L[k]}</i>{o}<em>{k === rq.correctIndex ? 'Correct answer' : k === res.ans[res.k] ? 'Your answer' : ''}</em></div>))}</div>
        {res.ans[res.k] === null && <p className="no">You did not answer this question.</p>}
        <div className="expl"><b>Explanation</b><p>{rq.explanation}</p></div>
        <div className="nav2">
          <button className="btn ghost" disabled={!res.k} onClick={() => setRes({ ...res, k: res.k - 1 })}>Previous</button>
          <button className="btn" disabled={res.k === res.qs.length - 1} onClick={() => setRes({ ...res, k: res.k + 1 })}>Next</button>
        </div>
      </div>
    </section>
  <div className="wrap pb-16"><ResourcesCard topicId={res.tid} topicName={top(res.sid, res.tid).name} /></div>
    </>
  )

  const groups = {}
  hist.forEach(h => { (groups[h.s + '|' + h.tid] = groups[h.s + '|' + h.tid] || []).push(h) })
  const weak = Object.entries(groups).map(([k, a]) => ({ s: k.split('|')[0], t: k.split('|')[1], v: avg(a) })).filter(x => x.v < 70).sort((a, b) => a.v - b.v)
  const progress = (
    <section className="wrap page">
      <h2>Your progress</h2>
      <p className="sync-note">{!user ? 'Saved on this device only. Sign in to keep your progress safe.' : sync === 'error' ? 'Could not reach your account. Your results are saved on this device and will upload when you are back online.' : sync === 'syncing' ? 'Syncing your results...' : 'Saved to your account.'}</p>
      <div className="stats">
        {[[hist.length, 'Quizzes completed'], [hist.length ? avg(hist) + '%' : '–', 'Average score'], [hist.reduce((n, h) => n + h.total, 0), 'Questions answered'], [weak.length, 'Topics to improve']].map(([v, l]) => (
          <div key={l} className="card"><b>{v}</b><small>{l}</small></div>))}
      </div>
      <div className="cols">
        <div className="card">
          <h3>Average score by subject</h3>
          {bank.subjects.map(x => { const v = avg(hist.filter(h => h.s === x.id)); return (
            <div key={x.id} className="rowm"><span>{x.name}</span><div className="meter"><i style={{ width: (v || 0) + '%' }} /></div><b>{v === null ? '–' : v + '%'}</b></div>) })}
          <h3 className="gap">Recent quizzes</h3>
          {hist.length ? hist.slice(-5).reverse().map(h => (
            <div key={h.id} className="rowr"><span>{top(h.s, h.tid).name}</span><small>{sub(h.s).name}</small><b>{pct(h)}%</b></div>))
            : <p className="mute">No quizzes yet. Finish one and it will appear here.</p>}
        </div>
        <div className="card">
          <h3>Practise these more</h3>
          {weak.length ? weak.map(w => (
            <div key={w.s + w.t} className="rowm"><span>{top(w.s, w.t).name}</span><div className="meter warn"><i style={{ width: w.v + '%' }} /></div><b>{w.v}%</b></div>))
            : <p className="mute">Nothing flagged yet. Topics scoring under 70% will appear here.</p>}
          {weak[0] && <button className="btn wide" onClick={() => { setSid(weak[0].s); start(weak[0].s, weak[0].t) }}>Practise {top(weak[0].s, weak[0].t).name}</button>}
        </div>
      </div>
    </section>
  )

  const help = (
    <section className="wrap page">
      <div className="aboutlogo"><Logo size={64} /><h2>About and help</h2></div>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="grid gap-4">
          {[['Purpose', 'Exam Prep Buddy is a free practice site for Ethiopian Grade 12 students. Version 1 covers Mathematics, Physics and English.'],
        ['How to use it', 'Choose a subject, pick a topic and answer the questions one at a time. Submit to see your score, then read the explanation for every question. Your progress is saved on this device, and to your account when you are signed in.'],
        ['Where the questions come from', 'Every question is written and checked by hand, with its source recorded against the Grade 12 syllabus.'],
        ['Found a mistake?', 'Use the feedback form. Include the subject, topic and question number so it can be fixed quickly.']].map(([t, d]) => (
        <div key={t} className="card"><h3>{t}</h3><p>{d}</p></div>))}
        </div>
        <FeedbackForm prefillEmail={user ? user.email : ''} />
      </div>
    </section>
  )

  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <button className="brand" onClick={() => go('home')}><Logo size={36} /><span className="max-[420px]:hidden">Exam Prep Buddy</span></button>
          <div className="flex items-center gap-2">
            <nav>{tabs()}</nav>
            <HeaderAccount user={user} loading={authLoading} onSignIn={() => openAuth('signin')} onSignUp={() => openAuth('signup')} onSignOut={signOut} onOpenProfile={() => setProfileOpen(true)} />
          </div>
        </div>
        <div className="flag"><i /><i /><i /></div>
      </header>
      <main>{view === 'home' && home}{view === 'subjects' && subjects}{view === 'quiz' && run && quiz}{view === 'results' && res && results}{view === 'progress' && progress}{view === 'help' && help}</main>
      <footer className="wrap foot2"><Logo size={24} /><span>Exam Prep Buddy. Free practice for Ethiopian Grade 12 students.</span></footer>
      <nav className="dock">{tabs()}</nav>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialTab={authTab} />
      {user && <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} user={user} stats={{ quizzes: hist.length, average: avg(hist) }} onViewProgress={() => { setProfileOpen(false); go('progress') }} onSignOut={() => { setProfileOpen(false); signOut() }} />}
    </>
  )
}
