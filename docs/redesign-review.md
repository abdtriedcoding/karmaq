# KarmaQ Redesign — Screenshot Review

The new **cohort-ledger** design: pine ink on paper, ruled rows instead of SaaS cards, Solved/Open stamps at a glance, and karma scoped to each cohort. Screenshots from the local build at 1440px (desktop) and 375px (mobile).

Legend: ✅ **Solved** (pine stamp, asker-accepted answer) · 🟡 **Open doubt** (gold dot, still needs an answer) · ⭐ **karma in this cohort** (never global)

> An interactive version of this page is at [`docs/redesign-review.html`](redesign-review.html) (download/open locally; click any screenshot to enlarge).

## Desktop — 1440px

### Landing page

`/`

![Landing page](review/desktop-landing.png)

Headline + real seeded-feed excerpt with vote counts and Solved/Open stamps. No fake proof.

### Log in

`/login`

![Log in](review/desktop-login.png)

Real-email login. Demo credentials removed.

### Sign up

`/signup`

![Sign up](review/desktop-signup.png)

Create your own account with email + password, then join a cohort by invite code.

### My Groups

`/groups`

![My Groups](review/desktop-mygroups.png)

Your cohorts, join-by-invite-code, and per-cohort karma.

### Discover public groups

`/groups/discover`

![Discover public groups](review/desktop-discover.png)

Open cohorts anyone signed in can join.

### Join a cohort (invite link)

`/groups/join/WATSON26`

![Join a cohort (invite link)](review/desktop-join.png)

Invite-only context, member count, and group rules before joining.

### Cohort Q&A feed — anchor screen

`/groups/<watson>`

![Cohort Q&A feed — anchor screen](review/desktop-feed.png)

Ledger rows: vote rail, title, meta, tags — and a Solved (pine) or Open (gold) stamp on every row. Filters as underline tabs.

### Question thread

`/groups/<id>/questions/<id>`

![Question thread](review/desktop-question2.png)

Open-doubt stamp, tabular vote widget, AI summary panel in palette, answer box.

### Ask a doubt

`/groups/<id>/questions/new`

![Ask a doubt](review/desktop-ask.png)

Search-first guidance so solved doubts do not get re-asked.

### Members

`/groups/<id>/members`

![Members](review/desktop-members.png)

Per-cohort karma with gold stars, role badges (Admin / Top Helper / Senior).

### Member profile (in cohort)

`/groups/<id>/members/<userId>`

![Member profile (in cohort)](review/desktop-member-profile.png)

Karma, rank in this group, accepted answers — scoped to the cohort.

### Leaderboard — Top Helpers

`/groups/<id>/leaderboard`

![Leaderboard — Top Helpers](review/desktop-leaderboard.png)

Rank numerals (no emoji medals), karma in this cohort, All time / This week.


## Mobile — 375px

### Landing

`/`

![Landing](review/mobile-landing.png)

375px: headline, CTAs, feed excerpt, and mechanism rows stack cleanly.

### Log in

`/login`

![Log in](review/mobile-login.png)

Single-column auth card.

### Sign up

`/signup`

![Sign up](review/mobile-signup.png)

Name, email, password, optional batch tag.

### Cohort feed

`/groups/<watson>`

![Cohort feed](review/mobile-feed-viewport.png)

Stacked group header with full-width Ask button; vote rail + status stamp stay scannable.

### Question thread

`/groups/<id>/questions/<id>`

![Question thread](review/mobile-question2.png)

Display title, Open stamp, vote widget, AI panel — no horizontal overflow.


---

Seeded demo content shown throughout (Watson Cohort etc.) so nothing looks blank. No user counts, testimonials, ratings, pricing, or checkout appear anywhere — by design. Payments remain disabled/demo.
