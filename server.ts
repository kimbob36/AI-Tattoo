import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { appEnv } from '@/lib/env';

export async function createClient() {
  const cookieStore = await cookies();

  if (!appEnv.supabaseUrl || !appEnv.supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables.');
  }

  return createServerClient(appEnv.supabaseUrl, appEnv.supabaseAnonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: Record<string, unknown>) {
        cookieStore.set({ name, value, ...(options || {}) });
      },
      remove(name: string, options: Record<string, unknown>) {
        cookieStore.set({ name, value: '', ...(options || {}), maxAge: 0 });
      }
    }
  });
}
