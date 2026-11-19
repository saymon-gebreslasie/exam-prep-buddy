import { useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { supabase } from '../lib/supabase'

const goHome = () => window.location.replace('/')

/**
 * Shows its children only to an admin. Everyone else is sent to the home page without any message.
 * The database makes the real decision (is_admin() and the admin-only functions), so this only controls what is shown.
 */
export default function AdminRoute({ children }) {
  const { user, loading } = useAuth()
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    if (loading) return
    if (!user || !supabase) return goHome()
    let cancelled = false
    supabase.rpc('is_admin').then(({ data, error }) => {
      if (cancelled) return
      if (error || data !== true) goHome()
      else setAllowed(true)
    })
    return () => { cancelled = true }
  }, [user, loading])

  if (!allowed) {
    return (
      <div className="grid min-h-screen place-items-center" role="status" aria-label="Checking access">
        <LoaderCircle aria-hidden="true" className="size-8 animate-spin text-[var(--mute)]" />
      </div>
    )
  }
  return children
}
