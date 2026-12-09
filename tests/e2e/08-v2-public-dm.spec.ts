import { expect, test } from "@playwright/test";
import { loggedInPage, openWatsonGroup, uniq } from "../helpers";

test.describe("v2 public groups", () => {
  test("create public group, outsider discovers + joins without code; private stays hidden", async ({ browser }) => {
    const admin = await loggedInPage(browser, "admin");
    const pubName = uniq("Public Circle");

    // Admin creates a public group.
    await admin.goto("/groups/new");
    await admin.getByTestId("group-name").fill(pubName);
    await admin.getByTestId("group-description").fill("Open to any signed-in student who wants in.");
    await admin.getByTestId("group-visibility").selectOption("public");
    await admin.getByTestId("create-group-submit").click();
    await expect(admin.getByTestId("group-visibility-badge")).toBeVisible();
    await expect(admin.getByTestId("group-visibility-badge")).toHaveText("Public");

    // Admin also creates a private group — it must NOT appear in Discover.
    const privName = uniq("Private Circle");
    await admin.goto("/groups/new");
    await admin.getByTestId("group-name").fill(privName);
    await admin.getByTestId("group-visibility").selectOption("private");
    await admin.getByTestId("create-group-submit").click();
    await expect(admin.getByTestId("group-visibility-badge")).toHaveCount(0);

    // Outsider discovers + joins the public group with no invite code.
    const outsider = await loggedInPage(browser, "outsider");
    await outsider.goto("/groups/discover");
    const card = outsider.getByTestId("public-group-card").filter({ hasText: pubName });
    await expect(card).toBeVisible();
    await expect(outsider.getByTestId("public-group-card").filter({ hasText: privName })).toHaveCount(0);
    await expect(outsider.getByTestId("public-group-card").filter({ hasText: "Watson Cohort" })).toHaveCount(0);
    await card.getByTestId("join-public-btn").click();
    await expect(outsider).toHaveURL(/\/groups\/[^/]+$/);
    await expect(outsider.getByTestId("group-visibility-badge")).toHaveText("Public");

    // Now the group shows under My Groups for the outsider, and search finds it.
    await outsider.goto("/groups");
    await expect(outsider.getByTestId("group-card").filter({ hasText: pubName })).toBeVisible();
    await outsider.getByTestId("discover-link").click();
    await outsider.getByTestId("discover-search").fill(pubName);
    await outsider.getByTestId("discover-search-btn").click();
    const found = outsider.getByTestId("public-group-card").filter({ hasText: pubName });
    await expect(found).toBeVisible();
    await expect(found.getByTestId("open-public-btn")).toBeVisible();

    await outsider.screenshot({ path: "docs/screenshots-v2/02-public-groups-discover.png", fullPage: true });
  });

  test("admin can flip a group public from settings", async ({ browser }) => {
    const admin = await loggedInPage(browser, "admin");
    await admin.goto("/groups/new");
    const name = uniq("Flip Circle");
    await admin.getByTestId("group-name").fill(name);
    await admin.getByTestId("create-group-submit").click();
    await expect(admin).toHaveURL(/\/groups\/[^/]+$/);
    await expect(admin.getByRole("heading", { name })).toBeVisible();
    await admin.goto(`${admin.url()}/settings`);
    await admin.getByTestId("settings-group-visibility").selectOption("public");
    await admin.getByTestId("settings-save-btn").click();
    await expect(admin.getByTestId("settings-saved")).toBeVisible();

    const member = await loggedInPage(browser, "member");
    await member.goto("/groups/discover");
    await expect(member.getByTestId("public-group-card").filter({ hasText: name })).toBeVisible();
  });
});

test.describe("v2 chat / DMs", () => {
  test("members DM each other: send, unread badge, read on open, inbox, outsider blocked", async ({ browser }) => {
    const member = await loggedInPage(browser, "member");
    const groupId = await openWatsonGroup(member);

    // Member opens DM with helper from the members list.
    await member.goto(`/groups/${groupId}/members`);
    const helperRow = member.getByTestId("member-row").filter({ hasText: "Priya Helper" });
    await helperRow.getByTestId("message-member-btn").click();
    await expect(member.getByTestId("thread-with")).toHaveText("Priya Helper");

    const firstMsg = uniq("Hi Priya about hooks");
    await member.getByTestId("message-input").fill(firstMsg);
    await member.getByTestId("message-send-btn").click();
    await expect(member.getByTestId("message-bubble").filter({ hasText: firstMsg })).toBeVisible();

    // Helper sees the DM unread badge + inbox preview, opens thread (marks read), replies.
    const helper = await loggedInPage(browser, "helper");
    await expect(helper.getByTestId("dm-unread-badge")).toBeVisible();
    await helper.goto("/messages");
    const conv = helper.getByTestId("conversation-row").filter({ hasText: "Rahul Member" });
    await expect(conv).toBeVisible();
    await expect(conv.getByTestId("conversation-last")).toContainText(firstMsg);
    await expect(conv.getByTestId("conversation-unread")).toBeVisible();
    await helper.screenshot({ path: "docs/screenshots-v2/03-dm-inbox-unread.png", fullPage: true });

    await conv.click();
    await expect(helper.getByTestId("message-bubble").filter({ hasText: firstMsg })).toBeVisible();
    // Opening the thread marked it read -> header badge clears.
    await expect(helper.getByTestId("dm-unread-badge")).toHaveCount(0);

    const replyMsg = uniq("Sure, hooks plan inside");
    await helper.getByTestId("message-input").fill(replyMsg);
    await helper.getByTestId("message-send-btn").click();
    await expect(helper.getByTestId("message-bubble").filter({ hasText: replyMsg })).toBeVisible();

    // Member's open thread receives the reply (polling refresh), and sender sees "Read".
    await expect(member.getByTestId("message-bubble").filter({ hasText: replyMsg })).toBeVisible({ timeout: 20_000 });
    await expect(helper.getByTestId("message-bubble").filter({ hasText: replyMsg })).toContainText("Read");

    // Helper also got a "sent you a message" notification linking to the thread.
    await helper.goto("/notifications");
    const notif = helper.getByTestId("notification-row").filter({ hasText: "sent you a message" }).first();
    await expect(notif).toBeVisible();
    await notif.getByText("View").click();
    await expect(helper.getByTestId("thread-with")).toHaveText("Rahul Member");

    // Outsider shares no group with helper -> thread URL bounces to the inbox.
    const outsider = await loggedInPage(browser, "outsider");
    await outsider.goto("/messages");
    await expect(outsider.getByTestId("conversation-row").filter({ hasText: "Priya Helper" })).toHaveCount(0);
    await expect(outsider.getByTestId("start-chat-row").filter({ hasText: "Priya Helper" })).toHaveCount(0);

    await member.reload();
    await member.screenshot({ path: "docs/screenshots-v2/04-dm-thread.png", fullPage: true });
  });
});
