# InkSync AI

InkSync AI is a dark-mode, tablet-optimized tattoo workflow app for professional artists. It includes:

- Next.js App Router + TypeScript
- Supabase Auth + profile/project persistence
- Fabric.js multi-layer canvas editor
- Browser Web Speech API for voice-to-prompt
- OpenRouter free-model prompt refinement
- Hugging Face FLUX image generation
- Sobel-based Stencil Mode
- PayPal subscription checkout + webhook syncing
- Vercel/Replit-ready env configuration

## 1. Install

```bash
npm install
cp .env.example .env.local
npm run dev
```

## 2. Required environment variables

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENROUTER_API_KEY=
HUGGINGFACE_API_KEY=
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_WEBHOOK_ID=
PAYPAL_PLAN_ID=
NEXT_PUBLIC_PAYPAL_CLIENT_ID=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## 3. Supabase setup

1. Create a new Supabase project.
2. Run `supabase/schema.sql` in the SQL editor.
3. Enable Email auth.
4. Set your site URL and redirect URL to:
   - `http://localhost:3000/auth/callback`
   - `https://your-domain.com/auth/callback`

## 4. PayPal setup

1. Call `POST /api/paypal/create-product`
2. Use the returned product ID with `POST /api/paypal/create-plan`
3. Put the resulting plan ID into `PAYPAL_PLAN_ID`
4. Create a webhook in PayPal for subscription events and paste its ID into `PAYPAL_WEBHOOK_ID`
5. Point the webhook URL to `/api/paypal/webhook`

## 5. Deployment

### Vercel
- Import the repository
- Add the environment variables
- Deploy

### Replit
- Import from GitHub or upload the project
- Add secrets from `.env.example`
- Run `npm install && npm run dev`

## 6. Feature flow

- Unauthenticated users land on `/setup`
- Magic link sign-in creates a `profiles` row automatically
- If `subscription_status !== 'active'`, AI actions remain locked
- Active users can refine prompts, generate art, save projects, export PNGs, and generate stencils

## 7. Notes

- Speech recognition depends on browser support. The app surfaces a clean fallback if unavailable.
- Image generation uses `black-forest-labs/FLUX.1-schnell` by default for fast free-tier output.
- Prompt refinement uses `openrouter/free` so the app stays on free-capable routing.
