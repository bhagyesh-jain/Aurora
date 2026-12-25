import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const env = import.meta.env;
export const privateSpaceId = env.VITE_PRIVATE_SPACE_ID ?? '';
export const appUrl = env.VITE_APP_URL ?? window.location.origin;
export const supabaseConfigured = Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY && privateSpaceId);

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

export type MembershipState = 'unconfigured' | 'loading' | 'anonymous' | 'non-member' | 'member' | 'revoked';
