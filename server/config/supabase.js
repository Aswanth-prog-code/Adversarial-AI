import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = process.env.SUPABASE_SECRET_KEY?.trim();
const authApiKey = process.env.SUPABASE_ANON_KEY?.trim() || process.env.SUPABASE_PUBLISHABLE_KEY?.trim();

function fetchWithTimeout(input, options = {}) {
  return fetch(input, {
    ...options,
    signal: options.signal || AbortSignal.timeout(15000)
  });
}

const clientOptions = {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  global: { fetch: fetchWithTimeout }
};

export const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey, clientOptions)
  : null;

export function createSupabaseAuthClient() {
  if (!supabaseUrl || !authApiKey) {
    const error = new Error('Supabase Auth is not configured on the server.');
    error.statusCode = 503;
    throw error;
  }
  return createClient(supabaseUrl, authApiKey, clientOptions);
}

export function getSupabaseAuthApiKey() {
  return authApiKey;
}

export async function getDatabaseStatus() {
  if (!supabase) return { connected: false, mode: 'local storage', reason: 'Supabase credentials are not configured.' };
  const { error } = await supabase.from('scans').select('id').limit(1);
  if (error) return { connected: false, mode: 'supabase', reason: 'Unable to query the scans table.' };
  return { connected: true, mode: 'supabase' };
}
