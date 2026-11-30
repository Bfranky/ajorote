# AjoRote (`ajo-next`)

Official rotating group savings (ajo) platform built with Next.js App Router, TypeScript, Drizzle ORM, and Neon Postgres.

## Screens

- `/sign-in` — Phone and password sign-in, plus verified account registration (Legal Name, Date of Birth, BVN, NIN, Residential Address)
- `/verify` — Government Identity Verification (BVN & NIN status and linking)
- `/groups` — My groups
- `/groups/new` — Create a rotating ajo group
- `/groups/[id]` — Group overview, current month collection, payment & payout confirmation
- `/groups/[id]/members` — Member list, add member, and one-time `crypto.randomInt` Fisher-Yates draw
- `/groups/[id]/schedule` — All monthly cycles and payout order
- `/groups/[id]/history` — Append-only ledger history (newest first)
- `/api/cron/reminders` — Daily reminder endpoint for Termii SMS

## Production Setup (Vercel + Neon + KYC)

1. Copy `.env.example` to `.env` (or add the variables in **Vercel → Project Settings → Environment Variables**).
2. Set `DATABASE_URL` to your Neon Postgres connection string and run [`database/schema.sql`](database/schema.sql) in the Neon SQL editor.
3. Set `BETTER_AUTH_SECRET` and `CRON_SECRET` to strong random secrets.
4. Configure one Nigerian KYC provider for live BVN & NIN verification:
   - **Dojah**: `DOJAH_APP_ID`, `DOJAH_API_KEY`
   - **Prembly (IdentityPass)**: `PREMBLY_API_KEY`, `PREMBLY_APP_ID`
   - **QoreID**: `QOREID_CLIENT_ID`, `QOREID_CLIENT_SECRET`
5. Optionally set `TERMII_API_KEY` and `TERMII_SENDER_ID` for automated SMS payment reminders.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.
