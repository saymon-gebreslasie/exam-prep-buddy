import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** True when both environment variables are set. */
export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * The shared Supabase client, or null when the keys are missing, so the quizzes still work without sign-in.
 * Only the public (publishable) key belongs here. Never put a secret or service_role key in front-end code.
 */
export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null
