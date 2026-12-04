import { LogOut } from 'lucide-react'

/** Account area of the header: Sign in and Sign up for visitors, a small avatar and Sign out for students. */
export default function HeaderAccount({ user, loading, onSignIn, onSignUp, onSignOut, onOpenProfile }) {
  if (loading) return <div aria-hidden="true" className="h-10 w-28" />

  if (user) {
    return (
      <div className="flex items-center gap-2">
        <button type="button" onClick={onOpenProfile} aria-haspopup="dialog" aria-label="Open your profile" title={user.email}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border-2 border-[var(--ink)] py-0.5 pl-0.5 pr-4 text-sm font-bold text-[var(--ink)] transition hover:bg-[var(--line)] max-[420px]:pr-0.5">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-[var(--ink)] text-sm font-extrabold uppercase text-[var(--paper)]">{(user.email || '?')[0]}</span>
          <span className="max-[420px]:hidden">Profile</span>
        </button>
        <button type="button" onClick={onSignOut} aria-label="Sign out" className="grid size-10 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--line)] hover:text-[var(--ink)]">
          <LogOut aria-hidden="true" className="size-5" />
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={onSignIn} className="inline-flex min-h-10 items-center rounded-full border-2 border-[var(--ink)] px-4 text-sm font-bold text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)]">
        Sign in
      </button>
      <button type="button" onClick={onSignUp} className="inline-flex min-h-10 items-center rounded-full border-2 border-[var(--green)] bg-[var(--green)] px-4 text-sm font-bold text-[var(--paper)] transition hover:brightness-110">
        Sign up
      </button>
    </div>
  )
}
