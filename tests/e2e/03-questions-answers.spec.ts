import { test, expect, type Page } from "@playwright/test";
import { loggedInPage, openWatsonGroup, uniq } from "../helpers";

// Shared DB, workers=1: every test creates its OWN question with a uniq title
// and never mutates the seeded question. All async server-action updates are
// awaited with web-first assertions (no sleeps).
test.setTimeout(90_000);

async function closePage(page: Page): Promise<void> {
  await page.context().close().catch(() => {});
}

/** Ask a question as the user on `page`; returns the detail URL. */
async function askQuestion(
  page: Page,
  groupId: string,
  title: string,
  body: string,
  tags = "css, react",
): Promise<string> {
  await page.goto(`/groups/${groupId}/questions/new`);
  await page.getByTestId("question-title").fill(title);
  await page.getByTestId("question-body").fill(body);
  await page.getByTestId("question-tags").fill(tags);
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

test("member asks a question with tags and it appears on the feed", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("How do I center a flex child?");

    await askQuestion(
      memberPage,
      groupId,
      title,
      "I tried margin auto but the child is full width. What is the modern flexbox way?",
      "css, react",
    );

    // Landed on the detail page: title heading + tag badges visible.
    await expect(memberPage.getByTestId("question-title")).toHaveText(title);
    await expect(memberPage.getByText("#css")).toBeVisible();
    await expect(memberPage.getByText("#react")).toBeVisible();

    // Back to the feed: a card with our title is listed.
    await memberPage.getByRole("link", { name: /Back to questions/ }).click();
    await expect(memberPage).toHaveURL(new RegExp(`/groups/${groupId}$`));
    await expect(
      memberPage.getByTestId("question-card").filter({ hasText: title }),
    ).toBeVisible();
  } finally {
    await closePage(memberPage);
  }
});

test("member edits their own question title", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const originalTitle = uniq("Original question title");
    const detailUrl = await askQuestion(
      memberPage,
      groupId,
      originalTitle,
      "Body that will stay while I rename this question.",
      "css",
    );
    expect(detailUrl).toContain("/questions/");

    await memberPage.getByTestId("edit-question-btn").click();
    await expect(memberPage).toHaveURL(/\/edit$/);

    const newTitle = uniq("Renamed question title");
    await memberPage.getByTestId("edit-question-title").fill(newTitle);
    await memberPage.getByTestId("edit-question-submit").click();

    await expect(memberPage).toHaveURL(new RegExp(`/groups/${groupId}/questions/[^/]+$`));
    await expect(memberPage.getByTestId("question-title")).toHaveText(newTitle);
  } finally {
    await closePage(memberPage);
  }
});

test("helper answers a member question, visible to the member", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Question needing a helper answer");
    const detailUrl = await askQuestion(
      memberPage,
      groupId,
      title,
      "Please share the cleanest way to do this.",
      "react",
    );

    const answerText = uniq("Helper answer: use a wrapper div");
    await answerQuestion(helperPage, detailUrl, answerText);

    // The asker sees the answer after navigating to the detail page.
    await memberPage.goto(detailUrl);
    await expect(answerItem(memberPage, answerText)).toBeVisible();
    await expect(answerItem(memberPage, answerText)).toContainText(answerText);
  } finally {
    await closePage(helperPage);
    await closePage(memberPage);
  }
});

test("helper edits their own answer", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Question with an editable answer");
    const detailUrl = await askQuestion(
      memberPage,
      groupId,
      title,
      "The first draft of the answer will be rough.",
      "css",
    );

    const originalText = uniq("Draft answer");
    await answerQuestion(helperPage, detailUrl, originalText);

    // Open the in-place edit form (inside <details>) and save the new body.
    const item = answerItem(helperPage, originalText);
    await item.getByText("Edit answer").click();
    const editedText = uniq("Polished answer");
    await item.getByTestId("edit-answer-body").fill(editedText);
    await item.getByTestId("update-answer-btn").click();

    await expect(answerItem(helperPage, editedText)).toBeVisible();
    await expect(answerItem(helperPage, originalText)).toHaveCount(0);
  } finally {
    await closePage(helperPage);
    await closePage(memberPage);
  }
});

test("helper deletes their own answer", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  const helperPage = await loggedInPage(browser, "helper");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Question whose answer will be deleted");
    const detailUrl = await askQuestion(
      memberPage,
      groupId,
      title,
      "An answer is about to be posted, then removed.",
      "react",
    );

    const answerText = uniq("Answer to be deleted");
    await answerQuestion(helperPage, detailUrl, answerText);
    await expect(answerItem(helperPage, answerText)).toHaveCount(1);

    await answerItem(helperPage, answerText).getByTestId("delete-answer-btn").click();
    await expect(answerItem(helperPage, answerText)).toHaveCount(0);

    // The asker also sees the answer gone.
    await memberPage.goto(detailUrl);
    await expect(answerItem(memberPage, answerText)).toHaveCount(0);
    await expect(memberPage.getByTestId("answer-item")).toHaveCount(0);
  } finally {
    await closePage(helperPage);
    await closePage(memberPage);
  }
});

test("member deletes their own question", async ({ browser }) => {
  const memberPage = await loggedInPage(browser, "member");
  try {
    const groupId = await openWatsonGroup(memberPage);
    const title = uniq("Question that will be deleted");

    await askQuestion(
      memberPage,
      groupId,
      title,
      "This question exists only to be deleted.",
      "css",
    );

    await memberPage.getByTestId("delete-question-btn").click();

    // Redirected to the feed, where the title no longer appears.
    await expect(memberPage).toHaveURL(new RegExp(`/groups/${groupId}$`));
    await expect(
      memberPage.getByTestId("question-card").filter({ hasText: title }),
    ).toHaveCount(0);
  } finally {
    await closePage(memberPage);
  }
});
