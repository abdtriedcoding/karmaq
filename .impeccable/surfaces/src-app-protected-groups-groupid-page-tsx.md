---
version: 1
slug: "src-app-protected-groups-groupid-page-tsx"
primary_target: "src/app/(protected)/groups/[groupId]/page.tsx"
related_targets: []
---

# Surface brief — KarmaQ redesign (whole app)

Mode: Operate (app screens); Persuade (landing page only, borrowing the app's visual language).
Scope: shared shell/tokens, cohort Q&A feed (anchor), question detail + answers, ask-a-doubt, members + leaderboard (per-group karma), join-by-invite + signup, landing. Other routes inherit tokens/primitives.

Audience/job: cohort students (invite-only class/coaching/bootcamp groups) who currently ask doubts on WhatsApp; they must scan a feed fast, spot Solved vs Open, vote, ask, and see helpers' karma scoped to this cohort.
Proof/content: real seeded demo cohorts/questions (never blank); no invented users, testimonials, ratings, pricing, OAuth, or checkout. Payments stay disabled/demo.
Constraints: preserve KarmaQ name, invite-only model, seeded content, real-email signup, all existing routing/state/API bindings and data-testid hooks. No new UI libraries.

## Direction contract

THESIS: KarmaQ is a cohort doubt register — one ruled ledger where votes, Solved/Open state, and per-group karma are scannable at a glance; it refuses the generic SaaS card grid and marketing hero.
OWN-WORLD: deep pine ink on pale sage paper, white ruled rows with hairline dividers, stamp-like status chips (pine Solved, amber Open), Libre Franklin display over system sans body, tabular numerals for every count.
STORY: a student glancing between classes sees what is solved, what needs an answer, who helped most in this cohort — then votes, asks, or marks Solved.
FIRST VIEWPORT: deep-pine app bar with KarmaQ wordmark; group band (cohort icon, name, invite-only context, karma-in-this-cohort, Ask button); filter tabs; ledger rows led by a vote-score rail and closed by a status stamp.
FORM: seed: none (pinned) — "cohesive, high-signal study workspace—not generic SaaS cards, neon gradients, or marketing fluff", feed redesigned first as anchor.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
