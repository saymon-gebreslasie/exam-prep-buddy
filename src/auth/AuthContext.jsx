import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

const NOT_CONFIGURED = 'Sign-in is not set up yet. Add your Supabase keys to the .env file.'
const AuthContext = createContext(null)

/** Turn a Supabase error into a short message that is safe to show. Raw error text is never displayed. */
function friendly(error) {
  const code = String(error?.code || '')
  const msg = String(error?.message || '').toLowerCase()
  if (code === 'invalid_credentials' || msg.includes('invalid login')) return 'Incorrect email or password.'
  if (code === 'user_already_exists' || msg.includes('already registered')) return 'An account with this email already exists. Try signing in instead.'
  if (code === 'weak_password' || msg.includes('password should')) return 'Choose a stronger password with at least 8 characters.'
  if (code === 'email_address_invalid' || code === 'validation_failed') return 'Please enter a valid email address.'
  if (error?.status === 429 || code.includes('rate_limit')) return 'Too many attempts. Please wait a minute and try again.'
  if (msg.includes('fetch') || msg.includes('network') || error?.status === 0) return 'Could not reach the server. Check your internet connection and try again.'
  return 'Something went wrong. Please try again.'
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(supabase !== null)

  useEffect(() => {
    if (!supabase) return
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) { setSession(data.session); setLoading(false) }
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => { setSession(next); setLoading(false) })
    return () => { active = false; data.subscription.unsubscribe() }
  }, [])

  const value = useMemo(() => ({
    user: session?.user ?? null,
    session,
    loading,
    configured: supabase !== null,
    /** Resolves to { error: string | null }. With email confirmation off, the student is signed in straight away. */
    signUp: async (email, password, fullName) => {
      if (!supabase) return { error: NOT_CONFIGURED }
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName || null } } })
      if (error) return { error: friendly(error) }
      if (!data.session) return { error: 'Your account was created, but you were not signed in automatically. Please use the Sign In tab.' }
      return { error: null }
    },
    signIn: async (email, password) => {
      if (!supabase) return { error: NOT_CONFIGURED }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      return { error: error ? friendly(error) : null }
    },
    signOut: async () => { await supabase?.auth.signOut() },
  }), [session, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/** Read the current user and the auth actions from anywhere inside <AuthProvider>. */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
