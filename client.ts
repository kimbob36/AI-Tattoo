'use client';

import { createBrowserClient } from '@supabase/ssr';
import { appEnv } from '@/lib/env';

export function createClient() {
  if (!appEnv.supabaseUrl || !appEnv.supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables.');
  }

  return createBrowserClient(appEnv.supabaseUrl, appEnv.supabaseAnonKey);
}
