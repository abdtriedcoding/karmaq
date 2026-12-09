import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import { loggedInPage, uniq, uniqEmail } from "../helpers";

const WEBHOOK_SECRET = "whsec_test_e2e";

function signStripePayload(payload: string): string {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHmac("sha256", WEBHOOK_SECRET)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  return `t=${timestamp},v1=${signature}`;
}

// PAYMENTS DISABLED (2026-12-10, see docs/PAYMENTS-DISABLED.md):
// PAYMENTS_ENABLED=false in src/lib/plans.ts. The app is free — no group cap,
// no subscribe/cancel UI, no Billing link in the header. The Stripe webhook
// test below still guards the dormant webhook code for future re-enabling.
// When re-enabling payments, restore the previous assertions (3-group cap,
// demo subscribe -> Pro, cancel -> period-end, reactivate) from git history
// of this file / docs/PAYMENTS-DISABLED.md.
test.describe("v2 payments / subscriptions (DISABLED — free app)", () => {
  test("no group cap, no purchase UI, billing page explains payments are off", async ({ browser }) => {
    const outsider = await loggedInPage(browser, "outsider");

    // More than the old Free limit of 3 groups: all succeed while disabled.
    for (let i = 1; i <= 4; i += 1) {
      await outsider.goto("/groups/new");
      await outsider.getByTestId("group-name").fill(uniq(`Free Group ${i}`));
      await outsider.getByTestId("create-group-submit").click();
      await expect(outsider).toHaveURL(/\/groups\/[^/]+$/);
      await expect(outsider.getByTestId("group-limit-error")).toHaveCount(0);
    }

    // Header hides the Billing link while payments are disabled.
    await outsider.goto("/groups");
    await expect(outsider.getByTestId("billing-link")).toHaveCount(0);

    // /billing still resolves (in case of old links) but offers no purchase controls.
    await outsider.goto("/billing");
    await expect(outsider.getByTestId("payments-disabled-notice")).toContainText("completely free");
    await expect(outsider.getByTestId("billing-subscribe-btn")).toHaveCount(0);
    await expect(outsider.getByTestId("billing-cancel-btn")).toHaveCount(0);
    await expect(outsider.getByTestId("billing-reactivate-btn")).toHaveCount(0);
    await outsider.screenshot({ path: "docs/screenshots-v2/06-billing-disabled.png", fullPage: true });
  });

  // Dormant-code guard: the webhook route stays functional (signature check +
  // activation) so re-enabling payments later is a flag flip, not a rebuild.
  test("stripe webhook rejects bad signatures and activates Pro on checkout.session.completed", async ({ browser }) => {
    // Fresh user joins Watson and asks a question so we can learn their userId.
    const context = await browser.newContext();
    const page = await context.newPage();
    const email = uniqEmail("webhook");
    await page.goto("/signup");
    await page.getByTestId("signup-name").fill("Webhook User");
    await page.getByTestId("signup-email").fill(email);
    await page.getByTestId("signup-password").fill("Password123!");
    await page.getByTestId("signup-submit").click();
    await expect(page).toHaveURL(/\/groups$/);

    // Create their own group (independent of the seeded Watson invite code,
    // which earlier specs in the full suite may regenerate).
    await page.goto("/groups/new");
    await page.getByTestId("group-name").fill(uniq("Webhook Group"));
    await page.getByTestId("create-group-submit").click();
    await expect(page).toHaveURL(/\/groups\/[^/]+$/);
    // /groups/new also matches the pattern during the redirect — wait for the
    // group page itself before reading the id from the URL.
    await expect(page.getByTestId("ask-question-btn")).toBeVisible();
    await expect(page).not.toHaveURL(/\/groups\/new(\?|$)/);
    const groupId = page.url().split("/").pop();

    await page.getByTestId("ask-question-btn").click();
    await page.getByTestId("question-title").fill(uniq("Webhook probe question"));
    await page.getByTestId("question-body").fill("Body for webhook probe.");
    await page.getByTestId("ask-submit").click();
    const authorHref = await page.locator('a[href*="/members/"]').first().getAttribute("href");
    expect(authorHref).toContain(`/groups/${groupId}/members/`);
    const userId = authorHref!.split("/members/").pop();
    expect(userId).toBeTruthy();

    // Unsigned payloads are rejected.
    const bad = await page.request.post("/api/stripe/webhook", {
      data: { type: "checkout.session.completed", data: { object: { id: "cs_bad", metadata: { userId } } } },
      headers: { "content-type": "application/json" },
    });
    expect(bad.status()).toBe(400);

    // Properly signed checkout completion activates Pro + records a paid Stripe payment.
    const eventPayload = JSON.stringify({
      id: "evt_test_1",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_1",
          client_reference_id: userId,
          customer: "cus_test_1",
          subscription: "sub_test_1",
          metadata: { userId, plan: "pro" },
        },
      },
    });
    const good = await page.request.post("/api/stripe/webhook", {
      data: eventPayload,
      headers: {
        "content-type": "application/json",
        "stripe-signature": signStripePayload(eventPayload),
      },
    });
    expect(good.status()).toBe(200);

    await page.goto("/billing");
    await expect(page.getByTestId("current-plan")).toHaveText("Pro");
    const row = page.getByTestId("payment-row").filter({ hasText: "stripe" }).first();
    await expect(row).toContainText("paid");
  });
});

test.describe("v2 PWA (native-app experience)", () => {
  test("manifest, icons, service worker file and offline page are served", async ({ page }) => {
    const manifestRes = await page.request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.name).toContain("KarmaQ");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/groups");
    const sizes = (manifest.icons as { sizes: string }[]).map((i) => i.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");

    for (const icon of ["/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"]) {
      const res = await page.request.get(icon);
      expect(res.status(), icon).toBe(200);
      const body = await res.body();
      // PNG signature
      expect([...body.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    }

    const swRes = await page.request.get("/sw.js");
    expect(swRes.status()).toBe(200);
    const swText = await swRes.text();
    expect(swText).toContain("addEventListener");
    expect(swText).toContain("/offline");

    await page.goto("/offline");
    await expect(page.getByTestId("offline-heading")).toHaveText("You are offline");
  });

  test("iOS Safari visitors see the Add-to-Home-Screen install hint", async ({ browser }) => {
    const context = await browser.newContext({
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    const page = await context.newPage();
    await page.goto("/login");
    await page.getByTestId("login-email").fill("member@karmaq.test");
    await page.getByTestId("login-password").fill("Password123!");
    await page.getByTestId("login-submit").click();
    await expect(page).toHaveURL(/\/groups$/);
    await expect(page.getByTestId("pwa-ios-hint")).toBeVisible();
    await page.screenshot({ path: "docs/screenshots-v2/07-pwa-install-ios.png", fullPage: true });
  });
});
