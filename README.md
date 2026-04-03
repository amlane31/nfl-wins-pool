# 🏈 NFL Wins Pool

The Bill Simmons NFL wins pool — 10 friends, 3 teams each, most combined wins takes the pot.

Built with **Next.js 14**, **Supabase** (database + realtime), and **Tailwind CSS**.  
Hosted free on **Vercel**.

---

## How the Pool Works

1. **Commissioner** creates a pool and gets a shareable join code (e.g. `BLITZ-7X3K`)
2. **10 friends** join using the code + pick a name and 4-digit PIN
3. Commissioner **locks the pool** — draft order is randomized
4. Each person **drafts 3 NFL teams** from their own device using the Simmons pick system:
   - Slot 1 picks at #1, #20, #26
   - Slot 2 picks at #2, #16, #29
   - Slot 3 picks at #3, #13, #30
   - ...and so on (30 total picks, 2 teams go undrafted)
5. **Track wins all season** — the leaderboard updates live via ESPN data or manual entry

---

## Deployment Guide (15 minutes, $0)

### Step 1: Set up Supabase (free)

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click **New Project** — pick any name and set a database password
3. Once the project is ready, go to **SQL Editor** (left sidebar)
4. Click **New Query**, paste the entire contents of `supabase/schema.sql`, and click **Run**
5. Go to **Settings → API** and copy:
   - **Project URL** (looks like `https://abc123.supabase.co`)
   - **anon / public key** (the long string starting with `eyJ...`)

### Step 2: Set up the app locally

```bash
# Clone or download this project
cd nfl-wins-pool

# Install dependencies
npm install

# Create your env file
cp .env.local.example .env.local
```

Edit `.env.local` and paste your Supabase credentials:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
```

```bash
# Run locally
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you should see the Wins Pool homepage.

### Step 3: Deploy to Vercel (free)

1. Push this code to a GitHub repository
2. Go to [vercel.com](https://vercel.com) and sign in with GitHub
3. Click **Add New Project** → import your repo
4. In the **Environment Variables** section, add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
5. Click **Deploy**

That's it! Vercel gives you a free URL like `nfl-wins-pool.vercel.app`.

### Step 4 (optional): Custom domain

If you want a clean URL like `winspool.xyz`:
1. Buy a domain (~$10/year from Namecheap, Google Domains, etc.)
2. In Vercel → Project Settings → Domains → add your domain
3. Update your domain's DNS to point to Vercel (they'll show you how)

---

## Project Structure

```
nfl-wins-pool/
├── src/
│   ├── app/
│   │   ├── layout.js          # Root layout (fonts, background)
│   │   ├── page.js            # Homepage: create or join pool
│   │   ├── globals.css         # Tailwind + custom styles
│   │   └── pool/
│   │       └── [code]/
│   │           └── page.js    # Main pool page (lobby, draft, tracker)
│   ├── lib/
│   │   ├── supabase.js        # Supabase client
│   │   ├── constants.js       # NFL teams, draft order, helpers
│   │   └── db.js              # All database operations
│   └── components/            # (for future shared components)
├── supabase/
│   └── schema.sql             # Database schema (run in Supabase SQL Editor)
├── .env.local.example         # Environment variables template
├── tailwind.config.js
├── next.config.js
└── package.json
```

---

## Key Features

- **Shareable join codes** — commissioner shares a code like `BLITZ-7X3K`
- **Name + PIN auth** — lightweight, no email/password needed
- **Realtime updates** — Supabase Realtime syncs draft picks and wins across all devices
- **Async draft** — each person picks from their own phone/laptop
- **ESPN auto-fetch** — pulls current NFL standings with one click
- **Manual edit** — commissioner can adjust wins if ESPN data is unavailable
- **Mobile-friendly** — responsive layout works on phones

---

## Costs

| Service | Free Tier | When You'd Pay |
|---------|-----------|----------------|
| **Vercel** | Unlimited deploys, 100GB bandwidth | Never (for this use case) |
| **Supabase** | 500MB DB, 50K users, realtime | Never (for 10 users) |
| **ESPN API** | Unofficial, free, no key needed | Never (but could break if ESPN changes it) |
| **Custom domain** | N/A | ~$10/year (optional) |

**Total cost: $0** (or $10/year with a custom domain)

---

## Troubleshooting

**"Pool not found"** — Make sure the join code matches exactly (it's case-insensitive).

**ESPN fetch fails** — The ESPN API is unofficial and may not work during the offseason. Use manual edit as a fallback.

**Supabase project paused** — Free tier pauses after 1 week of inactivity. Go to your Supabase dashboard and click "Resume" — takes ~30 seconds.

**Realtime not updating** — Make sure you ran the `ALTER PUBLICATION` commands from the schema. Check Supabase dashboard → Database → Publications.

---

## Future Enhancements

- Email/SMS notifications when it's your turn to draft
- Historical pool archives (multiple seasons)
- Losers Pool mode (count losses instead of wins)
- Projected final standings based on remaining schedule
- Mobile app (React Native or PWA)
