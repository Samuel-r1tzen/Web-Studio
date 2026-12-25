# The Web Studio by Samuel Robert

A standalone React + Vite + TypeScript studio portfolio with a private `/admin` portal backed by **Supabase** (Postgres + Auth + Realtime).

## Set up Supabase (independent hosting)

1. Create a free project at [supabase.com](https://supabase.com).
2. In your Supabase dashboard, open **SQL Editor → New query**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Open **Authentication → Users → Add user** and create your admin account with your email and password.
4. Back in **SQL Editor**, grant that account admin access (replace with your email):
   ```sql
   insert into public.admin_users (user_id, email)
   select id, email
   from auth.users
   where email = 'you@example.com'
   on conflict (user_id) do update set email = excluded.email;
   ```
5. Copy your **Project URL** and **anon public key** from **Project Settings → API** and set these environment variables locally (in `.env.local`) and on your host (Vercel, Netlify, Cloudflare Pages, etc.):
   ```bash
   VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
   VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"
   ```

## Run locally

```bash
npm install
npm run dev
```

Open `/admin` to sign in with your Supabase email and password. Changes saved in **Studio & Profile**, **All Websites**, and **Reviews** publish live to visitors in real time.

> Without Supabase env vars configured, the app still runs cleanly and saves edits locally in the browser.
