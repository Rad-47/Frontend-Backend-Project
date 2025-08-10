
# Admin Panel (drop-in)

- File: `client/admin/AdminPanel.tsx`
- Add this as a route in your React app (for example at `/admin`).
- The panel lets you:
  - request a magic link,
  - paste your Supabase access token,
  - upload images (S3/R2),
  - create products,
  - view products.


## Zero‑code Admin Dashboard
- After running `npm run gen:crud`, the generator also writes `client/admin/models.generated.ts`.
- Use the ready-made Admin Dashboard at `/admin`:
  1. Add a route in your React Router to `client/admin/AdminDashboard.tsx`.
  2. Paste a Supabase **access token** (after magic link login) to enable protected actions.
  3. Pick a model from the left, create new records, and manage the list.
