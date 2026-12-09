import { test, expect, type Page } from "@playwright/test";
import { USERS, loggedInPage, openWatsonGroup, uniq } from "../helpers";

// Shared DB, workers=1: every test creates its OWN question/answer with uniq
// text. Karma is per-group and shared across specs, so ALL karma assertions
// are DELTA-based (read before/after), never absolute. Async server-action
// updates are awaited with web-first assertions / expect.poll (no sleeps).
test.setTimeout(120_000);

async function closePage(page: Page): Promise<void> {
  await page.context().close().catch(() => {});
}

/** Ask a question as the user on `page`; returns the detail URL. */
async function askQuestion(page: Page, groupId: string, title: string): Promise<string> {
  await page.goto(`/groups/${groupId}/questions/new`);
  await page.getByTestId("question-title").fill(title);
  await page
    .getByTestId("question-body")
    .fill("Body for a voting/karma scenario created by the test.");
  await page.getByTestId("question-tags").fill("css");
  await page.getByTestId("ask-submit").click();
  await expect(page).toHaveURL(new RegExp(`/groups/${groupId}/questions/(?!new$)[^/]+$`));
  await expect(page.getByTestId("question-title")).toHaveText(title);
  return page.url();
}

/** Answer locator scoped to the answer-item containing `text`. */
function answerItem(page: Page, text: string) {
  return page.getByTestId("answer-item").filter({ hasText: text });
}

/** Post an answer on the detail page at `detailUrl` as the user on `page`. */
async function answerQuestion(page: Page, detailUrl: string, text: string): Promise<void> {
  await page.goto(detailUrl);
  await page.getByTestId("answer-body").fill(text);
  await page.getByTestId("answer-submit").click();
  await expect(answerItem(page, text)).toBeVisible();
}

/** Read a member's per-group karma from the members page (navigates `page`). */
async function readKarma(page: Page, groupId: string, name: string): Promise<number> {
  await page.goto(`/groups/${groupId}/members`);
  const row = page.getByTestId("member-row").filter({ hasText: name }).first();
  await expect(row).toBeVisible();
  const text = (await row.getByTestId("member-karma").innerText()).trim();
  const value = parseInt(text, 10);
  if (Number.isNaN(value)) throw new Error(`Could not parse karma "${text}" for ${name}`);
  return value;
}

/** Poll the members page until `name`'s karma reads `expected`. */
async function expectKarma(
  page: Page,
  groupId: string,
  name: string,
  expected: number,
): Promise<void> {
  await expect.poll(async () => readKarma(page, groupId, name), { timeout: 15_000 }).toBe(expected);
}

test("question vote toggles: upvote, toggle off, then downvote", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Question vote toggle target");
    const detailUrl = await askQuestion(memberPage, groupId, title);

    await helperPage.goto(detailUrl);
    const score = helperPage.getByTestId("question-vote-score");
    await expect(score).toHaveText("0");

    // Upvote -> 1
    await helperPage.getByTestId("question-vote-up").click();
    await expect(score).toHaveText("1");

    // Same vote again toggles it off -> 0
    await helperPage.getByTestId("question-vote-up").click();
    await expect(score).toHaveText("0");

    // Downvote from the neutral state -> -1
    await helperPage.getByTestId("question-vote-down").click();
    await expect(score).toHaveText("-1");
  } finally {
    await closePage(helperPage);
    await closePage(memberPage);
  }
});

test("no self-vote UI on own question", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Own question without vote buttons");
    await askQuestion(memberPage, groupId, title);

    await expect(memberPage.getByTestId("question-vote-readonly")).toBeVisible();
    await expect(memberPage.getByTestId("question-vote-up")).toHaveCount(0);
    await expect(memberPage.getByTestId("question-vote-down")).toHaveCount(0);
  } finally {
    await closePage(memberPage);
  }
});

test("answer vote karma delta: upvote +5, switching to downvote nets -7", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Answer vote karma target");
    const detailUrl = await askQuestion(memberPage, groupId, title);

    const answerText = uniq("Helper answer for karma check");
    await answerQuestion(helperPage, detailUrl, answerText);

    // Karma BEFORE any vote on this answer (delta baseline).
    const before = await readKarma(helperPage, groupId, USERS.helper.name);

    await memberPage.goto(detailUrl);
    const item = answerItem(memberPage, answerText);
    const score = item.getByTestId(/answer-vote-.*-score/);
    await expect(score).toHaveText("0");

    // Upvote: score 1, helper karma +5.
    await item.getByTestId(/answer-vote-.*-up/).click();
    await expect(score).toHaveText("1");
    await expectKarma(helperPage, groupId, USERS.helper.name, before + 5);

    // Switch to downvote: score -1, karma moves -7 from the upvoted state
    // (remove +5 upvote effect, apply -2 downvote effect) => before - 2.
    // The app clamps karma at 0 (adjustKarma), hence the Math.max floor.
    await memberPage.goto(detailUrl);
    const itemAfterReload = answerItem(memberPage, answerText);
    await itemAfterReload.getByTestId(/answer-vote-.*-down/).click();
    await expect(itemAfterReload.getByTestId(/answer-vote-.*-score/)).toHaveText("-1");
    await expectKarma(helperPage, groupId, USERS.helper.name, Math.max(0, before - 2));
  } finally {
    await closePage(helperPage);
    await closePage(memberPage);
  }
});

test("accepted answer karma transfers +25 when the accepted answer changes", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  const adminPage = await loggedInPage(browser, "admin");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Accepted answer karma target");
    const detailUrl = await askQuestion(memberPage, groupId, title);

    // Baselines for both would-be answer authors.
    const helperBefore = await readKarma(memberPage, groupId, USERS.helper.name);
    const adminBefore = await readKarma(memberPage, groupId, USERS.admin.name);

    // Helper answers; member accepts it.
    const helperText = uniq("Helper answer to be accepted first");
    await answerQuestion(helperPage, detailUrl, helperText);

    await memberPage.goto(detailUrl);
    const helperItem = answerItem(memberPage, helperText);
    await helperItem.getByTestId("accept-answer-btn").click();
    await expect(helperItem.getByTestId("accepted-badge")).toBeVisible();

    // Feed (solved filter) shows this question with a solved badge.
    await memberPage.goto(`/groups/${groupId}?filter=solved`);
    const solvedCard = memberPage.getByTestId("question-card").filter({ hasText: title });
    await expect(solvedCard).toBeVisible();
    await expect(solvedCard.getByTestId("solved-badge")).toBeVisible();

    await expectKarma(memberPage, groupId, USERS.helper.name, helperBefore + 25);

    // Admin answers the same question; member accepts the admin answer
    // instead: helper loses the +25, admin gains +25.
    const adminText = uniq("Admin answer to be accepted second");
    await answerQuestion(adminPage, detailUrl, adminText);

    await memberPage.goto(detailUrl);
    const adminItem = answerItem(memberPage, adminText);
    await adminItem.getByTestId("accept-answer-btn").click();
    await expect(adminItem.getByTestId("accepted-badge")).toBeVisible();
    await expect(
      answerItem(memberPage, helperText).getByTestId("accepted-badge"),
    ).toHaveCount(0);

    await expectKarma(memberPage, groupId, USERS.helper.name, helperBefore);
    await expectKarma(memberPage, groupId, USERS.admin.name, adminBefore + 25);

    // Unaccept: accepted badge gone, admin karma back to baseline.
    // (expectKarma left this page on /members — navigate back to the question first.)
    await memberPage.goto(detailUrl);
    const adminItemNow = answerItem(memberPage, adminText);
    await adminItemNow.getByTestId("unaccept-answer-btn").click();
    await expect(adminItemNow.getByTestId("accepted-badge")).toHaveCount(0);
    await expectKarma(memberPage, groupId, USERS.admin.name, adminBefore);
  } finally {
    await closePage(adminPage);
    await closePage(helperPage);
    await closePage(memberPage);
  }
});
