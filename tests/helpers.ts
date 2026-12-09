import { expect, type Browser, type Page } from "@playwright/test";

export const GROUP_CODE = "WATSON26";
export const SEED_PASSWORD = "Password123!";

export const USERS = {
  admin: { name: "Asha Admin", email: "admin@karmaq.test", password: SEED_PASSWORD },
  member: { name: "Rahul Member", email: "member@karmaq.test", password: SEED_PASSWORD },
  helper: { name: "Priya Helper", email: "helper@karmaq.test", password: SEED_PASSWORD },
  outsider: { name: "Outsider One", email: "outsider@karmaq.test", password: SEED_PASSWORD },
} as const;

export type SeedUser = keyof typeof USERS;

/** UI login for a seeded user on a fresh page/context. */
export async function login(page: Page, who: SeedUser): Promise<void> {
  const user = USERS[who];
  await page.goto("/login");
  await page.getByTestId("login-email").fill(user.email);
  await page.getByTestId("login-password").fill(user.password);
  await page.getByTestId("login-submit").click();
  await expect(page).toHaveURL(/\/groups$/, { timeout: 30_000 });
}

/** Open a new browser context already logged in as the seeded user. */
export async function loggedInPage(browser: Browser, who: SeedUser): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await login(page, who);
  return page;
}

/** From /groups, open the seeded Watson group. Returns its groupId. */
export async function openWatsonGroup(page: Page): Promise<string> {
  await page.goto("/groups");
  await page
    .getByTestId("group-card")
    .filter({ hasText: "Watson Cohort" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/groups\/[^/]+$/);
  const groupId = page.url().split("/").pop();
  if (!groupId) throw new Error("Could not determine groupId from URL");
  return groupId;
}

/** Unique suffix for titles/emails so specs sharing one DB do not collide. */
export function uniq(label: string): string {
  const rand = Math.floor(Math.random() * 1_000_000).toString(36);
  return `${label} ${Date.now().toString(36)}${rand}`;
}

export function uniqEmail(prefix = "user"): string {
  const rand = Math.floor(Math.random() * 1_000_000).toString(36);
  return `${prefix}-${Date.now().toString(36)}${rand}@karmaq.test`;
}
