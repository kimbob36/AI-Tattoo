import { appEnv } from '@/lib/env';

const PAYPAL_BASE = 'https://api-m.paypal.com';
const PAYPAL_SANDBOX = 'https://api-m.sandbox.paypal.com';

function baseUrl() {
  return process.env.NODE_ENV === 'production' ? PAYPAL_BASE : PAYPAL_SANDBOX;
}

export async function getPayPalAccessToken() {
  if (!appEnv.paypalClientId || !appEnv.paypalClientSecret) {
    throw new Error('Missing PayPal credentials.');
  }

  const res = await fetch(`${baseUrl()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${appEnv.paypalClientId}:${appEnv.paypalClientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch PayPal token: ${await res.text()}`);
  }

  const json = await res.json();
  return json.access_token as string;
}

export async function paypalFetch(path: string, init?: RequestInit) {
  const token = await getPayPalAccessToken();
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {})
    }
  });

  return res;
}
