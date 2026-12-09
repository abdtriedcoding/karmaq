# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: students/members of a closed cohort — a class batch, coaching institute, bootcamp, or paid community — who currently ask their doubts in a WhatsApp group and need answers they can trust and find again later.

Secondary: the cohort admin (teacher, senior student, or community owner) who creates the group, invites members, and moderates. "Helper" is an emergent member role earned through karma and accepted answers, not an assigned one.

## Product Purpose

KarmaQ is Reddit-style Q&A built for private student cohorts: ask a question, get voted answers, have the asker mark the best one Solved, and watch helpful members earn visible per-group karma — producing a searchable archive instead of buried chat scrollback.

It exists because in WhatsApp groups everyone's advice looks equal (no trust signal), good answers get buried and re-asked weekly, and top helpers are invisible with no recognition or incentive to help.

Success (per PRD): pilot with one real cohort (Watson) where questions actually get answered, marked Solved, and helpers return.

## Positioning

Inside a private, invite-only cohort, votes + asker-accepted (Solved) answers create a trust signal, and helpers earn visible per-group karma. WhatsApp cannot truthfully copy this (all advice looks equal there), and public Reddit cannot either (no closed cohort, no per-group karma).

## Operating Context

- Cohorts currently run their doubt-asking on WhatsApp; KarmaQ replaces that thread with structured Q&A.
- Membership is invite-only: joining a group happens via invite code/link after signup.
- Core loop: Ask → Answer → Up/downvote → Asker marks Accepted/Solved → Answerer earns Karma → Leaderboard → Searchable archive.

## Capabilities and Constraints

- Auth: email/password signup and login are live. Google OAuth is deferred to v1.1 (needs provider credentials).
- Groups: create/join via invite code, member list, admin settings (edit, regenerate invite, remove member), leave group.
- Questions: title + body, up to 3 tags, edit/delete own, feed filters (Newest, Trending, Unanswered, Solved), in-group search.
- Answers: one level only (no nested threads in v1), edit/delete own.
- Voting: one vote per user per item, toggle/change allowed, no self-voting, on both questions and answers.
- Accepted/Solved: asker (or admin) marks one answer; question shows a Solved badge.
- Karma: per-group, stored on membership; member profiles and a Top Helpers leaderboard (This Week / All-Time).
- Notifications for answers, votes, and accepted answers; report/moderation basics.
- AI summaries: generated per question (LLM when configured, extractive fallback otherwise); login + membership required.
- Payments: not live. No payment processor is configured; subscribing records a demo payment. Pro plans are deferred — undecided.
- Terminology: Group/Cohort, Solved (Accepted answer), Karma, Helper (emergent, high karma + accepted answers).

## Brand Commitments

- Product name: **KarmaQ** — preserve.
- Invite-only groups are a product commitment, not a setting to design away.
- Seeded demo cohorts and content (e.g. Watson Cohort, invite code `WATSON26`) stay in the product so it never looks blank; demo login credentials are not public anymore — real users register with their own email.

## Evidence on Hand

- `PRD.md` — product definition, target user, roles, core loop, feature verification status.
- `README.md` and `docs/` — shipped-feature evidence, screenshots/proof pages.
- `tests/e2e/` — Playwright suites covering auth, groups, Q&A, voting/karma, profiles/leaderboard, billing/PWA.
- Seeded demo content in the production database (groups, questions, answers, votes) — illustrative content only, authored by `@karmaq.test` demo accounts.

Absences future work must not fabricate: as of Dec 2026 there are no real registered users, testimonials, customers, benchmarks, or usage metrics yet.

## Product Principles

1. **Trust made visible** — votes and Solved marks should make reliable answers obvious at a glance, unlike a chat thread where all advice looks equal.
2. **Reward the helpers** — karma and recognition exist to make helping visible and worth returning for.
3. **Private by default** — closed, invite-only cohorts; the product is not a public feed.
4. **Findable, not scrollable** — answers must remain searchable and reusable instead of buried in chat.
5. **Real accounts, real cohorts** — growth comes from cohort members signing up with their own email and joining by invite code.
