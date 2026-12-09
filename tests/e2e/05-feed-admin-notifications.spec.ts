import { test, expect, type Page } from "@playwright/test";
import { loggedInPage, openWatsonGroup, uniq } from "../helpers";

// Shared DB, workers=1: every test creates its OWN question/answer with uniq
// text. Async server-action updates are awaited with web-first assertions
// (no sleeps); karma is not asserted here.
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
    .fill("Body for a feed/admin scenario created by the test.");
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

/** Feed card locator scoped by the question title it contains. */
function cardWith(page: Page, title: string) {
  return page.getByTestId("question-card").filter({ hasText: title });
}

test("search finds the matching question and excludes others", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  try {
    const groupId = await openWatsonGroup(memberPage);

    const wordA = uniq("zsearchalpha");
    const titleA = `How does ${wordA} behave?`;
    await askQuestion(memberPage, groupId, titleA);

    const wordB = uniq("zsearchbeta");
    const titleB = `How does ${wordB} behave?`;
    await askQuestion(memberPage, groupId, titleB);

    await memberPage.goto(`/groups/${groupId}`);
    await memberPage.getByTestId("search-input").fill(wordA);
    await memberPage.getByTestId("search-btn").click();
    await expect(memberPage).toHaveURL(/q=/);

    await expect(cardWith(memberPage, titleA)).toBeVisible();
    await expect(cardWith(memberPage, titleB)).toHaveCount(0);
  } finally {
    await closePage(memberPage);
  }
});

test("filters: unanswered shows a fresh question, solved after accepting an answer", async ({
  browser,
}) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Filter transition question");
    const detailUrl = await askQuestion(memberPage, groupId, title);

    // Fresh question (no answers): listed under Unanswered, not under Solved.
    await memberPage.goto(`/groups/${groupId}`);
    await memberPage.getByTestId("filter-unanswered").click();
    await expect(memberPage).toHaveURL(/filter=unanswered/);
    await expect(cardWith(memberPage, title)).toBeVisible();

    await memberPage.getByTestId("filter-solved").click();
    await expect(memberPage).toHaveURL(/filter=solved/);
    await expect(cardWith(memberPage, title)).toHaveCount(0);

    // Helper answers and the member accepts: now Solved, no longer Unanswered.
    const answerText = uniq("Answer that solves the filter question");
    await answerQuestion(helperPage, detailUrl, answerText);

    await memberPage.goto(detailUrl);
    const item = answerItem(memberPage, answerText);
    await item.getByTestId("accept-answer-btn").click();
    await expect(item.getByTestId("accepted-badge")).toBeVisible();

    await memberPage.goto(`/groups/${groupId}`);
    await memberPage.getByTestId("filter-solved").click();
    await expect(memberPage).toHaveURL(/filter=solved/);
    await expect(cardWith(memberPage, title)).toBeVisible();
    await expect(cardWith(memberPage, title).getByTestId("solved-badge")).toBeVisible();

    await memberPage.getByTestId("filter-unanswered").click();
    await expect(memberPage).toHaveURL(/filter=unanswered/);
    await expect(cardWith(memberPage, title)).toHaveCount(0);
  } finally {
    await closePage(helperPage);
    await closePage(memberPage);
  }
});

test("admin pins a question into the feed pinned section", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  const adminPage = await loggedInPage(browser, "admin");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Question to be pinned by admin");
    const detailUrl = await askQuestion(memberPage, groupId, title);

    await adminPage.goto(detailUrl);
    await adminPage.getByTestId("pin-question-btn").click();
    await expect(adminPage.getByTestId("pinned-badge")).toBeVisible();

    await memberPage.goto(`/groups/${groupId}`);
    const pinned = memberPage.getByTestId("pinned-section").filter({ hasText: title });
    await expect(pinned).toBeVisible();
    await expect(pinned.getByTestId("pinned-badge")).toBeVisible();
    await expect(cardWith(memberPage, title)).toBeVisible();
  } finally {
    await closePage(adminPage);
    await closePage(memberPage);
  }
});

test("member reports an answer and admin resolves the report", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  const adminPage = await loggedInPage(browser, "admin");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Question with a reportable answer");
    const detailUrl = await askQuestion(memberPage, groupId, title);

    const answerText = uniq("Answer that will be reported");
    await answerQuestion(helperPage, detailUrl, answerText);

    // Report the helper's answer (open the answer's Report <details> first).
    await memberPage.goto(detailUrl);
    const item = answerItem(memberPage, answerText);
    await item.getByText("Report", { exact: true }).click();
    await item.getByTestId("report-reason").selectOption("spam");
    await item.getByTestId("report-submit").click();
    await expect(memberPage.getByTestId("reported-banner")).toBeVisible();

    // Admin sees the report row (snippet = answer body) and resolves it.
    await adminPage.goto(`/groups/${groupId}/reports`);
    const row = adminPage.getByTestId("report-row").filter({ hasText: answerText });
    await expect(row).toBeVisible();
    await expect(row.getByTestId("report-status")).toHaveText("open");

    await row.getByTestId(/report-resolved-/).click();
    await expect(row.getByTestId("report-status")).toHaveText("resolved");
  } finally {
    await closePage(adminPage);
    await closePage(helperPage);
    await closePage(memberPage);
  }
});

test("answer creates a notification; mark-all-read clears the header badge", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Question that triggers a notification");
    const detailUrl = await askQuestion(memberPage, groupId, title);

    const answerText = uniq("Answer that notifies the asker");
    await answerQuestion(helperPage, detailUrl, answerText);

    await memberPage.goto("/notifications");
    await expect(
      memberPage.getByTestId("notification-row").filter({ hasText: "answered your question" }).first(),
    ).toBeVisible();
    await expect(memberPage.getByTestId("unread-badge")).toBeVisible();

    await memberPage.getByTestId("mark-all-read-btn").click();
    await memberPage.reload();
    await expect(memberPage.getByTestId("unread-badge")).toHaveCount(0);
  } finally {
    await closePage(helperPage);
    await closePage(memberPage);
  }
});

test("non-admin member is redirected away from group settings", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  try {
    const groupId = await openWatsonGroup(memberPage);

    await memberPage.goto(`/groups/${groupId}/settings`);
    await expect(memberPage).toHaveURL(new RegExp(`/groups/${groupId}$`));
    await expect(memberPage).not.toHaveURL(/\/settings/);
  } finally {
    await closePage(memberPage);
  }
});
