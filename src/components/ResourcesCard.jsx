import { Download, ExternalLink, FileText, Play } from 'lucide-react'
import resources from '../data/resources.json'

const YOUTUBE_HOSTS = new Set(['www.youtube.com', 'youtube.com', 'm.youtube.com', 'youtu.be'])
const isYouTube = url => {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && YOUTUBE_HOSTS.has(u.hostname)
  } catch { return false }
}

const KIND_LABEL = { video: 'Watch on YouTube', playlist: 'Playlist on YouTube', search: 'Browse playlists on YouTube' }
const buttonBase = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold no-underline transition'

/** Shown after a quiz: the topic's study-notes PDF and any YouTube videos listed in src/data/resources.json. */
export default function ResourcesCard({ topicId, topicName }) {
  const entry = resources[topicId]
  if (!entry) return null
  const notes = entry.notes
  const videos = (entry.videos || []).filter(v => v && v.title && isYouTube(v.url))
  if (!notes && !videos.length) return null

  return (
    <section aria-labelledby="resources-title" className="overflow-hidden rounded-[8px_28px_8px_28px] border-2 border-[var(--ink)] bg-[var(--card)]">
      <div className="border-b-2 border-[var(--ink)] bg-[color-mix(in_srgb,var(--green)_14%,var(--card))] p-5 sm:p-6">
        <h2 id="resources-title" className="text-2xl sm:text-3xl">More resources</h2>
        <p className="m-0 mt-1 text-[var(--mute)]">For more reference on {topicName}, here are some resources to help you keep learning.</p>
      </div>

      <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-2">
        {notes && (
          <div className={`flex flex-col gap-4 rounded-2xl border-2 border-[var(--line)] p-5 ${videos.length ? '' : 'md:col-span-2'}`}>
            <div className="flex items-start gap-4">
              <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--no)_12%,var(--card))] text-[var(--no)]"><FileText className="size-6" /></span>
              <div>
                <h3 className="text-xl">{topicName} study notes</h3>
                <p className="m-0 text-sm text-[var(--mute)]">PDF, {notes.pages} {notes.pages === 1 ? 'page' : 'pages'}, {notes.kb} KB</p>
              </div>
            </div>
            <p className="m-0 text-[var(--mute)]">A short revision summary with the key ideas, worked examples and practice questions.</p>
            <div className="mt-auto flex flex-wrap gap-3">
              <a href={`/notes/${notes.file}`} target="_blank" rel="noopener noreferrer" className={`${buttonBase} bg-[var(--green)] text-[var(--paper)] hover:brightness-110`}>
                Open PDF<ExternalLink aria-hidden="true" className="size-4" /><span className="sr-only"> (opens in a new tab)</span>
              </a>
              <a href={`/notes/${notes.file}`} download className={`${buttonBase} border-2 border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)]`}>
                <Download aria-hidden="true" className="size-4" />Download
              </a>
            </div>
          </div>
        )}

        {videos.length > 0 && (
          <div className={notes ? '' : 'md:col-span-2'}>
            <h3 className="mb-3 text-xl">Watch and learn</h3>
            <ul className="m-0 grid list-none gap-3 p-0">
              {videos.map(v => (
                <li key={v.url}>
                  <a href={v.url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 rounded-2xl border-2 border-[var(--line)] p-4 text-[var(--ink)] no-underline transition hover:border-[var(--ink)]">
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--no)] text-white"><Play className="size-4 fill-current" /></span>
                    <span className="min-w-0 flex-1">
                      <strong className="block leading-snug group-hover:underline">{v.title}</strong>
                      {v.channel && <span className="block text-sm font-semibold text-[var(--mute)]">{v.channel}</span>}
                      <span className="block text-sm text-[var(--mute)]">{KIND_LABEL[v.kind] || KIND_LABEL.video}</span>
                    </span>
                    <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-[var(--mute)]" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
