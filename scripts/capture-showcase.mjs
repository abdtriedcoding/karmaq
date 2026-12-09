import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PORT = 3105;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.resolve("docs/screenshots");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Server at ${url} did not start within ${timeoutMs}ms`);
}

async function login(page, email, password = "Password123!") {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle", timeout: 45_000 });
  await page.getByTestId("login-email").fill(email);
  await page.getByTestId("login-password").fill(password);
  await page.getByTestId("login-submit").click();
  await page.waitForURL(/\/groups$/, { timeout: 30_000 });
  await page.waitForLoadState("networkidle");
}

async function shot(page, filename, fullPage = true) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(250);
  const target = path.join(OUT_DIR, filename);
  await page.screenshot({ path: target, fullPage });
  console.log(`Captured: ${filename}`);
}

async function main() {
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    env: {
      ...process.env,
      DATABASE_URL: "file:./dev.db",
      AUTH_SECRET: "dev-secret-change-in-production-karmaq",
      AUTH_URL: BASE_URL,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stderr.on("data", (d) => process.stderr.write(`[next] ${d}`));

  const errors = [];
  let browser;

  try {
    await waitForServer(`${BASE_URL}/login`);
    console.log(`KarmaQ server ready at ${BASE_URL}`);

    browser = await chromium.launch({ headless: true });

    const attachMonitor = (ctx, page, label) => {
      ctx.setDefaultTimeout(60_000);
      ctx.setDefaultNavigationTimeout(60_000);
      page.on("pageerror", (err) => errors.push(`[pageerror:${label}] ${err.message}`));
      page.on("response", (res) => {
        if (res.status() >= 500) errors.push(`[500:${label}] ${res.status()} ${res.url()}`);
      });
    };

    // =========================================================================
    // 1. PUBLIC & AUTH FLOWS
    // =========================================================================
    const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const guest = await guestCtx.newPage();
    attachMonitor(guestCtx, guest, "guest");

    await guest.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await guest.getByRole("heading", { name: /Study groups where good answers rise/i }).waitFor();
    await shot(guest, "01-landing-page.png", false);

    await guest.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await shot(guest, "02-login-page.png", false);

    // Test invalid password alert
    await guest.getByTestId("login-email").fill("member@karmaq.test");
    await guest.getByTestId("login-password").fill("WrongPass!");
    await guest.getByTestId("login-submit").click();
    await guest.getByRole("alert").filter({ hasText: "Invalid" }).waitFor();
    await shot(guest, "03-login-validation-error.png", false);

    await guest.goto(`${BASE_URL}/signup`, { waitUntil: "networkidle" });
    await guest.getByTestId("signup-name").fill("Maya Verma");
    await guest.getByTestId("signup-email").fill("maya.verma@karmaq.test");
    await guest.getByTestId("signup-batch").fill("Batch 2026, CSE");
    await shot(guest, "04-signup-page.png", false);
    await guestCtx.close();

    // =========================================================================
    // 2. MEMBER FLOWS (Rahul Member)
    // =========================================================================
    const memberCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const member = await memberCtx.newPage();
    attachMonitor(memberCtx, member, "member");

    await login(member, "member@karmaq.test");
    await shot(member, "05-my-groups-dashboard.png", true);

    // Create group form preview
    await member.goto(`${BASE_URL}/groups/new`, { waitUntil: "networkidle" });
    await member.getByTestId("group-name").fill("Cloud & DevOps Cohort");
    await member.getByTestId("group-icon").selectOption("🚀");
    await member.getByTestId("group-description").fill("Docker, Kubernetes, CI/CD pipelines, and cloud deployment Q&A.");
    await member.getByTestId("group-rules").fill("Share reproduction steps and anonymized YAML configs.");
    await shot(member, "06-create-group-form.png", false);

    // Invite preview & join flow (System Design Lab - SYSDESIGN)
    await member.goto(`${BASE_URL}/groups/join/SYSDESIGN`, { waitUntil: "networkidle" });
    await member.getByRole("heading", { name: "System Design Lab" }).waitFor();
    await shot(member, "07-invite-link-preview.png", false);

    // Actually test joining and leaving System Design Lab
    await member.getByTestId("join-confirm-btn").click();
    await member.waitForURL(/\/groups\/[^/]+$/, { timeout: 15_000 });
    await member.getByTestId("ask-question-btn").waitFor();
    await member.getByTestId("leave-group-btn").click();
    await member.waitForURL(/\/groups$/, { timeout: 15_000 });

    // Open Watson Cohort
    await member.getByTestId("group-card").filter({ hasText: "Watson Cohort" }).first().click();
    await member.waitForURL(/\/groups\/[^/]+$/, { timeout: 15_000 });
    const watsonUrl = member.url();
    const watsonId = watsonUrl.split("/").pop();
    assert(watsonId, "Expected watsonId");

    // Feed: Newest + Pinned
    await member.getByTestId("pinned-section").waitFor();
    await shot(member, "08-group-feed-newest-pinned.png", true);

    // Feed: Trending
    await member.getByTestId("filter-trending").click();
    await member.waitForURL(/filter=trending/);
    await shot(member, "09-group-feed-trending.png", true);

    // Feed: Unanswered
    await member.getByTestId("filter-unanswered").click();
    await member.waitForURL(/filter=unanswered/);
    await shot(member, "10-group-feed-unanswered.png", true);

    // Feed: Solved
    await member.getByTestId("filter-solved").click();
    await member.waitForURL(/filter=solved/);
    await shot(member, "11-group-feed-solved.png", true);

    // Search
    await member.goto(watsonUrl, { waitUntil: "networkidle" });
    await member.getByTestId("search-input").fill("nextjs");
    await member.getByTestId("search-btn").click();
    await member.waitForURL(/q=nextjs/);
    await shot(member, "12-group-search-results.png", true);

    // Rich Question Detail (Hydration failed - solved, 2 answers, upvoted)
    await member.goto(watsonUrl, { waitUntil: "networkidle" });
    await member.getByTestId("question-card").filter({ hasText: "Hydration failed" }).first().click();
    await member.waitForURL(/\/questions\/[^/]+$/);
    await member.getByTestId("solved-badge").waitFor();
    await shot(member, "13-question-detail-solved.png", true);

    // Auth.js Question Detail (has both upvoted answer and downvoted answer)
    await member.goto(watsonUrl, { waitUntil: "networkidle" });
    await member.getByTestId("question-card").filter({ hasText: "Auth.js v5" }).first().click();
    await member.waitForURL(/\/questions\/[^/]+$/);
    await shot(member, "14-question-detail-voting.png", true);

    // Ask Question Form + Live Core Loop (Ask -> Answer -> Upvote -> Accept)
    await member.goto(`${BASE_URL}/groups/${watsonId}/questions/new`, { waitUntil: "networkidle" });
    const liveTitle = "How to handle optimistic UI updates with Next.js Server Actions?";
    await member.getByTestId("question-title").fill(liveTitle);
    await member.getByTestId("question-body").fill(
      "When a user clicks the upvote button on an answer, I want instant visual feedback before the SQLite transaction finishes. Should I use React 19 `useOptimistic` or rely on `useFormStatus` pending state?"
    );
    await member.getByTestId("question-tags").fill("nextjs, react, forms");
    await shot(member, "15-ask-question-form.png", false);

    await member.getByTestId("ask-submit").click();
    await member.waitForURL(new RegExp(`/groups/${watsonId}/questions/(?!new$)[^/]+$`));
    const liveQuestionUrl = member.url();

    // Edit question screen capture + verification
    await member.getByTestId("edit-question-btn").click();
    await member.waitForURL(/\/edit$/);
    await shot(member, "16-edit-question.png", false);
    await member.getByTestId("edit-question-submit").click();
    await member.waitForURL(new RegExp(`/groups/${watsonId}/questions/[^/]+$`));

    // =========================================================================
    // 3. HELPER FLOWS (Priya Helper answers & votes)
    // =========================================================================
    const helperCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const helper = await helperCtx.newPage();
    attachMonitor(helperCtx, helper, "helper");
    await login(helper, "helper@karmaq.test");

    await helper.goto(liveQuestionUrl, { waitUntil: "networkidle" });
    const helperAnswer =
      "Use `useFormStatus()` for immediate disabled/loading feedback on simple forms, and wrap your vote counter in React 19 `useOptimistic()` when you want instant score + active state updates that automatically reconcile if the Server Action revalidates.";
    await helper.getByTestId("answer-body").fill(helperAnswer);
    await helper.getByTestId("answer-submit").click();
    await helper.getByTestId("answer-item").filter({ hasText: "useOptimistic" }).waitFor();
    await shot(helper, "17-helper-answered-question.png", true);

    // Back to Rahul Member: Upvote + Mark as Accepted!
    await member.goto(liveQuestionUrl, { waitUntil: "networkidle" });
    const ansItem = member.getByTestId("answer-item").filter({ hasText: "useOptimistic" });
    await ansItem.getByTestId(/answer-vote-.*-up/).click();
    await ansItem.getByTestId(/answer-vote-.*-score/).filter({ hasText: "1" }).waitFor();
    await ansItem.getByTestId("accept-answer-btn").click();
    await ansItem.getByTestId("accepted-badge").waitFor();
    await shot(member, "18-accepted-answer-solved-badge.png", true);

    // Leaderboard All-Time & This Week
    await member.goto(`${BASE_URL}/groups/${watsonId}/leaderboard`, { waitUntil: "networkidle" });
    await shot(member, "19-leaderboard-all-time.png", true);

    await member.getByTestId("leaderboard-week").click();
    await member.waitForURL(/range=week/);
    await shot(member, "20-leaderboard-this-week.png", true);

    // Members Directory & Member Group Profile (Priya Helper)
    await member.goto(`${BASE_URL}/groups/${watsonId}/members`, { waitUntil: "networkidle" });
    await shot(member, "21-members-directory.png", true);

    await member.getByTestId("member-row").filter({ hasText: "Priya Helper" }).first().getByTestId("member-name").click();
    await member.waitForURL(/\/members\/[^/]+$/);
    await member.getByTestId("member-profile").waitFor();
    await shot(member, "22-member-group-profile.png", true);

    // Personal Profile (multi-group per-group karma)
    await member.goto(`${BASE_URL}/profile`, { waitUntil: "networkidle" });
    await shot(member, "23-personal-profile.png", true);

    // Notifications (unread + mark all read check)
    await member.goto(`${BASE_URL}/notifications`, { waitUntil: "networkidle" });
    await member.getByTestId("unread-badge").waitFor();
    await shot(member, "24-notifications-unread.png", true);

    // Verify Mark all read works
    await member.getByTestId("mark-all-read-btn").click();
    await member.getByTestId("unread-badge").waitFor({ state: "detached", timeout: 15_000 });
    const unreadCount = await member.getByTestId("unread-badge").count();
    assert.equal(unreadCount, 0, "Expected unread badge to disappear after mark all read");

    // Non-admin guard check
    await member.goto(`${BASE_URL}/groups/${watsonId}/settings`, { waitUntil: "networkidle" });
    assert(!member.url().includes("/settings"), "Non-admin should be redirected away from settings");

    await helperCtx.close();
    await memberCtx.close();

    // =========================================================================
    // 4. ADMIN FLOWS (Asha Admin: moderation, pin, settings, reports)
    // =========================================================================
    const adminCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const admin = await adminCtx.newPage();
    attachMonitor(adminCtx, admin, "admin");
    await login(admin, "admin@karmaq.test");

    // Admin view on question detail (Pin/Unpin, Delete controls)
    await admin.goto(liveQuestionUrl, { waitUntil: "networkidle" });
    await admin.getByTestId("pin-question-btn").waitFor();
    await shot(admin, "25-admin-question-controls.png", true);

    // Admin view on Members (Remove button visible)
    await admin.goto(`${BASE_URL}/groups/${watsonId}/members`, { waitUntil: "networkidle" });
    await shot(admin, "26-admin-members-moderation.png", true);

    // Admin Group Settings & Invite Link
    await admin.goto(`${BASE_URL}/groups/${watsonId}/settings`, { waitUntil: "networkidle" });
    await shot(admin, "27-admin-group-settings.png", true);

    // Admin Reports Queue
    await admin.goto(`${BASE_URL}/groups/${watsonId}/reports`, { waitUntil: "networkidle" });
    await admin.getByTestId("report-row").first().waitFor();
    await shot(admin, "28-admin-reports-queue.png", true);

    // =========================================================================
    // 5. MOBILE RESPONSIVE VERIFICATION (390x844)
    // =========================================================================
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobile = await mobileCtx.newPage();
    attachMonitor(mobileCtx, mobile, "mobile");
    await login(mobile, "member@karmaq.test");

    await mobile.goto(watsonUrl, { waitUntil: "networkidle" });
    const mobileOverflow = await mobile.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert(
      mobileOverflow.scrollWidth <= mobileOverflow.innerWidth,
      `Mobile horizontal overflow detected: scrollWidth=${mobileOverflow.scrollWidth} > innerWidth=${mobileOverflow.innerWidth}`,
    );
    const signOutBox = await mobile.getByTestId("sign-out").boundingBox();
    assert(signOutBox && signOutBox.x + signOutBox.width <= 390, "Sign-out button clipped on 390px mobile viewport");
    await shot(mobile, "29-mobile-group-feed.png", false);

    await mobile.goto(liveQuestionUrl, { waitUntil: "networkidle" });
    await shot(mobile, "30-mobile-question-detail.png", false);

    await mobileCtx.close();
    await adminCtx.close();

    if (errors.length > 0) {
      throw new Error(`Browser errors detected:\n${errors.join("\n")}`);
    }
    console.log("ALL FLOWS PASSED & 30 SCREENSHOTS CAPTURED WITH ZERO ERRORS!");
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server.pid) {
      try {
        execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: "ignore" });
      } catch {
        // already stopped
      }
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
