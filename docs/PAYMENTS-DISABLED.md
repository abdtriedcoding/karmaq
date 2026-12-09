# Payments — DISABLED (app is free) · handover notes for future agents

**Status since 2026-12-10 (owner decision): KarmaQ is completely free. No paywall,
no purchase UI, no group-creation limit.** All Stripe/billing code is kept intact
but dormant behind one flag. **Do not delete the payment code** — re-enabling is
designed to be a small, safe change (checklist at the bottom).

## The single switch

`PAYMENTS_ENABLED` in `src/lib/plans.ts` (currently `false`). Everything below is
gated on it. Search for `PAYMENTS_ENABLED` to find every gate.

## What is disabled, and where

| Piece | File | Behaviour while `PAYMENTS_ENABLED=false` |
|---|---|---|
| Subscribe / cancel / reactivate actions | `src/lib/actions/billing.ts` | First line: `redirect("/billing")`. Bodies (Stripe checkout + demo checkout) kept intact below the guard. |
| Group-creation cap (was: Free = max 3 groups) | `src/lib/actions/groups.ts` (`createGroupAction`) | Cap check wrapped in `PAYMENTS_ENABLED && …` → **unlimited groups for everyone**. The `?error=limit` message on the new-group page is dormant. |
| Billing page buttons | `src/app/(protected)/billing/page.tsx` | Shows `payments-disabled-notice` banner ("KarmaQ is completely free…") and a disabled "Free for everyone" button. **No** subscribe/cancel/reactivate buttons render. Demo/Stripe banners kept in code for re-enable. |
| Header "Billing" link | `src/app/(protected)/layout.tsx` | Link not rendered. Direct visits to `/billing` still work (old links/bookmarks). |
| Stripe webhook | `src/app/api/stripe/webhook/route.ts` | Code unchanged and still functional (signature verification + activation). Dormant in practice: no Stripe keys configured, nothing calls it. Header comment explains this. |

## What was "demo mode" (historical, pre-disable)

Before 2026-12-10 the same code ran in one of two modes, decided by
`stripeConfigured()` in `src/lib/plans.ts` (keys `STRIPE_SECRET_KEY` +
`STRIPE_PRICE_ID_PRO` present in env):

- **Keys set → live Stripe:** creates a Checkout Session via the Stripe REST API
  (`stripeFormPost`, no SDK), redirects the user to Stripe's hosted page (card
  never touches our server), and Stripe calls the webhook on completion.
  Money lands in the owner's Stripe account → bank payout. Our DB only stores a
  `Payment` ledger row (amount/status/provider/external IDs — never card data).
- **No keys → demo mode (what actually ran):** **no real money moved anywhere.**
  Subscribe inserted `Payment{provider:"demo", status:"paid", $6.00}` and set
  `User.plan="pro"` for 30 days — a DB-state simulation so the flow was testable.
  The page showed a violet "Demo mode" banner; it was never silent fake charging.

Screenshot `docs/screenshots-v2/06-billing-pro.png` shows that demo-mode page
(historical). `06-billing-disabled.png` shows the current free state.

## Data model (kept, do not remove)

Schema additions from the payments feature stay in `prisma/schema.prisma`:
`User.plan / subscriptionStatus / currentPeriodEnd / stripeCustomerId /
stripeSubscriptionId` and the `Payment` table. They are simply unused while
disabled (seeded founder account `admin@karmaq.test` has `plan:"pro"` — harmless).

## Tests

`tests/e2e/09-v2-billing-pwa.spec.ts`:
- "no group cap, no purchase UI…" — asserts 4 groups can be created, header has
  no Billing link, `/billing` shows the disabled notice with no purchase buttons.
- Webhook test — still exercises the dormant route: bad signature → 400, correctly
  signed `checkout.session.completed` → 200 + Pro activated + `stripe` paid row.
  (Needs `STRIPE_WEBHOOK_SECRET=whsec_test_e2e`, set by `tests/web-server.mjs`,
  `playwright.config.ts`, and the local dev-loop server env.)

## How to re-enable payments later (checklist)

1. **Stripe setup:** create account → create a $6/month recurring Price →
   copy `STRIPE_SECRET_KEY` (`sk_live_…`), `STRIPE_PRICE_ID_PRO` (`price_…`), and
   register webhook endpoint `https://<domain>/api/stripe/webhook` for events
   `checkout.session.completed`, `customer.subscription.updated`,
   `customer.subscription.deleted` → copy its `whsec_…` signing secret.
2. **Env:** set the three `STRIPE_*` vars (see `.env.example`), restart/redeploy.
   (Skip keys → demo mode returns, exactly as before.)
3. **Flag:** set `PAYMENTS_ENABLED = true` in `src/lib/plans.ts`. That's the
   only code change needed — actions, cap, buttons, header link all key off it.
4. **Tests:** restore the pre-disable assertions in
   `tests/e2e/09-v2-billing-pwa.spec.ts` (3-group cap → demo subscribe → Pro →
   4th group → cancel keeps Pro to period end → reactivate). The exact previous
   test body is in git history (`git log -p -- tests/e2e/09-v2-billing-pwa.spec.ts`).
5. **Verify:** `npm run typecheck`, `npm run lint`, `npm run test:e2e`;
   rehearse with Stripe test keys + card `4242 4242 4242 4242` before going live.

## Related decisions

- **AI stays offline/free** too (owner decision, same day): no `AI_API_KEY` set →
  built-in extractive summarizer in `src/lib/ai.ts`; LLM path dormant behind the
  env key, same pattern as above. Documented in `docs/PRD-V2.md` (F4/F5) and
  `docs/V2-PROGRESS.md`.
