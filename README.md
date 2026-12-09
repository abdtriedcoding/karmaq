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

### UI Redesign — The Cohort Register (Dec 2026)

Full-app redesign (built with the [Impeccable](https://impeccable.style) skill — see `PRODUCT.md` for product truth and `DESIGN.md` for the visual system): pine-ink-on-paper ledger rows, Solved/Open stamps, tabular vote counts, and per-cohort karma across every screen.

See **[docs/redesign-review.md](docs/redesign-review.md)** for all **17 new screenshots** (desktop 1440px + mobile 375px), or open `docs/redesign-review.html` locally for the interactive gallery.

| Landing | Cohort Q&A Feed |
|---|---|
| ![Redesign Landing](docs/review/desktop-landing.png) | ![Redesign Feed](docs/review/desktop-feed.png) |

| Question Thread | Top Helpers Leaderboard |
|---|---|
| ![Redesign Question](docs/review/desktop-question2.png) | ![Redesign Leaderboard](docs/review/desktop-leaderboard.png) |

## Stack

- **Next.js 15** (App Router, TypeScript, Server Actions) · **React 19**
- **Tailwind CSS v4** + shadcn-style UI components (`src/components/ui`) · **Lucide** icons
- **Prisma 6 + PostgreSQL** (Neon Postgres in production)
- **Auth.js v5** credentials auth (JWT sessions, bcryptjs) · **Zod** validation
- **Playwright** E2E (seeded DB, workers=1) · ESLint (next config)

## Quickstart

```powershell
npm install
Copy-Item .env.example .env   # then set DATABASE_URL and a real AUTH_SECRET
npm run db:push               # pushes Prisma schema to Postgres & generates client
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
| `npm run db:push` | Sync Prisma schema to PostgreSQL DB |
| `npm run test:e2e` | Playwright suite — builds prod app & runs 38 tests on :3100 against Docker Postgres (`karmaq-e2e-pg`) |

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

## v2 — everything that was out of scope for v1

See **[docs/PRD-V2.md](docs/PRD-V2.md)** (scope), **[docs/V2-PROGRESS.md](docs/V2-PROGRESS.md)**
(per-feature build/test evidence), and **[docs/v2-proof.html](docs/v2-proof.html)**. All six v2 features shipped and are verified with **38 passing Playwright E2E tests** (28 v1 + 10 v2) and live on **[karmaq.vercel.app](https://karmaq.vercel.app)**:

- ✅ **Nested threads** — comments on questions & answers with recursive replies, auto-closing edit/reply forms, capped nesting indentation, edit/delete, and notifications (`07-v2-comments-ai`)
- ✅ **Public groups** — visibility toggle (`private`/`public`), `/groups/discover` search, join without an invite code while keeping content members-only (`08-v2-public-dm`)
- ✅ **Chat/DMs** — `/messages` inbox + live-polling threads (4s), unread badges, read receipts, start-from-member buttons, co-member enforcement (`08-v2-public-dm`)
- ✅ **AI** — persisted AI summary per question (offline extractive by default; LLM when `AI_API_KEY` is set) + suggested tags (`07-v2-comments-ai`)
- ⏸ **Payments — built, then disabled by owner decision (2026-12-10): the app is 100% free.**
  Free/Pro billing (`/billing`), group cap, Stripe Checkout + signature-verified webhook all
  remain in code behind `PAYMENTS_ENABLED=false` (`src/lib/plans.ts`). Everything is
  unlimited for everyone. See **[docs/PAYMENTS-DISABLED.md](docs/PAYMENTS-DISABLED.md)**.
- ✅ **Native apps → installable PWA** — manifest, generated icons, `/offline` fallback page, service worker (active in production builds), and iOS/Chromium install prompt (`09-v2-billing-pwa`)

### v2 Verified Screenshots (`docs/screenshots-v2-review/`)

| Nested Comments | AI Summary (Offline Extractive) |
|---|---|
| ![Nested comments](docs/screenshots-v2-review/01-nested-comments.png) | ![AI summary](docs/screenshots-v2-review/05-ai-summary.png) |

| Discover Public Groups | DM Inbox (Unread Badges) |
|---|---|
| ![Discover](docs/screenshots-v2-review/02-public-groups-discover.png) | ![DM inbox](docs/screenshots-v2-review/03-dm-inbox-unread.png) |

| DM Thread (Live + Read Receipts) | Billing (Free / Payments Disabled) |
|---|---|
| ![DM thread](docs/screenshots-v2-review/04-dm-thread.png) | ![Billing disabled](docs/screenshots-v2-review/06-billing-disabled.png) |

| PWA Install Hint (iOS) | PWA Offline Fallback |
|---|---|
| ![PWA install](docs/screenshots-v2-review/07-pwa-install-ios.png) | ![PWA offline](docs/screenshots-v2-review/08-pwa-offline-page.png) |

Optional env keys (see `.env.example`): `AI_API_KEY`/`AI_MODEL`/`AI_BASE_URL` for LLM summaries;
`STRIPE_SECRET_KEY`/`STRIPE_PRICE_ID_PRO`/`STRIPE_WEBHOOK_SECRET` for real payments.
E2E now runs against a disposable Docker Postgres (`karmaq-e2e-pg`, port 5433) started by
`tests/web-server.mjs`. Deploying runs `prisma db push` via the Vercel build command, which
adds the v2 tables/columns to the production database.
