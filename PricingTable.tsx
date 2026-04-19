'use client';

import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { appEnv } from '@/lib/env';
import { SetupApiKeyModal } from '@/components/ui/SetupApiKeyModal';
import { useMemo, useState } from 'react';

interface PricingTableProps {
  userId: string;
  active: boolean;
}

export function PricingTable({ userId, active }: PricingTableProps) {
  const [showSetup, setShowSetup] = useState(false);
  const missingKeys = useMemo(() => {
    const keys = [] as string[];
    if (!appEnv.publicPaypalClientId) keys.push('NEXT_PUBLIC_PAYPAL_CLIENT_ID');
    if (!process.env.NEXT_PUBLIC_APP_URL) keys.push('NEXT_PUBLIC_APP_URL');
    return keys;
  }, []);

  if (!appEnv.publicPaypalClientId) {
    return (
      <>
        <button className="btn btn-primary" onClick={() => setShowSetup(true)}>Setup PayPal Billing</button>
        <SetupApiKeyModal
          open={showSetup}
          onClose={() => setShowSetup(false)}
          title="PayPal billing needs configuration"
          description="Add your PayPal client ID so subscription checkout can render securely in the browser."
          missingKeys={missingKeys}
        />
      </>
    );
  }

  return (
    <div className="card glow" style={{ padding: 20 }}>
      <div className="section-title">
        <div>
          <div className="badge">Subscriptions</div>
          <h3 style={{ margin: '10px 0 6px', fontSize: 28 }}>Studio Pro</h3>
          <p style={{ margin: 0, color: 'var(--muted)' }}>Unlock image generation, prompt refinement, and project saves.</p>
        </div>
        <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--gold)' }}>$29/mo</div>
      </div>

      <div style={{ marginTop: 16, color: 'var(--muted)', lineHeight: 1.7 }}>
        Includes AI-assisted refinement, reference image generation, stencil exports, and multi-project storage.
      </div>

      <div style={{ marginTop: 20 }}>
        {active ? (
          <div className="badge">Your subscription is active.</div>
        ) : (
          <PayPalScriptProvider options={{ clientId: appEnv.publicPaypalClientId, vault: true, intent: 'subscription' }}>
            <PayPalButtons
              style={{ layout: 'vertical', color: 'gold', shape: 'pill', label: 'subscribe' }}
              createSubscription={async () => {
                const response = await fetch('/api/paypal/create-subscription', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ userId })
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || 'Unable to create subscription');
                return data.subscriptionId;
              }}
              onApprove={async (data) => {
                await fetch('/api/paypal/subscription-status', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ subscriptionId: data.subscriptionID, userId })
                });
                window.location.reload();
              }}
            />
          </PayPalScriptProvider>
        )}
      </div>
    </div>
  );
}
