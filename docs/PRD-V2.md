# PRD — KarmaQ v2 (build the v1 out-of-scope list)

**Version:** 2.0 | **Status:** In progress — see `docs/V2-PROGRESS.md` for the live checklist
**Source of scope:** `README.md` (v1): *"Out of scope for v1: chat/DMs, public groups, payments,
native apps, AI, nested threads."* — plus `PRD.md` §7 "Out of Scope for v1" (chat/DMs, public open
groups, payments/subscriptions, mobile native apps, AI answers/summaries, stories/video, nested
comment threads). Every item below is built and verified one-by-one (build → review → Playwright →
screenshot) before moving to the next.

## Goal
Turn the deployed v1 MVP into v2 by shipping every previously deferred feature in a web-first,
testable form, without breaking any v1 behaviour (existing 28 E2E tests must stay green).

## Features (in build order)

### F1 — Nested threads (comments)
- Comments on questions **and** on answers, with replies to any comment (true nesting via
  `parentId`, rendered recursively; indentation capped so deep threads stay readable on mobile).
- Create / edit / delete own comments; members of the group can comment.
- Notifications: question author, answer author, and parent-comment author are notified
  (no self-notifications, no duplicates).
- Deleting a question/answer cascades its comments.

### F2 — Public groups
- `Group.visibility`: `private` (default, invite-only — unchanged v1 behaviour) or `public`.
- Public groups are discoverable by any signed-in user on **Discover** (`/groups/discover`):
  searchable by name/description, showing member/question counts; one-click **Join** with no
  invite code needed. Joining an already-joined group opens it instead.
- Creators pick visibility at create time; admins can change it in group settings.
- Content stays members-only (public = discoverable + joinable, not world-readable), preserving
  the v1 privacy rule. Public badge shown on group cards/badges.

### F3 — Chat / DMs
- Direct messages between members who share at least one group.
- Inbox at `/messages` (conversations with last message + unread counts), thread at
  `/messages/[userId]`, send from thread, "Message" button on member rows/profiles.
- Thread auto-refreshes (polls via router refresh) so new messages appear without manual reload.
- Per-message `isRead`; opening a thread marks incoming messages read. New "message"
  notifications link straight to the thread. Header shows total unread DM count.

### F4 — AI answers / summaries
- **AI Summary** panel on every question: one-click generation produces a summary of the
  question + answers, persisted per question (`AiSummary`), regenerable as answers change.
- Two engines: (a) built-in **offline extractive summarizer** (works with zero keys — ranks
  answer sentences by upvotes & keyword overlap, picks the best, cites counts); (b) **LLM**
  via any OpenAI-compatible API when `AI_API_KEY` + `AI_MODEL` are set (falls back to
  extractive on any API error). The UI labels which engine produced the summary.
- **Suggested tags** from the question text (shown, one-click apply) — helps askers tag well.
- Honest labelling: summaries are drafts to verify, link back to source answers.

### F5 — Payments / subscriptions
> **⏸ DISABLED 2026-12-10 (owner decision): the app is completely free.** Payments are
> switched off behind `PAYMENTS_ENABLED=false` in `src/lib/plans.ts` — no cap, no purchase
> UI — with all code kept intact for re-enabling. **Read `docs/PAYMENTS-DISABLED.md` before
> touching payment code.** The spec below is the (dormant) design that was built & verified.
- Plans: **Free** vs **Pro** ($6/mo). Free creators may own up to 3 groups; Pro is unlimited.
- `/billing`: current plan/status/period, plan cards, payment history, cancel/reactivate.
- Checkout: **Stripe Checkout** (REST, no SDK) when `STRIPE_SECRET_KEY` + price IDs are set,
  completed via a signature-verified webhook (`/api/stripe/webhook`) that activates Pro.
  Without keys the page runs in clearly-labelled **demo mode** (records a `demo` payment and
  activates Pro) so the whole flow is testable end-to-end; production must set Stripe keys.
- Cancel → Pro stays until period end, then lapses (status `canceled`).

### F6 — Native apps → installable PWA
- A native-store binary cannot be built/tested from this repo (needs Capacitor + Apple/Google
  accounts), so v2 ships the **installable PWA** — the web deliverable that puts KarmaQ on the
  home screen like a native app: `manifest.webmanifest` (192/512/maskable + apple icons,
  `display: standalone`), theme colors, an offline fallback page, and a conservative service
  worker that caches only static assets (never authenticated pages or APIs).
- "Install app" prompt wired to `beforeinstallprompt`; iOS shows Add-to-Home-Screen guidance.
- Verified via Playwright: manifest served, icons 200, SW registered, install prompt UI present.

## Non-goals for v2
- Stories/video and native store binaries (see F6 note) — PWA instead.
- Real-money charging without Stripe keys (demo mode is labelled, never silent).
- Group video/voice chat — DMs + threaded Q&A cover "chat" for a cohort Q&A layer; WhatsApp
  remains the live-chat app for cohorts that want it (v1 assumption kept).

## Data model additions
- `Comment` (questionId?, answerId?, authorId, parentId?, body) — nested threads.
- `Group.visibility` (`private`|`public`, default `private`).
- `Message` (senderId, receiverId, body, isRead) — DMs.
- `AiSummary` (questionId unique, content, mode, answerCount).
- `User.plan` / `subscriptionStatus` / `currentPeriodEnd`; `Payment` ledger.

## Verification contract (per feature)
1. Build it → 2. `npm run typecheck` + `npm run lint` → 3. New Playwright spec for the feature
→ 4. Run it (fix loop until green) → 5. Screenshot into `docs/screenshots-v2/` →
6. Tick the box in `docs/V2-PROGRESS.md` with evidence → next feature.
Final: full E2E suite (v1 + v2 specs) green, `npm run build` green.
