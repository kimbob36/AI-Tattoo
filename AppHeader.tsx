'use client';

import Link from 'next/link';
import { Crown, Sparkles, Wand2 } from 'lucide-react';
import { Profile } from '@/lib/types';

interface AppHeaderProps {
  profile: Profile | null;
}

export function AppHeader({ profile }: AppHeaderProps) {
  const isActive = profile?.subscription_status === 'active';

  return (
    <header className="card glow" style={{ padding: 18, marginBottom: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div className="badge"><Sparkles size={14} /> Modern Luxury Tattoo Studio</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12 }}>
            <h1 style={{ margin: 0, fontSize: 34 }}>InkSync AI</h1>
            <span style={{ color: 'var(--muted)' }}>Professional tattoo design workflow</span>
          </div>
        </div>

        <nav style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link className="btn" href="/dashboard">Studio</Link>
          <Link className="btn" href="/setup">Setup</Link>
          <div className="badge">
            {isActive ? <Crown size={14} color="var(--gold)" /> : <Wand2 size={14} color="var(--neon)" />}
            {isActive ? 'AI Unlocked' : 'AI Locked'}
          </div>
        </nav>
      </div>
    </header>
  );
}
