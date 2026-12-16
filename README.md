# Selah Duo — Daily 3-Minute Bible Pet

A mobile-first (PWA-ready) web app where two partners co-parent a shared virtual pet (**Lamb** or **Dove**) through a daily 3-minute World English Bible (WEB) reading and Blind Reveal check-in.

## V1 Screens

1. **`/` — Landing & 2-Step Onboarding**: Pick Lamb/Dove, name your pet, generate a 6-character `?invite=CODE` link for 1-tap anonymous partner join, or use **Preview Solo**.
2. **`/home` — Shared Pet Home**: Visual pet mood (*Happy*, *Waiting*, or *Dramatic*), level & XP progress, shared streak & coins, real-time duo status, **1-Tap Nudge**, and optional **Link Google Account** prompt.
3. **`/study` — Daily 3-Min Bible Study + Blind Reveal**: 7 seeded WEB passages + 1-sentence takeaway. Partner B's takeaway remains locked until both complete today's reading.
4. **`/shop` — Daily Resolution, Pet Shop & Pro Waitlist**: Dramatic Mode preset forfeits when someone misses yesterday, unlockable hats/backgrounds, and 2 locked Pro items (`$9.99/mo for both`) with email waitlist signup + PostHog `pro_clicked` / `pro_waitlist_joined` events.

## Setup

1. Fill in `.env` (see `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `DATABASE_URL` and `DIRECT_URL`
   - `NEXT_PUBLIC_POSTHOG_KEY` (optional for local testing)
2. In Supabase Dashboard:
   - Enable **Anonymous Sign-Ins** under *Authentication → Providers / Settings*.
   - (Optional) Enable **Google** OAuth and add `http://localhost:3000/auth/callback` to Redirect URLs.
3. Push schema & seed 7 WEB passages + shop items:
   ```bash
   npx prisma db push
   npx prisma db seed
   ```
4. Apply `prisma/rls.sql` in the **Supabase SQL Editor** to enable Row Level Security (including Blind Reveal enforcement) and Realtime publications.
5. Start the app:
   ```bash
   npm run dev
   ```
