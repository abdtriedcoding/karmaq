# KarmaQ v2 — Feature summary + verification task for Antigravity agent

Repo: `C:\Users\abdullah\Projects\karmaq` (Next.js 15 + Prisma/Postgres + Auth.js).
Your job: **verify every feature below using Playwright, take a screenshot of each,
and fix any bug you find** (minimal fix → rerun the relevant spec + typecheck/lint →
report what you found/fixed). Existing proof screenshots are in `docs/screenshots-v2/`
and `docs/v2-proof.html` — compare against those, save yours to `docs/screenshots-v2-review/`.

## New features added in v2 (all built on the v1 MVP: auth, groups, Q&A, voting, karma)

1. **Nested comment threads** — comments on questions AND answers, replies to replies
   (recursive). UI: question detail page, `question-comment-body/submit`,
   `answer-{answerId}-comment-body/submit`, each comment `comment-item`
   (`data-comment-text` attr), reply/edit/delete inside. Spec: `tests/e2e/07-v2-comments-ai.spec.ts`.
2. **Public groups** — group `visibility` private/public (create form `group-visibility`,
   admin settings `settings-group-visibility`), Discover page `/groups/discover`
   (`public-group-card`, `join-public-btn`, `discover-search`), "Public" badge.
   Public = discoverable + joinable without invite code; content stays members-only;
   private groups must NOT appear in Discover. Spec: `tests/e2e/08-v2-public-dm.spec.ts`.
3. **Chat / DMs** — `/messages` inbox (`conversation-row`, unread counts) and
   `/messages/[userId]` thread (`message-input`, `message-send-btn`, `message-bubble`),
   header `dm-unread-badge`, "Message" buttons on Members page/member profile,
   4s polling live updates, read receipts, "sent you a message" notifications.
   Only users sharing a group can DM. Spec: `08-v2-public-dm.spec.ts`.
4. **AI summaries (OFFLINE — keep it that way, do NOT set any API key)** — on question
   detail: `ai-generate-btn` → `ai-summary-content`, mode badge `ai-summary-mode`
   must say **"Extractive · offline"**, `ai-regenerate-btn`, suggested tags
   (`ai-suggested-tags`, `ai-apply-tags-btn`, max 3 total). Engine: `src/lib/ai.ts`
   (keyword/vote/accepted scoring picks best answer sentences; LLM path exists but
   stays dormant without `AI_API_KEY`). Spec: `07-v2-comments-ai.spec.ts`.
5. **Payments — DISABLED, app is 100% free (owner decision 2026-12-10)** —
   `PAYMENTS_ENABLED=false` in `src/lib/plans.ts`. Verify: NO Billing link in header,
   creating a 4th/5th group works (no cap), `/billing` shows
   `payments-disabled-notice` with NO subscribe/cancel buttons. Stripe/demo code
   must stay intact but dormant — **do not re-enable**. Read `docs/PAYMENTS-DISABLED.md`.
   Webhook route dormant-code test (bad sig 400 / signed 200) lives in
   `tests/e2e/09-v2-billing-pwa.spec.ts`. Spec: `09-v2-billing-pwa.spec.ts`.
6. **PWA (native-app experience)** — `/manifest.webmanifest` (name KarmaQ, display
   standalone, 192/512 icons), `/icons/*.png`, `/sw.js`, `/offline` page,
   install prompt (Chromium `beforeinstallprompt`; iOS UA shows
   `pwa-ios-hint`). SW registers only in production builds — verify registration
   with `node scripts/verify-pwa-prod.mjs` against a prod server.
   Spec: `09-v2-billing-pwa.spec.ts`.

## How to run / verify

- Seed users (password `Password123!`): `admin@karmaq.test` (Pro founder acct),
  `member@`, `helper@`, `outsider@`. Seeded group Watson Cohort, code `WATSON26`
  — note: full-suite specs may regenerate invite codes, so prefer creating fresh
  groups/users in your checks (see existing specs for patterns).
- **E2E DB is a disposable Docker Postgres** (`karmaq-e2e-pg` on port 5433),
  auto-started by `tests/web-server.mjs`. Full suite (prod build):
  `npm run test:e2e` → expect **38 passed** (28 v1 + 10 v2).
- Fast loop: start dev server on :3100 with
  `DATABASE_URL=postgresql://karmaq:karmaq@127.0.0.1:5433/karmaq_e2e`
  (+ `AUTH_URL=http://127.0.0.1:3100`, `AUTH_SECRET=dev-secret-change-in-production-karmaq`,
  `STRIPE_WEBHOOK_SECRET=whsec_test_e2e`), reseed via `node prisma/seed.mjs` with
  that DATABASE_URL, then
  `npx playwright test --config tests/playwright.local.config.ts tests/e2e/09-v2-billing-pwa.spec.ts`
  (swap spec per feature: `07…` comments+AI, `08…` public+DMs, `01–06…` v1 regression).
- Before finishing any fix: `npm run typecheck` and `npm run lint` must pass.

## Known non-bugs / do-not-"fix"

- **Payments disabled is intentional** (see above) — free app, dormant Stripe code.
- **AI "Extractive · offline" is intentional** — no API key by design.
- Production Neon DB (`ep-…neon.tech` in `.env.local`) was unreachable from the
  build machine (DNS ENOTFOUND); schema push happens via Vercel `buildCommand`
  (`prisma db push`) on deploy. Local `:3000` runs on the Docker seed DB. Don't
  chase Neon connectivity; just note it if it blocks you.
- Sticky header overlapping full-page screenshots is a screenshot artifact, not a bug.

## Deliverable from you

For each feature 1–6: ☑ screenshot path + did it pass Y/N + any bug found and fixed
(file/lines) or "no issues". End with full-suite result (`npm run test:e2e` count).
