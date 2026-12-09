import { test, expect, type Page } from "@playwright/test";
import { USERS, loggedInPage, openWatsonGroup, uniq } from "../helpers";

// Shared DB, workers=1: karma assertions are DELTA-based (read before/after).
test.setTimeout(90_000);

async function closePage(page: Page): Promise<void> {
  await page.context().close().catch(() => {});
}

async function readKarma(page: Page, groupId: string, name: string): Promise<number> {
  await page.goto(`/groups/${groupId}/members`);
  const row = page.getByTestId("member-row").filter({ hasText: name }).first();
  return Number.parseInt(await row.getByTestId("member-karma").innerText(), 10);
}

async function askQuestion(page: Page, groupId: string, title: string): Promise<string> {
  await page.goto(`/groups/${groupId}/questions/new`);
  await page.getByTestId("question-title").fill(title);
  await page.getByTestId("question-body").fill("Details for the leaderboard/profile test.");
  await page.getByTestId("question-tags").fill("css");
  await page.getByTestId("ask-submit").click();
  await expect(page.getByTestId("question-title")).toHaveText(title);
  return page.url();
}

function answerItem(page: Page, text: string) {
  return page.getByTestId("answer-item").filter({ hasText: text });
}

async function answerQuestion(page: Page, detailUrl: string, text: string): Promise<void> {
  await page.goto(detailUrl);
  await page.getByTestId("answer-body").fill(text);
  await page.getByTestId("answer-submit").click();
  await expect(answerItem(page, text)).toBeVisible();
}

test("leaderboard all-time reflects earned karma (+5 upvote, +25 accepted) and week toggle works", async ({
  browser,
}) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const before = await readKarma(memberPage, groupId, USERS.helper.name);

    const detailUrl = await askQuestion(memberPage, groupId, uniq("Leaderboard karma jump question"));
    const answerText = uniq("Leaderboard helper answer");
    await answerQuestion(helperPage, detailUrl, answerText);

    await memberPage.goto(detailUrl);
    const item = answerItem(memberPage, answerText);
    await item.getByTestId(/answer-vote-.*-up/).click();
    await expect(item.getByTestId(/answer-vote-.*-score/)).toHaveText("1");
    await item.getByTestId("accept-answer-btn").click();
    await expect(item.getByTestId("accepted-badge")).toBeVisible();

    await expect.poll(async () => readKarma(memberPage, groupId, USERS.helper.name)).toBe(before + 30);

    await memberPage.goto(`/groups/${groupId}/leaderboard`);
    const firstRow = memberPage.getByTestId("leaderboard-row").first();
    await expect(firstRow.getByTestId("leaderboard-name")).toHaveText(USERS.helper.name);
    await expect
      .poll(async () => Number.parseInt(await firstRow.getByTestId("leaderboard-score").innerText(), 10))
      .toBe(before + 30);

    await memberPage.getByTestId("leaderboard-week").click();
    await expect(memberPage).toHaveURL(/range=week$/);
    const helperWeekScore = memberPage
      .getByTestId("leaderboard-row")
      .filter({ hasText: USERS.helper.name })
      .getByTestId("leaderboard-score");
    await expect
      .poll(async () => Number.parseInt(await helperWeekScore.innerText(), 10))
      .toBeGreaterThanOrEqual(30);
  } finally {
    await closePage(helperPage);
    await closePage(memberPage);
  }
});

test("member profile shows karma and accepted-answer stats after earning them", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const before = await readKarma(memberPage, groupId, USERS.helper.name);

    const detailUrl = await askQuestion(memberPage, groupId, uniq("Profile stats question"));
    const answerText = uniq("Profile helper answer");
    await answerQuestion(helperPage, detailUrl, answerText);

    await memberPage.goto(detailUrl);
    await answerItem(memberPage, answerText).getByTestId("accept-answer-btn").click();
    await expect.poll(async () => readKarma(memberPage, groupId, USERS.helper.name)).toBe(before + 25);

    await memberPage.goto(`/groups/${groupId}/members`);
    await memberPage
      .getByTestId("member-row")
      .filter({ hasText: USERS.helper.name })
      .first()
      .getByTestId("member-name")
      .click();
    await expect(memberPage).toHaveURL(/\/members\/[^/]+$/);
    await expect(memberPage.getByTestId("member-profile")).toBeVisible();

    const karmaStat = memberPage.getByTestId("profile-stat").first();
    await expect
      .poll(async () => Number.parseInt(await karmaStat.innerText(), 10))
      .toBe(before + 25);

    const acceptedStat = memberPage
      .getByTestId("profile-stat")
      .filter({ hasText: "Accepted" })
      .first();
    await expect
      .poll(async () => Number.parseInt(await acceptedStat.innerText(), 10))
      .toBeGreaterThanOrEqual(1);
  } finally {
    await closePage(helperPage);
    await closePage(memberPage);
  }
});

test("admin edits settings, regenerates invite, and removes a member", async ({ browser }) => {
  const adminPage = await loggedInPage(browser, "admin");
  const outsiderPage = await loggedInPage(browser, "outsider");
  try {
    const groupId = await openWatsonGroup(adminPage);

    // Edit group description in settings; it shows in the group header.
    const newDesc = uniq("Updated cohort description");
    await adminPage.goto(`/groups/${groupId}/settings`);
    await adminPage.getByTestId("settings-group-description").fill(newDesc);
    await adminPage.getByTestId("settings-save-btn").click();
    await expect(adminPage.getByTestId("settings-saved")).toBeVisible();
    await adminPage.goto(`/groups/${groupId}`);
    await expect(adminPage.getByText(newDesc)).toBeVisible();

    // Regenerate invite: old code dies, new code joins.
    await adminPage.goto(`/groups/${groupId}/settings`);
    const oldCode = (await adminPage.getByTestId("invite-code").innerText()).trim();
    await adminPage.getByTestId("regenerate-invite-btn").click();
    await expect
      .poll(async () => (await adminPage.getByTestId("invite-code").innerText()).trim())
      .not.toBe(oldCode);
    const newCode = (await adminPage.getByTestId("invite-code").innerText()).trim();

    await outsiderPage.goto(`/groups/join/${oldCode}`);
    await expect(outsiderPage.getByText("Invite link not found")).toBeVisible();

    await outsiderPage.goto(`/groups/join/${newCode}`);
    await expect(outsiderPage.getByRole("heading", { name: "Watson Cohort" })).toBeVisible();
    await outsiderPage.getByTestId("join-confirm-btn").click();
    await expect(outsiderPage).toHaveURL(new RegExp(`/groups/${groupId}$`));

    // Admin removes the outsider; access is revoked.
    await adminPage.goto(`/groups/${groupId}/members`);
    const row = adminPage.getByTestId("member-row").filter({ hasText: "Outsider One" });
    await expect(row).toBeVisible();
    await row.getByTestId("remove-member-btn").click();
    await expect(row).toHaveCount(0);

    await outsiderPage.goto(`/groups/${groupId}`);
    await expect(outsiderPage).toHaveURL(/\/groups$/);
  } finally {
    await closePage(outsiderPage);
    await closePage(adminPage);
  }
});
