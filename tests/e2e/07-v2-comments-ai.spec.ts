import { expect, test } from "@playwright/test";
import { loggedInPage, openWatsonGroup, uniq } from "../helpers";

test.describe("v2 nested comment threads", () => {
  test("comment on question, nested reply, answer comment, edit + delete", async ({ browser }) => {
    const member = await loggedInPage(browser, "member");
    const groupId = await openWatsonGroup(member);
    await member.getByTestId("ask-question-btn").click();
    await expect(member).toHaveURL(/\/questions\/new$/);
    const title = uniq("Thread question");
    await member.getByTestId("question-title").fill(title);
    await member.getByTestId("question-body").fill("Body for the thread question.");
    await member.getByTestId("ask-submit").click();
    await expect(member.getByTestId("question-title")).toHaveText(title);

    // Helper answers, member asks a follow-up comment on the question + answer.
    const helperPage = await loggedInPage(browser, "helper");
    await helperPage.goto(member.url());
    const answerBody = uniq("Thread answer");
    await helperPage.getByTestId("answer-body").fill(answerBody);
    await helperPage.getByTestId("answer-submit").click();
    await expect(helperPage.getByTestId("answer-item").filter({ hasText: answerBody })).toBeVisible();

    const commentBody = uniq("Top level comment");
    await member.getByTestId("question-comment-body").fill(commentBody);
    await member.getByTestId("question-comment-submit").click();
    const topComment = member.locator(`[data-testid="comment-item"][data-comment-text="${commentBody}"]`);
    await expect(topComment).toBeVisible();

    // Nested reply to that comment (depth 1), then a reply to the reply (depth 2).
    const replyBody = uniq("Nested reply");
    await topComment.getByTestId("comment-reply-toggle").click();
    await topComment.getByTestId("comment-reply-body").fill(replyBody);
    await topComment.getByTestId("comment-reply-submit").click();
    const replyItem = member.locator(`[data-testid="comment-item"][data-comment-text="${replyBody}"]`);
    await expect(replyItem).toBeVisible();

    const deepBody = uniq("Deep reply");
    await replyItem.getByTestId("comment-reply-toggle").click();
    await replyItem.getByTestId("comment-reply-body").fill(deepBody);
    await replyItem.getByTestId("comment-reply-submit").click();
    await expect(member.locator(`[data-testid="comment-item"][data-comment-text="${deepBody}"]`)).toBeVisible();

    // Comment on the answer itself.
    const answerCommentBody = uniq("Answer comment");
    const answerItem = member.getByTestId("answer-item").filter({ hasText: answerBody });
    const answerId = await answerItem.getAttribute("data-answer-id");
    expect(answerId).toBeTruthy();
    await member.getByTestId(`answer-${answerId}-comment-body`).fill(answerCommentBody);
    await member.getByTestId(`answer-${answerId}-comment-submit`).click();
    await expect(member.locator(`[data-testid="comment-item"][data-comment-text="${answerCommentBody}"]`)).toBeVisible();

    // Helper was notified about the comment on their answer / reply chain.
    await helperPage.goto("/notifications");
    await expect(helperPage.getByTestId("notification-row").filter({ hasText: "commented on your post" }).first()).toBeVisible();

    // Edit own comment, then delete the deep reply.
    const editedBody = uniq("Edited comment");
    const ownComment = member.locator(`[data-testid="comment-item"][data-comment-text="${commentBody}"]`);
    await ownComment.locator('xpath=./div[1]').getByTestId("comment-edit-toggle").click();
    await ownComment.locator('xpath=./div[1]').getByTestId("comment-edit-body").fill(editedBody);
    await ownComment.locator('xpath=./div[1]').getByTestId("comment-edit-submit").click();
    await expect(member.locator(`[data-testid="comment-item"][data-comment-text="${editedBody}"]`)).toBeVisible();

    const deepItem = member.locator(`[data-testid="comment-item"][data-comment-text="${deepBody}"]`);
    await deepItem.getByTestId("delete-comment-btn").click();
    await expect(member.locator(`[data-testid="comment-item"][data-comment-text="${deepBody}"]`)).toHaveCount(0);

    // Outsider (non-member) cannot reach the question page at all.
    const outsider = await loggedInPage(browser, "outsider");
    await outsider.goto(member.url());
    await expect(outsider).toHaveURL(/\/groups$/);

    await member.screenshot({ path: "docs/screenshots-v2/01-nested-comments.png", fullPage: true });
    void groupId;
  });
});

test.describe("v2 AI summaries + suggested tags", () => {
  test("generate summary from answers, regenerate, apply suggested tags", async ({ browser }) => {
    const member = await loggedInPage(browser, "member");
    const groupId = await openWatsonGroup(member);
    await member.getByTestId("ask-question-btn").click();
    const title = uniq("How to center a div with css flexbox");
    await member.getByTestId("question-title").fill(title);
    await member.getByTestId("question-body").fill("My css div is full width. How do I center a div with flexbox css?");
    await member.getByTestId("ask-submit").click();
    await expect(member.getByTestId("question-title")).toHaveText(title);
    const questionUrl = member.url();

    const helper = await loggedInPage(browser, "helper");
    await helper.goto(questionUrl);
    await helper.getByTestId("answer-body").fill("Use flexbox on the parent container with display flex. Set align-items center and justify-content center to center the div on both axes with css.");
    await helper.getByTestId("answer-submit").click();
    await expect(helper.getByTestId("answer-item").filter({ hasText: "flexbox on the parent" })).toBeVisible();

    // Member accepts it, then generates the AI summary (offline extractive in tests).
    await member.reload();
    const answerItem = member.getByTestId("answer-item").filter({ hasText: "flexbox on the parent" });
    await answerItem.getByTestId("accept-answer-btn").click();
    await expect(member.getByTestId("accepted-badge")).toBeVisible();

    await member.getByTestId("ai-generate-btn").click();
    await expect(member.getByTestId("ai-summary-content")).toBeVisible();
    await expect(member.getByTestId("ai-summary-content")).toContainText("flexbox");
    await expect(member.getByTestId("ai-summary-mode")).toContainText("Extractive");
    await expect(member.getByTestId("ai-summary-mode")).toContainText("1 answer");

    // Regenerate keeps working and summary persists after reload.
    await member.getByTestId("ai-regenerate-btn").click();
    await expect(member.getByTestId("ai-summary-content")).toContainText("center");
    await member.reload();
    await expect(member.getByTestId("ai-summary-content")).toContainText("flexbox");

    // Suggested tags: css should be suggested, applying adds it to the question.
    const suggested = member.getByTestId("ai-suggested-tags");
    await expect(suggested).toBeVisible();
    await expect(suggested).toContainText("#css");
    await member.getByTestId("ai-apply-tags-btn").click();
    await expect(member.getByTestId("ai-suggested-tags")).toHaveCount(0);
    await expect(member.locator('a[href*="?q=css"]')).toBeVisible();

    await member.screenshot({ path: "docs/screenshots-v2/05-ai-summary.png", fullPage: true });
    void groupId;
  });

  test("summary with no answers still generates", async ({ browser }) => {
    const member = await loggedInPage(browser, "member");
    await openWatsonGroup(member);
    await member.getByTestId("ask-question-btn").click();
    const title = uniq("Unanswered hooks question here");
    await member.getByTestId("question-title").fill(title);
    await member.getByTestId("question-body").fill("Please explain hooks simply.");
    await member.getByTestId("ask-submit").click();
    await expect(member.getByTestId("question-title")).toHaveText(title);
    await member.getByTestId("ai-generate-btn").click();
    await expect(member.getByTestId("ai-summary-content")).toContainText("No answers yet");
  });
});
