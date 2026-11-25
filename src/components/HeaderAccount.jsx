import { LogOut } from 'lucide-react'

/** Account area of the header: Sign in and Sign up for visitors, a small avatar and Sign out for students. */
export default function HeaderAccount({ user, loading, onSignIn, onSignUp, onSignOut }) {
  if (loading) return <div aria-hidden="true" className="h-10 w-28" />

  if (user) {
    return (
      <div className="flex items-center gap-2">
        <span aria-hidden="true" title={user.email} className="grid size-9 place-items-center rounded-full bg-[var(--ink)] text-sm font-extrabold uppercase text-[var(--paper)]">
          {(user.email || '?')[0]}
        </span>
        <button type="button" onClick={onSignOut} aria-label="Sign out" className="inline-flex min-h-10 items-center gap-2 rounded-full border-2 border-[var(--ink)] px-3 text-sm font-bold text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)] sm:px-4">
          <LogOut aria-hidden="true" className="size-4" />
          <span className="max-[420px]:hidden">Sign out</span>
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
