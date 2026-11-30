# Ajo Ledger (`ajo-next`)

Rotating group savings (ajo) app built with Next.js App Router, TypeScript, Drizzle ORM, and Neon Postgres, following the **Ajo Foundation** specification.

## Design System ("Ledger")

Three-colour 60 / 30 / 10 palette:
- **60% Surface**: `#F5F7F4` (`#EBEFEA` secondary surface)
- **30% Primary**: `#0F3B2E` (deep green, `#082A20` button edge)
- **10% Accent**: `#B88A2D` (brass)
- **Font**: Manrope (`500` body/labels, `600` headings/figures)

## Screens

- `/sign-in` — Phone and password sign-in / account creation
- `/groups` — My groups
- `/groups/new` — Create a rotating ajo group
- `/groups/[id]` — Group overview, current month collection, payment & payout confirmation
- `/groups/[id]/members` — Member list, add member, and one-time `crypto.randomInt` Fisher-Yates draw
- `/groups/[id]/schedule` — All monthly cycles and payout order
- `/groups/[id]/history` — Append-only ledger history (newest first)
- `/api/cron/reminders` — Daily reminder endpoint for Termii SMS

## Getting Started

```bash
cd ajo-next
npm install
npm run dev
```

Open `http://localhost:3000`.

By default, the app runs in local pilot mode using `.ajo-data.json` with a seeded sample group:
- **Admin**: `08031234567` / `pilot1234`
- **Member**: `08059876543` / `pilot1234`

To connect Neon Postgres and Termii SMS, copy `.env.example` to `.env`, set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `TERMII_API_KEY`, and `CRON_SECRET`, and run `database/schema.sql` in the Neon SQL editor.
