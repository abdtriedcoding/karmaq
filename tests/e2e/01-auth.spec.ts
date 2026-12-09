import { test, expect } from "@playwright/test";
import { USERS, login, loggedInPage, openWatsonGroup, uniq, uniqEmail, GROUP_CODE } from "../helpers";

// `loggedInPage`, `openWatsonGroup`, and `GROUP_CODE` are part of the shared
// helper import contract for the e2e specs; they are exercised in the other
// spec files. This file uses the fixture `page` (auto-closed per test).
void loggedInPage;
void openWatsonGroup;
void GROUP_CODE;

test("sign up creates an account, lands on /groups, and persists the batch tag", async ({ page }) => {
  const name = uniq("Auth User");
  const email = uniqEmail("auth");
  // validator caps batchTag at 40 chars; uniq() keeps this well under.
  const batchTag = uniq("Batch 2026");

  await page.goto("/signup");
  await page.getByTestId("signup-name").fill(name);
  await page.getByTestId("signup-email").fill(email);
  await page.getByTestId("signup-password").fill(USERS.member.password);
  await page.getByTestId("signup-batch").fill(batchTag);
  await page.getByTestId("signup-submit").click();

  await expect(page).toHaveURL(/\/groups$/);
  // A brand-new account has no memberships yet, so empty-groups is expected;
  // accept a group card too so the assertion matches the spec contract.
  await expect(page.getByTestId("group-card").or(page.getByTestId("empty-groups"))).toBeVisible();

  await page.goto("/profile");
  await expect(page.getByTestId("profile-batch")).toHaveValue(batchTag);
});

test("login with a wrong password shows an Invalid alert", async ({ page }) => {
  await page.goto("/login");
  await page.getByTestId("login-email").fill(USERS.member.email);
  await page.getByTestId("login-password").fill("WrongPassword123!");
  await page.getByTestId("login-submit").click();

  // Scope to our message: Next also renders a (hidden) route-announcer with role=alert.
  const alert = page.getByRole("alert").filter({ hasText: "Invalid" });
  await expect(alert).toBeVisible();
  await expect(alert).toContainText("Invalid");
});

test("seeded member can log in and sign out", async ({ page }) => {
  await login(page, "member");
  await expect(page.getByTestId("sign-out")).toBeVisible();

  await page.getByTestId("sign-out").click();
  await expect(page).toHaveURL(/\/login$/);
});

test("logged-in user visiting / is redirected to /groups", async ({ page }) => {
  await login(page, "member");

  await page.goto("/");
  await expect(page).toHaveURL(/\/groups$/);
});
