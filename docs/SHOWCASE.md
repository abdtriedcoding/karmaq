# KarmaQ — Visual Feature Walkthrough & Test Evidence

Complete screenshot walkthrough of **KarmaQ**, captured via Playwright across guest, member, helper, admin, and mobile responsive flows against realistic seeded cohort data (`node prisma/seed-demo.mjs`).

---

## 1. Landing & Authentication

| Landing Page | Login | Login Validation | Sign Up (with Batch Tag) |
|---|---|---|---|
| ![Landing Page](screenshots/01-landing-page.png) | ![Login](screenshots/02-login-page.png) | ![Login Error](screenshots/03-login-validation-error.png) | ![Signup](screenshots/04-signup-page.png) |

---

## 2. Private Cohort Groups & Invite Flow

- **My Groups Dashboard** — Multi-group overview showing member counts, question counts, and per-group karma (`DSA & Interview Prep`: 45 karma, `Watson Cohort`: 20 karma).
- **Create Group** — Custom icon, description, and cohort rules.
- **Invite Link Preview (`/groups/join/SYSDESIGN`)** — Invite-only preview with group rules before joining.

![My Groups Dashboard](screenshots/05-my-groups-dashboard.png)

| Create Cohort Group | Invite Link Preview |
|---|---|
| ![Create Group](screenshots/06-create-group-form.png) | ![Invite Preview](screenshots/07-invite-link-preview.png) |

---

## 3. Cohort Q&A Feed, Filters & Search

- **Newest + Pinned Section** — Admin-pinned announcements appear above the feed (`Pinned by admin`).
- **Feed Filters** — `Newest`, `Trending` (sorted by net votes), `Unanswered`, and `Solved`.
- **In-Group Search** — Searches question titles, bodies, and `#tags`.

### Newest Feed & Pinned Announcements
![Group Feed Newest and Pinned](screenshots/08-group-feed-newest-pinned.png)

| Trending | Unanswered |
|---|---|
| ![Trending](screenshots/09-group-feed-trending.png) | ![Unanswered](screenshots/10-group-feed-unanswered.png) |

| Solved Filter | Search Results (`nextjs`) |
|---|---|
| ![Solved](screenshots/11-group-feed-solved.png) | ![Search Results](screenshots/12-group-search-results.png) |

---

## 4. Core Loop: Ask → Answer → Vote → Mark Accepted

1. **Ask & Edit Question** — Title, detailed body, and up to 3 `#tags`.
2. **Helper Answers** — Cohort helpers post structured answers.
3. **Upvote / Downvote** — Atomic karma deltas (`+5` answer upvote, `−2` answer downvote, `+2` question upvote), no self-voting.
4. **Mark as Accepted (`+25` Karma)** — Highlights the accepted answer in green and adds the `Solved` badge to the question.

| Ask a Question | Edit Question |
|---|---|
| ![Ask Question](screenshots/15-ask-question-form.png) | ![Edit Question](screenshots/16-edit-question.png) |

### Solved Question Detail (Accepted Answer & Upvotes)
![Solved Question Detail](screenshots/13-question-detail-solved.png)

### Voting State (Upvoted & Downvoted Answers)
![Voting Detail](screenshots/14-question-detail-voting.png)

| Helper Posts Answer | Asker Upvotes & Marks Accepted |
|---|---|
| ![Helper Answered](screenshots/17-helper-answered-question.png) | ![Accepted Answer](screenshots/18-accepted-answer-solved-badge.png) |

---

## 5. Karma, Leaderboard & Member Profiles

- **Leaderboard** — Toggle between **All time** and **This week** (last 7 days), with 🥇🥈🥉 medals and accepted-answer counts.
- **Members Directory** — Role and merit badges (`Admin`, `Top Helper`, `Senior`, batch tags).
- **Per-Group Member Profile** — Rank, karma, accepted answers, answers given, questions asked, upvotes received, and recent answers.
- **Personal Profile** — Update name/batch tag and inspect karma across every joined group.

| All-Time Leaderboard | This Week Leaderboard |
|---|---|
| ![All-Time Leaderboard](screenshots/19-leaderboard-all-time.png) | ![Weekly Leaderboard](screenshots/20-leaderboard-this-week.png) |

### Cohort Members Directory
![Members Directory](screenshots/21-members-directory.png)

| Member Group Profile (`Priya Helper`) | Personal Profile & Multi-Group Karma |
|---|---|
| ![Member Group Profile](screenshots/22-member-group-profile.png) | ![Personal Profile](screenshots/23-personal-profile.png) |

---

## 6. In-App Notifications

Real-time notification center for answers, upvotes, and accepted marks, with unread header badge count and `Mark all read`.

![Unread Notifications](screenshots/24-notifications-unread.png)

---

## 7. Admin Moderation & Group Settings

- **Question & Answer Moderation** — Admins can pin/unpin announcements, delete content, and accept answers.
- **Member Management** — Admins can remove members from the cohort.
- **Group Settings & Invite Management** — Edit group details/rules and regenerate the invite code/link.
- **Reports Queue** — Review member-submitted reports (`open`, `resolved`, `dismissed`).

| Admin Question Controls | Admin Members Moderation |
|---|---|
| ![Admin Question Controls](screenshots/25-admin-question-controls.png) | ![Admin Members](screenshots/26-admin-members-moderation.png) |

| Group Settings & Invite Code | Admin Reports Queue |
|---|---|
| ![Group Settings](screenshots/27-admin-group-settings.png) | ![Reports Queue](screenshots/28-admin-reports-queue.png) |

---

## 8. Mobile Responsive Views (`390×844`)

| Mobile Cohort Feed | Mobile Question Detail |
|---|---|
| ![Mobile Feed](screenshots/29-mobile-group-feed.png) | ![Mobile Question Detail](screenshots/30-mobile-question-detail.png) |
