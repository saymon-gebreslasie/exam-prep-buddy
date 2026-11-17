import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

export interface AuthResult {
  error: string | null
  /** True after sign-up when the project requires the student to confirm their email first. */
  needsConfirmation?: boolean
}

export interface AuthState {
  user: User | null
  session: Session | null
  /** True until the stored session has been checked. */
  loading: boolean
  /** False when the Supabase environment variables are missing. */
  configured: boolean
  signUp: (email: string, password: string, fullName?: string) => Promise<AuthResult>
  signIn: (email: string, password: string) => Promise<AuthResult>
  signOut: () => Promise<void>
}

const NOT_CONFIGURED = 'Sign-in is not set up yet. Add your Supabase keys to the .env file.'
const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState<boolean>(supabase !== null)

  useEffect(() => {
    if (!supabase) return
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) { setSession(data.session); setLoading(false) }
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => { setSession(next); setLoading(false) })
    return () => { active = false; data.subscription.unsubscribe() }
  }, [])

  const value = useMemo<AuthState>(() => ({
    user: session?.user ?? null,
    session,
    loading,
    configured: supabase !== null,
    signUp: async (email, password, fullName) => {
      if (!supabase) return { error: NOT_CONFIGURED }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName ?? null }, emailRedirectTo: window.location.origin },
      })
      if (error) return { error: error.message }
      return { error: null, needsConfirmation: data.session === null }
    },
    signIn: async (email, password) => {
      if (!supabase) return { error: NOT_CONFIGURED }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      return { error: error ? error.message : null }
    },
    signOut: async () => { await supabase?.auth.signOut() },
  }), [session, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/** Read the current user and the auth actions from anywhere inside <AuthProvider>. */
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
