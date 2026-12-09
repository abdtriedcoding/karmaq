import { Check, CreditCard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cancelSubscriptionAction, reactivateAction, subscribeAction } from "@/lib/actions/billing";
import { FREE_GROUP_LIMIT, PAYMENTS_ENABLED, PRO_PRICE_LABEL, isProEffective, stripeConfigured } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const FREE_FEATURES = [
  // While payments are disabled there is no cap at all (see PAYMENTS-DISABLED.md).
  PAYMENTS_ENABLED ? `Create up to ${FREE_GROUP_LIMIT} groups` : "Unlimited groups (free)",
  "Ask, answer, vote & earn karma",
  "Public groups, DMs, AI summaries",
];
const PRO_FEATURES = [
  "Unlimited groups",
  "Everything in Free",
  "AI summaries for every question",
  "Supports KarmaQ development",
];

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ subscribed?: string; demo?: string; canceled?: string; checkout?: string; error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const fresh = await prisma.user.findUnique({ where: { id: user.id } });
  const effectivePro = fresh ? isProEffective(fresh) : false;
  const liveStripe = stripeConfigured();

  const payments = await prisma.payment.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const ownedGroups = await prisma.group.count({ where: { createdById: user.id } });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-[28px] leading-tight font-bold tracking-tight">
          <CreditCard className="h-6 w-6 text-primary" /> Billing &amp; plan
        </h1>
        <p className="text-sm text-muted-foreground">
          You are on the{" "}
          <strong className="text-foreground" data-testid="current-plan">
            {effectivePro ? "Pro" : "Free"}
          </strong>{" "}
          plan{effectivePro && fresh?.currentPeriodEnd ? <> until {fresh.currentPeriodEnd.toLocaleDateString()}</> : null}
          {fresh?.subscriptionStatus === "canceled" && effectivePro ? " (canceled — access continues until period end)" : ""}
          . You own {ownedGroups} group{ownedGroups === 1 ? "" : "s"}.
        </p>
      </div>

      {params.subscribed && (
        <p role="status" data-testid="billing-success" className="rounded-lg bg-pine-tint px-3 py-2 text-sm text-pine-deep">
          Welcome to Pro{params.demo === "1" ? " (demo checkout — no charge)" : ""}! Unlimited groups unlocked.
        </p>
      )}
      {params.checkout === "success" && (
        <p role="status" data-testid="billing-checkout-success" className="rounded-lg bg-pine-tint px-3 py-2 text-sm text-pine-deep">
          Stripe checkout completed — your plan updates as soon as the webhook arrives (usually seconds).
        </p>
      )}
      {params.canceled && (
        <p role="status" data-testid="billing-canceled" className="rounded-lg bg-gold-bg px-3 py-2 text-sm text-gold">
          Subscription canceled. Pro features continue until the end of the current period.
        </p>
      )}
      {params.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Something went wrong with billing{params.error === "stripe" ? " (Stripe)" : ""}. Please try again.
        </p>
      )}

      {/* PAYMENTS DISABLED (2026-12-10): PAYMENTS_ENABLED=false in src/lib/plans.ts.
          The demo/Stripe banners below are kept for when payments are re-enabled. */}
      {!PAYMENTS_ENABLED ? (
        <p role="note" data-testid="payments-disabled-notice" className="rounded-lg bg-pine-tint px-3 py-2 text-sm text-pine-deep">
          KarmaQ is completely free right now — payments are turned off, so there is nothing to buy
          and no limits on how many groups you can create. (Maintainers: see <code>docs/PAYMENTS-DISABLED.md</code>.)
        </p>
      ) : !liveStripe ? (
        <p role="note" data-testid="billing-mode" className="rounded-lg bg-gold-bg px-3 py-2 text-sm text-gold">
          Demo mode: no payment processor is configured, so subscribing records a demo payment and unlocks Pro
          without charging. Set <code>STRIPE_SECRET_KEY</code> + <code>STRIPE_PRICE_ID_PRO</code> for real billing.
        </p>
      ) : (
        <p role="note" data-testid="billing-mode" className="rounded-lg bg-pine-tint px-3 py-2 text-sm text-pine-deep">
          Secure checkout via Stripe.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className={!effectivePro ? "border-primary ring-1 ring-primary/30" : undefined}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Free {!effectivePro && <Badge data-testid="plan-free-badge">Current</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="font-display text-3xl font-bold tabular-nums">$0<span className="text-sm font-normal text-muted-foreground"> / forever</span></p>
            <ul className="flex flex-col gap-1.5 text-sm">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{f}</li>
              ))}
            </ul>
            <p className="mt-auto text-xs text-muted-foreground">
              {PAYMENTS_ENABLED
                ? `${ownedGroups} of ${FREE_GROUP_LIMIT} free groups used`
                : `You own ${ownedGroups} group${ownedGroups === 1 ? "" : "s"} — no limit while free`}
            </p>
          </CardContent>
        </Card>

        <Card className={effectivePro ? "border-primary ring-1 ring-primary/30" : undefined}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Pro {effectivePro && <Badge variant="success" data-testid="plan-pro-badge">Current</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="font-display text-3xl font-bold tabular-nums">{PRO_PRICE_LABEL}<span className="text-sm font-normal text-muted-foreground"> / month</span></p>
            <ul className="flex flex-col gap-1.5 text-sm">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{f}</li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap gap-2 pt-2">
              {!PAYMENTS_ENABLED ? (
                // Disabled (free app): no purchase controls rendered at all.
                <Button type="button" disabled data-testid="payments-disabled-btn">
                  Free for everyone — no purchase needed
                </Button>
              ) : fresh?.plan === "pro" && fresh.subscriptionStatus === "canceled" ? (
                <form action={reactivateAction}>
                  <Button type="submit" data-testid="billing-reactivate-btn">Reactivate Pro</Button>
                </form>
              ) : !effectivePro ? (
                <form action={subscribeAction}>
                  <Button type="submit" data-testid="billing-subscribe-btn">
                    Subscribe to Pro{liveStripe ? "" : " (demo)"}
                  </Button>
                </form>
              ) : (
                <form action={cancelSubscriptionAction}>
                  <Button type="submit" variant="outline" className="text-red-600 hover:text-red-700" data-testid="billing-cancel-btn">
                    Cancel subscription
                  </Button>
                </form>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg tracking-tight">Payment history</CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="payments-empty">No payments yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {payments.map((p) => (
                <div key={p.id} data-testid="payment-row" className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                  <span className="font-medium capitalize">{p.plan}</span>
                  <span>{p.amountCents === 0 ? "—" : `$${(p.amountCents / 100).toFixed(2)}`}</span>
                  <Badge variant={p.status === "paid" ? "success" : p.status === "canceled" ? "warning" : "outline"}>{p.status}</Badge>
                  <span className="text-xs text-muted-foreground">{p.provider}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{p.createdAt.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
