# PRD — Cohort Karma Q&A (Working Title: KarmaQ)

**Version:** 0.1 — MVP | **Status:** ✅ MVP complete — all P0 features verified via Playwright (28 tests) | **Owner:** Abdullah

## 1. One-liner
Reddit-style Q&A for private student cohorts (starting with Watson, currently on WhatsApp), where questions are answered, voted on, marked Solved, and helpful members earn per-group karma.

## 2. Problem
- WhatsApp groups: everyone's advice looks equal — no trust signal.
- Good answers get buried in chat, can't be searched, get re-asked weekly.
- Top helpers are invisible — no recognition, no incentive to help.

## 3. Goal of MVP
Ship a usable Q&A app, pilot it with one real cohort (Watson) for 2 weeks, and prove: questions get answered, marked Solved, and helpers return.

## 4. Target User
Closed cohorts: class batches, coaching institutes, bootcamps, paid communities. Invite-only. Not public Reddit-style communities in v1.

## 5. Roles
| Role | Who | Can do |
|---|---|---|
| Admin / Group Creator | Teacher, senior student, community owner | Create group, invite, moderate, pin, remove members |
| Member | Student | Ask, answer, vote, mark own question Solved |
| Helper | Emergent, not assigned | Member with high karma + accepted answers (badge/rank shown) |

## 6. Core Loop
Ask → Answer → Up/downvote → Asker marks Accepted → Answerer earns Karma → Leaderboard → Searchable archive

## 7. Features to Build

### P0 — Must have for MVP launch
**Auth & Onboarding** ✅ Verified — `tests/e2e/01-auth.spec.ts` (4 passing). Email/password shipped; Google OAuth deferred to v1.1 (needs GOOGLE_CLIENT_ID/SECRET + Auth adapter).
- Sign up / log in (Google OAuth + email)
- Profile setup: name, optional batch/year tag (e.g. "Batch 2026, CSE")
- Create group OR join group via invite code/link

**Groups** ✅ Verified — `tests/e2e/02-groups.spec.ts` (5 passing)
- Create group: name, description/icon, rules text
- Join via invite link/code; leave group; member list
- Group settings (Admin only): edit details, regenerate invite link, remove member

**Questions** ✅ Verified — `tests/e2e/03-questions-answers.spec.ts`
- Ask: title (required), body, up to 3 tags
- Edit/delete own question; list on group feed
- Filter/sort feed: Newest, Trending, Unanswered, Solved

**Answers, Voting & Accepted Answer** ✅ Verified — `03-questions-answers.spec.ts`, `04-voting-karma.spec.ts`
- Post/edit/delete own answer (one level only, no nested threads in v1)
- Upvote/downvote answers **and** questions — one vote per user per item, toggle + change allowed, **no self-voting**
- Asker marks one answer **Accepted / Solved** (Admin can also mark); can unmark; question then shows `Solved` badge

**Karma, Profiles & Leaderboard** ✅ Verified — `04-voting-karma.spec.ts` (karma deltas), `06-profiles-leaderboard.spec.ts` (profiles/leaderboard)
- Karma is **per-group**, stored on membership
- Member profile in group: karma score, rank, accepted-answers count, answers given, questions asked, upvotes received, joined date, role tag (Admin/Senior)
- Leaderboard: Top Helpers — This Week / All-Time

**Search & Notifications** ✅ Verified — `tests/e2e/05-feed-admin-notifications.spec.ts`
- Title/body/tag search within group
- In-app notifications: someone answered/voted/accepted on your question/answer

**Admin & Safety** ✅ Verified — `05-feed-admin-notifications.spec.ts` (pin, reports), `06-profiles-leaderboard.spec.ts` (settings save, invite regen, remove member)
- Pin a question/announcement (pinned section on feed)
- Remove any question/answer; remove member
- Report a question/answer (goes to Admin)

### P1 — Fast follow after pilot
- Comments/follow-ups on answers, image upload in questions
- Email notification digests, view counts, follow a question/tag
- Moderator role, close a question to new answers
- "Top Helper / Senior" badges auto-awarded by accepted-answer count

### Out of Scope for v1 — ✅ superseded by v2 (see `docs/PRD-V2.md`)
Chat/DMs (WhatsApp keeps that job), public open groups, payments/subscriptions, mobile native apps, AI answers/summaries, stories/video, nested comment threads.

**v2 (built & verified, 38 Playwright tests green):** nested comment threads, public groups + Discover,
DMs, AI summaries (+suggested tags), Free/Pro payments (Stripe + demo mode), installable PWA in place
of native binaries. Stories/video remain out of scope.

## 8. Karma Rules
| Action | Karma |
|---|---|
| Answer upvoted | +5 |
| Answer downvoted | −2 |
| Answer marked Accepted | +25 |
| Question upvoted | +2 |
Rules: no self-voting, no karma for own accepted answer, karma never goes below 0 in a group.

## 9. Data Model (simple)
- `User` — id, name, email, avatar, batch/year tag
- `Group` — id, name, description, icon, rules, invite_code, created_by
- `Membership` — user_id, group_id, role (admin/member), karma, joined_at
- `Question` — group_id, author_id, title, body, is_pinned, created_at
- `Answer` — question_id, author_id, body, is_accepted, created_at
- `Vote` — user_id, target_type (question/answer), target_id, value (+1/−1) [unique per user+target]
- `Tag` + `QuestionTag` — name, question_id
- `Notification` — user_id, type, actor_id, question/answer ref, is_read
- `Report` — reporter_id, target_type, target_id, reason, status

## 10. Screens
1. Login/Signup → 2. Create/Join Group → 3. Group Feed (filters + pinned) → 4. Question Detail (answers, votes, Accept button) → 5. Ask Question → 6. Members & Leaderboard → 7. My Group Profile → 8. Notifications → 9. Admin Settings (admin only)

## 11. Non-Functional
- Invite-only: no group content visible to non-members
- Responsive web first (students are on phones)
- Basic rate rules: no spam — Admin removal is enough for v1

## 12. Success Metrics (2-week Watson pilot)
- ≥ 30 members joined, ≥ 20 questions asked
- ≥ 60% of questions answered, ≥ 40% marked Solved
- ≥ 10 members return in week 2 to answer/vote

## 13. Build Order
1. Week 1: Auth + Groups + Membership
2. Week 2: Questions + Answers + Tags
3. Week 3: Voting + Accepted + Karma + Leaderboard/Profile
4. Week 4: Search + Filters + Notifications + Admin moderation → Deploy → Pilot

## 14. Assumptions / Open Questions
- WhatsApp remains the chat app; this is the Q&A layer linked from it.
- One Accepted answer per question.
- Name, pricing, and institution paid-plan: decide after pilot.
