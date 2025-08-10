
# AutoBackend Setup (Netlify + Supabase)

## 1) Supabase
- Create a project at https://supabase.com/
- Copy your **Project URL**, **Anon Key**, **Service Role Key**
- In SQL Editor, run: `docs/sql_supabase.sql`

## 2) Netlify
Set environment variables:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## 3) netlify.toml
Make sure it includes both API proxy and SPA fallback (already added automatically here).

## 4) Frontend
Import the SDK and call endpoints:
```ts
import { api } from "./client/sdk";

await api.ping();
await api.auth.magicLink("you@example.com");
await api.products.create({ name: "Demo", price: 9.99 });
const list = await api.products.list({ page: 1, pageSize: 20 });
```

## 5) Deploy
Push to your Netlify-connected repo, or deploy from the Netlify UI.


---
## OAuth (Google/GitHub) via Supabase
1) In Supabase → Authentication → Providers: enable Google and/or GitHub. Copy client IDs/secrets there.
2) In your frontend, after the user logs in, retrieve the **access token** from Supabase client and call `auth.setToken(token)` from `client/sdk.ts`.

## Webhooks: Stripe
- Create a Stripe account, add products if needed.
- Set Netlify env:
  - `STRIPE_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET` (from Stripe CLI or Dashboard → Developers → Webhooks)
- Deploy. Your endpoint is: `/.netlify/functions/stripe-webhook`
- Use `orderId` in Stripe metadata to link payments to your orders table.

## Emails: Resend
- Set env:
  - `RESEND_API_KEY`
  - `RESEND_FROM` (e.g., `Acme <noreply@yourdomain.com>`)
- POST to `/.netlify/functions/email` with `{ to, subject, html }`.

## Analytics: PostHog
- Create a PostHog project, copy the project API key and (optionally) host.
- Add env to your frontend build:
  - `VITE_POSTHOG_API_KEY`
  - `VITE_POSTHOG_HOST` (optional)
- In your app entry:
  ```ts
  import { initAnalytics } from "@/analytics"; // adjust path
  initAnalytics();
  ```

## Admin Panel
- Add a route in your React router to render `client/admin/AdminPanel.tsx` at `/admin`.
- Use magic link to sign in, set token, upload an image, create/list products.
