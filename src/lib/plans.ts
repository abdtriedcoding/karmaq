/**
 * ── PAYMENTS ARE DISABLED (owner decision, 2026-12-10) ──────────────────────
 * KarmaQ is completely FREE right now: no paywall, no group-creation cap,
 * no subscribe/cancel UI. All Stripe/billing code below and in
 * `src/lib/actions/billing.ts`, `src/app/api/stripe/webhook/route.ts` and
 * `src/app/(protected)/billing/page.tsx` is kept INTACT but dormant behind
 * this flag — do not delete it.
 *
 * To re-enable payments (see docs/PAYMENTS-DISABLED.md for the full guide):
 *   1. Set PAYMENTS_ENABLED = true below.
 *   2. Set STRIPE_SECRET_KEY + STRIPE_PRICE_ID_PRO (+ STRIPE_WEBHOOK_SECRET)
 *      in .env and restart/redeploy.
 *   3. Re-run tests/e2e/09-v2-billing-pwa.spec.ts (update its expectations
 *      back from "disabled" to the demo/live subscribe flow).
 */
export const PAYMENTS_ENABLED = false;

export const PRO_PRICE_CENTS = 600;
export const PRO_PRICE_LABEL = "$6";
export const FREE_GROUP_LIMIT = 3;

export type PlanUser = {
  plan?: string | null;
  subscriptionStatus?: string | null;
  currentPeriodEnd?: Date | null;
};

/** Pro is effective while active/trialing, or while a canceled period has not ended yet. */
export function isProEffective(user: PlanUser, now = new Date()): boolean {
  if (user.plan !== "pro") return false;
  const status = user.subscriptionStatus ?? "none";
  if (status === "active" || status === "trialing") return true;
  if (status === "canceled") {
    return Boolean(user.currentPeriodEnd && user.currentPeriodEnd.getTime() > now.getTime());
  }
  return false;
}

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID_PRO);
}

export function stripeSecret(): string | undefined {
  return process.env.STRIPE_SECRET_KEY || undefined;
}

/** Small REST helper for Stripe (no SDK dependency). */
export async function stripeFormPost(path: string, params: Record<string, string>): Promise<Record<string, unknown>> {
  const secret = stripeSecret();
  if (!secret) throw new Error("STRIPE_SECRET_KEY is not set");
  const body = new URLSearchParams(params).toString();
  const res = await fetch(`https://api.stripe.com${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg = (data.error as { message?: string } | undefined)?.message ?? `Stripe error ${res.status}`;
    throw new Error(msg);
  }
  return data;
}
