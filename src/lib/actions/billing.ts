"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PAYMENTS_ENABLED, PRO_PRICE_CENTS, isProEffective, stripeConfigured, stripeFormPost } from "@/lib/plans";
import { requireUser } from "@/lib/session";

// PAYMENTS DISABLED (2026-12-10): every action below immediately redirects to
// /billing while PAYMENTS_ENABLED is false in src/lib/plans.ts. The Stripe
// checkout + demo-checkout implementations are kept intact for re-enabling —
// see docs/PAYMENTS-DISABLED.md. Do not delete this code.

function periodEndFromNow(days = 30): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export async function subscribeAction(): Promise<void> {
  if (!PAYMENTS_ENABLED) redirect("/billing"); // disabled: app is free (see plans.ts)
  const user = await requireUser();
  const fresh = await prisma.user.findUnique({ where: { id: user.id } });
  if (!fresh) redirect("/login");
  if (isProEffective(fresh!)) redirect("/billing");

  if (stripeConfigured()) {
    const origin = process.env.AUTH_URL || "http://localhost:3000";
    let checkoutUrl: string | null = null;
    try {
      const session = await stripeFormPost("/v1/checkout/sessions", {
        mode: "subscription",
        "line_items[0][quantity]": "1",
        "line_items[0][price]": process.env.STRIPE_PRICE_ID_PRO as string,
        success_url: `${origin}/billing?checkout=success`,
        cancel_url: `${origin}/billing?checkout=canceled`,
        client_reference_id: user.id,
        "metadata[userId]": user.id,
        "metadata[plan]": "pro",
        ...(fresh!.stripeCustomerId ? { customer: fresh!.stripeCustomerId } : {}),
      });
      await prisma.payment.create({
        data: {
          userId: user.id,
          plan: "pro",
          amountCents: PRO_PRICE_CENTS,
          status: "pending",
          provider: "stripe",
          externalId: typeof session.id === "string" ? session.id : null,
        },
      });
      checkoutUrl = typeof session.url === "string" && session.url ? session.url : null;
    } catch {
      checkoutUrl = null;
    }
    if (checkoutUrl) redirect(checkoutUrl);
    redirect("/billing?error=stripe");
  }

  // Demo mode (no Stripe keys): record a clearly-labelled demo payment and
  // activate Pro so the flow is fully testable. Never used silently in prod —
  // the billing page shows a demo-mode banner when Stripe is not configured.
  await prisma.$transaction(async (tx) => {
    await tx.payment.create({
      data: {
        userId: user.id,
        plan: "pro",
        amountCents: PRO_PRICE_CENTS,
        status: "paid",
        provider: "demo",
      },
    });
    await tx.user.update({
      where: { id: user.id },
      data: {
        plan: "pro",
        subscriptionStatus: "active",
        currentPeriodEnd: periodEndFromNow(),
      },
    });
  });
  revalidatePath("/billing");
  redirect("/billing?subscribed=1&demo=1");
}

export async function cancelSubscriptionAction(): Promise<void> {
  if (!PAYMENTS_ENABLED) redirect("/billing"); // disabled: app is free (see plans.ts)
  const user = await requireUser();
  const fresh = await prisma.user.findUnique({ where: { id: user.id } });
  if (!fresh) redirect("/login");

  if (stripeConfigured() && fresh!.stripeSubscriptionId) {
    try {
      await stripeFormPost(`/v1/subscriptions/${fresh!.stripeSubscriptionId}`, {
        cancel_at_period_end: "true",
      });
    } catch {
      // Fall through: still mark canceled locally; Stripe webhook reconciles.
    }
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { subscriptionStatus: "canceled" },
  });
  await prisma.payment.create({
    data: {
      userId: user.id,
      plan: "pro",
      amountCents: 0,
      status: "canceled",
      provider: stripeConfigured() ? "stripe" : "demo",
      externalId: fresh!.stripeSubscriptionId ?? null,
    },
  });
  revalidatePath("/billing");
  redirect("/billing?canceled=1");
}

export async function reactivateAction(): Promise<void> {
  if (!PAYMENTS_ENABLED) redirect("/billing"); // disabled: app is free (see plans.ts)
  const user = await requireUser();
  const fresh = await prisma.user.findUnique({ where: { id: user.id } });
  if (!fresh) redirect("/login");
  // Only demo/local cancellations can be undone in place; a Stripe-canceled
  // subscription goes through a fresh checkout.
  if (stripeConfigured() && fresh!.stripeSubscriptionId) {
    redirect("/billing?error=stripe-reactivate");
  }
  await prisma.user.update({
    where: { id: user.id },
    data: {
      plan: "pro",
      subscriptionStatus: "active",
      currentPeriodEnd: fresh!.currentPeriodEnd && fresh!.currentPeriodEnd.getTime() > Date.now()
        ? fresh!.currentPeriodEnd
        : periodEndFromNow(),
    },
  });
  revalidatePath("/billing");
  redirect("/billing?subscribed=1");
}
