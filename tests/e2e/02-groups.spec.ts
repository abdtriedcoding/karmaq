import { test, expect } from "@playwright/test";
import { USERS, login, loggedInPage, openWatsonGroup, uniq, uniqEmail, GROUP_CODE } from "../helpers";

// `login` is part of the shared helper import contract; these specs log in
// via `loggedInPage` (fresh context per test).
void login;

test("admin creates a group and sees a non-empty invite code in settings", async ({ browser }) => {
  const page = await loggedInPage(browser, "admin");
  try {
    const groupName = uniq("E2E Group");
    const description = uniq("Created by a Playwright test");

    await page.goto("/groups/new");
    await page.getByTestId("group-name").fill(groupName);
    await page.getByTestId("group-description").fill(description);
    await page.getByTestId("create-group-submit").click();

    // Wait for the group page itself: /groups/new also matches /groups/[^/]+$/ while the redirect is in flight.
    await expect(page.getByRole("heading", { name: groupName })).toBeVisible();
    await expect(page).toHaveURL(/\/groups\/[^/]+$/);
    expect(page.url()).not.toMatch(/\/groups\/new(\?|$)/);
    const groupId = page.url().split("/").pop();
    expect(groupId).toBeTruthy();

    await expect(page.getByRole("heading", { name: groupName })).toBeVisible();

    await page.goto(`/groups/${groupId}/settings`);
    const inviteCodeEl = page.getByTestId("invite-code");
    await expect(inviteCodeEl).toBeVisible();
    const inviteCode = (await inviteCodeEl.innerText()).trim();
    expect(inviteCode.length).toBeGreaterThan(0);
    // Captured code is the same one shown in the shareable invite link.
    await expect(page.getByTestId("invite-link")).toContainText(inviteCode);
  } finally {
    await page.context().close();
  }
});

test("outsider joins Watson Cohort via the preview link", async ({ browser }) => {
  const page = await loggedInPage(browser, "outsider");
  try {
    await page.goto(`/groups/join/${GROUP_CODE}`);
    await expect(page.getByRole("heading", { name: "Watson Cohort" })).toBeVisible();

    await page.getByTestId("join-confirm-btn").click();

    await expect(page).toHaveURL(/\/groups\/[^/]+$/);
    expect(page.url()).not.toMatch(/\/groups\/join\//);
    await expect(page.getByTestId("ask-question-btn")).toBeVisible();
  } finally {
    await page.context().close();
  }
});

test("invalid invite code shows a not-found alert on /groups", async ({ browser }) => {
  const page = await loggedInPage(browser, "outsider");
  try {
    await page.goto("/groups");
    await page.getByTestId("join-code-input").fill("NOPE1234");
    await page.getByTestId("join-group-btn").click();

    // Scope to our message: Next also renders a (hidden) route-announcer with role=alert.
    const alert = page.getByRole("alert").filter({ hasText: "not found" });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText("not found");
  } finally {
    await page.context().close();
  }
});

test("non-member is blocked from the group page and from settings", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  // The seeded outsider joins Watson Cohort in the test above and all specs
  // share one DB, so a literal outsider page would already be a member here.
  // Use a freshly signed-up account as the non-member to keep this test
  // independent of execution order.
  const outsiderContext = await browser.newContext();
  const outsiderPage = await outsiderContext.newPage();
  try {
    const groupId = await openWatsonGroup(memberPage);

    await outsiderPage.goto("/signup");
    await outsiderPage.getByTestId("signup-name").fill(uniq("Outsider"));
    await outsiderPage.getByTestId("signup-email").fill(uniqEmail("outsider"));
    await outsiderPage.getByTestId("signup-password").fill(USERS.member.password);
    await outsiderPage.getByTestId("signup-submit").click();
    await expect(outsiderPage).toHaveURL(/\/groups$/);

    await outsiderPage.goto(`/groups/${groupId}`);
    await expect(outsiderPage).toHaveURL(/\/groups$/);

    await outsiderPage.goto(`/groups/${groupId}/settings`);
    await expect(outsiderPage).toHaveURL(/\/groups$/);
    await expect(outsiderPage.getByTestId("settings-group-name")).toBeHidden();
  } finally {
    await outsiderPage.context().close();
    await memberPage.context().close();
  }
});

test("member leaves the group and can no longer open it", async ({ browser }) => {
  const page = await loggedInPage(browser, "outsider");
  try {
    // Join first via the preview link (tests are independent). If the
    // outsider is already a member (e.g. joined by the test above on the
    // shared DB), the app redirects the preview straight to the group and
    // there is no join-confirm button to click.
    await page.goto(`/groups/join/${GROUP_CODE}`);
    await expect(page.getByRole("heading", { name: "Watson Cohort" })).toBeVisible();
    const joinConfirmBtn = page.getByTestId("join-confirm-btn");
    if (await joinConfirmBtn.isVisible()) {
      await joinConfirmBtn.click();
    }
    await expect(page).toHaveURL(/\/groups\/[^/]+$/);
    await expect(page.getByTestId("ask-question-btn")).toBeVisible();
    const groupId = page.url().split("/").pop();
    expect(groupId).toBeTruthy();

    await page.getByTestId("leave-group-btn").click();
    await expect(page).toHaveURL(/\/groups$/);

    await page.goto(`/groups/${groupId}`);
    await expect(page).toHaveURL(/\/groups$/);
  } finally {
    await page.context().close();
  }
});
