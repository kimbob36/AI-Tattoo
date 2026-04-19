'use client';

import { cn } from '@/lib/utils';

interface SetupApiKeyModalProps {
  open: boolean;
  title: string;
  description: string;
  missingKeys: string[];
  onClose: () => void;
}

export function SetupApiKeyModal({ open, title, description, missingKeys, onClose }: SetupApiKeyModalProps) {
  if (!open) return null;

  return (
    <div style={overlayStyle}>
      <div className={cn('card glow')} style={modalStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center' }}>
          <div>
            <div className="badge">Configuration Required</div>
            <h3 style={{ margin: '12px 0 8px', fontSize: 28 }}>{title}</h3>
            <p style={{ margin: 0, color: 'var(--muted)', lineHeight: 1.6 }}>{description}</p>
          </div>
          <button className="btn" onClick={onClose}>Close</button>
        </div>

        <div className="card" style={{ marginTop: 22, padding: 20, borderRadius: 20 }}>
          <div style={{ fontWeight: 600, marginBottom: 10 }}>Add these environment variables:</div>
          <div style={{ display: 'grid', gap: 10 }}>
            {missingKeys.map((key) => (
              <code key={key} style={codeStyle}>{key}</code>
            ))}
          </div>
          <p style={{ margin: '16px 0 0', color: 'var(--muted)', fontSize: 14 }}>
            Copy them into <code>.env.local</code> for local development or your Vercel/Replit secrets panel for deployment.
          </p>
        </div>
      </div>
    </div>
  );
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.72)',
  display: 'grid',
  placeItems: 'center',
  padding: 20,
  zIndex: 100
};

const modalStyle: React.CSSProperties = {
  width: 'min(720px, 100%)',
  padding: 24
};

const codeStyle: React.CSSProperties = {
  display: 'block',
  padding: '12px 14px',
  borderRadius: 14,
  border: '1px solid rgba(212,175,55,0.2)',
  background: 'rgba(255,255,255,0.04)',
  fontSize: 14
};
