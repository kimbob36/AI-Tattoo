'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { appEnv } from '@/lib/env';
import { AppHeader } from '@/components/layout/AppHeader';
import { SetupApiKeyModal } from '@/components/ui/SetupApiKeyModal';

export default function SetupPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [showModal, setShowModal] = useState(false);
  const missing = useMemo(() => {
    const keys = [] as string[];
    if (!appEnv.supabaseUrl) keys.push('NEXT_PUBLIC_SUPABASE_URL');
    if (!appEnv.supabaseAnonKey) keys.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');
    return keys;
  }, []);

  async function signIn() {
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${appEnv.appUrl}/auth/callback` }
      });
      if (error) throw error;
      setStatus('Magic link sent. Check your inbox on this device.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Sign in failed');
    }
  }

  return (
    <main className="page">
      <div className="shell">
        <AppHeader profile={null} />
        <div className="grid" style={{ gridTemplateColumns: '1fr 420px', gap: 18 }}>
          <section className="card glow" style={{ padding: 24 }}>
            <div className="badge">Launch Setup</div>
            <h2 style={{ fontSize: 40, margin: '12px 0' }}>Connect Supabase and enter the studio</h2>
            <p style={{ color: 'var(--muted)', maxWidth: 720, lineHeight: 1.7 }}>
              InkSync AI uses Supabase Auth for magic-link sign-in, project storage, and subscription status enforcement.
            </p>
            <div className="grid" style={{ maxWidth: 460, marginTop: 20 }}>
              <input className="input" type="email" placeholder="artist@studio.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn btn-primary" onClick={signIn}>Send Magic Link</button>
              {status ? <div className="badge">{status}</div> : null}
            </div>
          </section>

          <section className="card glow" style={{ padding: 24 }}>
            <div className="badge">Environment</div>
            <h3 style={{ margin: '12px 0' }}>Keys & Services</h3>
            <div style={{ color: 'var(--muted)', lineHeight: 1.8 }}>
              <div>1. Supabase project URL + anon key</div>
              <div>2. OpenRouter API key for prompt refinement</div>
              <div>3. Hugging Face token for image generation</div>
              <div>4. PayPal subscription credentials</div>
            </div>
            <button className="btn" style={{ marginTop: 18 }} onClick={() => setShowModal(true)}>Review missing setup</button>
          </section>
        </div>
      </div>

      <SetupApiKeyModal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Supabase setup needed"
        description="Without Supabase credentials, authentication and project storage cannot initialize."
        missingKeys={missing.length ? missing : ['No missing client-side Supabase keys detected.']}
      />
    </main>
  );
}
