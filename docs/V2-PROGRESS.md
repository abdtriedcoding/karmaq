# KarmaQ v2 — Progress tracker

Loop per feature: build → review → typecheck/lint → Playwright spec → screenshot → tick here.

- [x] F0 Test harness: E2E on disposable Docker Postgres (prod schema is Postgres; old
      `file:./e2e.db` sqlite URL cannot work against it) + baseline v1 spec green
      — evidence: `01-auth.spec.ts` 4 passed (2026-12-09)
- [x] F1 Nested threads — comments on questions/answers + recursive replies
      — evidence: `07-v2-comments-ai.spec.ts` passed; `docs/screenshots-v2/01-nested-comments.png`
- [x] F2 Public groups — visibility, Discover page, join without invite, settings toggle
      — evidence: `08-v2-public-dm.spec.ts` (public describe) passed; `docs/screenshots-v2/02-public-groups-discover.png`
- [x] F3 Chat/DMs — inbox, thread, unread counts, start-from-member, notifications
      — evidence: `08-v2-public-dm.spec.ts` (chat describe) passed; `docs/screenshots-v2/03-dm-inbox-unread.png`, `04-dm-thread.png`
- [x] F4 AI — persisted AI summary (offline extractive + optional LLM), suggested tags
      — evidence: `07-v2-comments-ai.spec.ts` (AI describe, 2 tests) passed; `docs/screenshots-v2/05-ai-summary.png`
- [x] F5 Payments — Free/Pro plans, /billing, Stripe checkout + webhook (demo mode w/o keys)
      — evidence: `09-v2-billing-pwa.spec.ts` (payments describe, 2 tests incl. signed webhook) passed; `docs/screenshots-v2/06-billing-pro.png`
- [x] F6 Native apps → installable PWA (manifest, icons, offline page, service worker, install prompt)
      — evidence: `09-v2-billing-pwa.spec.ts` (PWA describe, 2 tests) passed; `docs/screenshots-v2/07-pwa-install-ios.png`; prod SW registration checked post-build (see log)
- [x] Final: full E2E suite green + production build green + README/PRD updated
      — evidence: `npm run test:e2e` **38 passed** (28 v1 + 10 v2) on the production build;
      SW registration verified active on prod servers :3100 and :3000
      (`scripts/verify-pwa-prod.mjs`); typecheck + lint clean.

## Evidence log
- F0 harness: `01-auth` 4 passed on Docker Postgres (was broken: sqlite `file:` URL vs Postgres schema)
- F1 comments: `07-v2-comments-ai.spec.ts` passed — `docs/screenshots-v2/01-nested-comments.png`
- F2 public groups: `08-v2-public-dm.spec.ts` passed — `02-public-groups-discover.png`
- F3 DMs: `08-v2-public-dm.spec.ts` passed — `03-dm-inbox-unread.png`, `04-dm-thread.png`
- F4 AI: `07-v2-comments-ai.spec.ts` passed — `05-ai-summary.png`
- F5 payments: `09-v2-billing-pwa.spec.ts` passed (incl. signed-webhook 200 / bad-signature 400) — `06-billing-pro.png`
- F6 PWA: `09-v2-billing-pwa.spec.ts` passed — `07-pwa-install-ios.png`, `08-pwa-offline-page.png`

## Post-v2 change — payments disabled, app is free (2026-12-10)

Owner decision: KarmaQ is free for now. `PAYMENTS_ENABLED=false` in
`src/lib/plans.ts` disables the group cap + all purchase UI and guards every
billing action; Stripe/demo code and the webhook remain intact but dormant.
Full handover (what's gated where + re-enable checklist):
**`docs/PAYMENTS-DISABLED.md`**. AI likewise stays on the free offline
extractive engine (no `AI_API_KEY` set). Spec updated in
`09-v2-billing-pwa.spec.ts` to assert the disabled/free behaviour.

## Known deploy step (not a code blocker)
Production Neon schema push could NOT be run from the agent shell: the configured
endpoint host (`ep-aged-meadow-…neon.tech` from `.env.local`) returns ENOTFOUND/P1001
from this machine, and the connected Neon MCP account does not contain that project
(404). The Vercel `buildCommand` already runs `prisma db push`, so the next deploy
applies the v2 schema automatically; equivalently run `npx prisma db push` with the
production `DATABASE_URL` from a network that can reach Neon. Local :3000 currently
runs on the Docker Postgres seed DB.
