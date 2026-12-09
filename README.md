# KarmaQ — Cohort Karma Q&A

Reddit-style Q&A for private student cohorts (WhatsApp groups like Watson): ask a question,
get voted answers, mark one **Accepted/Solved**, and helpful members build visible per-group **karma**.

Built to the PRD at `C:\Users\abdullah\PRD-Cohort-Karma-QA.md` (feature checkmarks live there).

## Screenshots & Visual Walkthrough

See **[docs/SHOWCASE.md](docs/SHOWCASE.md)** for all **30 screenshots** covering every flow (auth, invite links, feed filters, search, voting, accepted answers, leaderboard, profiles, notifications, admin moderation, and mobile views).

| Cohort Q&A Feed | Solved Question & Accepted Answer |
|---|---|
| ![Cohort Feed](docs/screenshots/08-group-feed-newest-pinned.png) | ![Solved Question](docs/screenshots/13-question-detail-solved.png) |

| Top Helpers Leaderboard | Member Profile & Stats |
|---|---|
| ![Leaderboard](docs/screenshots/19-leaderboard-all-time.png) | ![Member Profile](docs/screenshots/22-member-group-profile.png) |

| Notifications | Admin Moderation & Reports |
|---|---|
| ![Notifications](docs/screenshots/24-notifications-unread.png) | ![Admin Reports](docs/screenshots/28-admin-reports-queue.png) |

## Stack

- **Next.js 15** (App Router, TypeScript, Server Actions) · **React 19**
- **Tailwind CSS v4** + shadcn-style UI components (`src/components/ui`) · **Lucide** icons
- **Prisma 6 + PostgreSQL** (Neon Postgres in production)
- **Auth.js v5** credentials auth (JWT sessions, bcryptjs) · **Zod** validation
- **Playwright** E2E (seeded DB, workers=1) · ESLint (next config)

## Quickstart

```powershell
npm install
Copy-Item .env.example .env   # then set a real AUTH_SECRET
npm run db:push               # creates prisma/dev.db + generates Prisma client
npm run dev                   # http://localhost:3000
```

Optional demo data:

```powershell
npx prisma db seed            # minimal seed (prisma/seed.mjs)
node prisma/seed-demo.mjs     # rich demo dataset across 3 cohorts & 10 members
```

Seed users (password `Password123!`): `admin@karmaq.test` (group admin), `member@karmaq.test`,
`helper@karmaq.test`, `outsider@karmaq.test`. Seeded group: **Watson Cohort**, invite code **`WATSON26`**.

## Scripts

| Script | What |
|---|---|
| `npm run dev` | Dev server (port 3000) |
| `npm run build` / `npm run start` | Production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run db:push` | Sync Prisma schema to SQLite DB |
| `npm run test:e2e` | Playwright suite — boots its own server on :3100 against a freshly seeded `e2e.db` |

E2E first run needs browsers: `npx playwright install chromium`.
Note on Windows: if a run is interrupted, an orphan dev server may hold port 3100 —
kill the listener (`Get-NetTCPConnection -LocalPort 3100`) and re-run.

## How it works

Core loop: **Ask → Answer → Up/downvote → Mark Accepted → Karma → Leaderboard → Searchable archive**

Karma (per group, stored on `Membership`): answer upvote **+5**, downvote **−2**,
accepted answer **+25**, question upvote **+2** (question downvote 0). All karma changes happen
inside the same Prisma transaction as the vote/accept mutation; toggling/switching votes reverses
deltas exactly; deleting content reverses outstanding karma. No self-voting, no accepting your own answer.

WhatsApp stays the chat app — KarmaQ is the searchable Q&A layer linked from it ("Ask doubts here → …").

## Status

- ✅ Auth (signup/login/logout, profile batch tag) — Playwright `01-auth`
- ✅ Groups (create/join by code or link/leave/settings/invite regen) — `02-groups`
- ✅ Questions, answers, voting, accepted/Solved, karma deltas — `03-questions-answers`, `04-voting-karma`
- ✅ Feed search/filters, pin, reports, notifications — `05-feed-admin-notifications`
- ✅ Member profiles & leaderboard — `06-profiles-leaderboard`

Out of scope for v1: chat/DMs, public groups, payments, native apps, AI, nested threads.
