import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** True when both environment variables are set. */
export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * The shared Supabase client, or null when the keys are missing.
 * Returning null (instead of throwing) lets the rest of the app keep working without sign-in.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured ? createClient(url as string, anonKey as string) : null
