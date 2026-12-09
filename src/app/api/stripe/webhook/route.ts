/**
 * Stripe webhook — DORMANT while payments are disabled (2026-12-10).
 * PAYMENTS_ENABLED=false in src/lib/plans.ts: the app charges nothing and
 * Stripe has no webhook endpoint configured, so nothing calls this route.
 * The signature verification + subscription activation logic is kept intact
 * and tested (tests/e2e/09-v2-billing-pwa.spec.ts) for re-enabling — see
 * docs/PAYMENTS-DISABLED.md. Do not delete.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { PRO_PRICE_CENTS } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function verifySignature(payload: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=").map((s) => s.trim())));
  const timestamp = parts["t"];
  const signature = parts["v1"];
  if (!timestamp || !signature) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

type StripeEvent = {
  type?: string;
  data?: {
    object?: Record<string, unknown>;
  };
};

function str(v: unknown): string | undefined {
  return typeof v === "string" && v ? v : undefined;
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const payload = await req.text();
  if (!secret) {
    return Response.json({ error: "webhook secret not configured" }, { status: 400 });
  }
  if (!verifySignature(payload, req.headers.get("stripe-signature"), secret)) {
    return Response.json({ error: "bad signature" }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(payload) as StripeEvent;
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  const obj = event.data?.object ?? {};

  try {
    if (event.type === "checkout.session.completed") {
      const sessionId = str(obj.id);
      const userId =
        str((obj.metadata as Record<string, unknown> | undefined)?.userId) ??
        str(obj.client_reference_id);
      const customerId = str(obj.customer);
      const subscriptionId = str(obj.subscription);
      if (userId) {
        await prisma.$transaction(async (tx) => {
          if (sessionId) {
            await tx.payment.updateMany({
              where: { externalId: sessionId },
              data: { status: "paid" },
            });
          }
          const existingPaid = sessionId
            ? await tx.payment.findFirst({ where: { externalId: sessionId } })
            : null;
          if (!existingPaid) {
            await tx.payment.create({
              data: {
                userId,
                plan: "pro",
                amountCents: PRO_PRICE_CENTS,
                status: "paid",
                provider: "stripe",
                externalId: sessionId ?? null,
              },
            });
          }
          await tx.user.update({
            where: { id: userId },
            data: {
              plan: "pro",
              subscriptionStatus: "active",
              currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
              ...(customerId ? { stripeCustomerId: customerId } : {}),
              ...(subscriptionId ? { stripeSubscriptionId: subscriptionId } : {}),
            },
          });
        });
      }
    } else if (
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const subscriptionId = str(obj.id);
      const status = str(obj.status);
      const periodEndSec = typeof obj.current_period_end === "number" ? obj.current_period_end : undefined;
      if (subscriptionId) {
        const user = await prisma.user.findFirst({ where: { stripeSubscriptionId: subscriptionId } });
        if (user) {
          if (event.type === "customer.subscription.deleted") {
            await prisma.user.update({
              where: { id: user.id },
              data: { plan: "free", subscriptionStatus: "canceled", stripeSubscriptionId: null },
            });
          } else if (status === "active" || status === "trialing") {
            await prisma.user.update({
              where: { id: user.id },
              data: {
                plan: "pro",
                subscriptionStatus: status,
                ...(periodEndSec ? { currentPeriodEnd: new Date(periodEndSec * 1000) } : {}),
              },
            });
          } else if (status === "canceled" || status === "unpaid" || status === "incomplete_expired") {
            await prisma.user.update({
              where: { id: user.id },
              data: { subscriptionStatus: "canceled" },
            });
          }
        }
      }
    }
  } catch {
    return Response.json({ error: "handler failed" }, { status: 500 });
  }

  return Response.json({ received: true });
}
