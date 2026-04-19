import { createClient } from '@supabase/supabase-js';
import { appEnv } from '@/lib/env';

export function createAdminClient() {
  if (!appEnv.supabaseUrl || !appEnv.supabaseServiceRoleKey) {
    throw new Error('Missing Supabase admin environment variables.');
  }

  return createClient(appEnv.supabaseUrl, appEnv.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}
