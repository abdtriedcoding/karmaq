---
name: KarmaQ
description: "Cohort doubt register — pine ink on paper, ruled ledger rows, Solved stamps, per-cohort karma"
colors:
  pine: "#1c5b40"
  pine-hover: "#174a34"
  pine-deep: "#113a28"
  pine-tint: "#e3eee1"
  paper: "#f4f6f0"
  ink: "#17251e"
  card: "#ffffff"
  muted: "#e7ece0"
  muted-foreground: "#4f6154"
  accent: "#e1e8d8"
  border: "#d3dcc8"
  input: "#aebfa1"
  gold: "#8a5a00"
  gold-bg: "#faf0cf"
typography:
  display:
    fontFamily: "Libre Franklin, ui-sans-system, system-ui, sans-serif"
    fontWeight: 700
    fontSize: "1.75rem"
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Libre Franklin, ui-sans-system, system-ui, sans-serif"
    fontWeight: 400
  label:
    fontFamily: "Libre Franklin, ui-sans-system, system-ui, sans-serif"
    fontWeight: 600
    fontSize: "0.6875rem"
    letterSpacing: "0.06em"
rounded:
  md: "6px"
  lg: "8px"
  full: "9999px"
spacing:
  container: "64rem"
  row-pad-x: "20px"
  row-pad-y: "14px"
components:
  button-primary:
    backgroundColor: "{colors.pine}"
    textColor: "#f2f7f1"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.pine-hover}"
    textColor: "#f2f7f1"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  badge-solved:
    backgroundColor: "{colors.pine-tint}"
    textColor: "{colors.pine-deep}"
    rounded: "{rounded.full}"
  badge-open:
    backgroundColor: "{colors.gold-bg}"
    textColor: "{colors.gold}"
    rounded: "{rounded.full}"
  app-bar:
    backgroundColor: "{colors.pine}"
    textColor: "#f2f7f1"
---

## Overview

KarmaQ's visual world is a **cohort doubt register**: a ruled ledger where every question is a row you can scan in seconds — vote score at the left, title in the middle, a Solved/Open stamp at the right. Deep pine ink on pale sage paper; white ruled surfaces; hairline dividers instead of SaaS card grids. The register metaphor carries the product mechanism: votes and asker-marked Solved answers make trust visible, and karma is always scoped to the current cohort.

Creative North Star: **The Cohort Register**.

## Colors

- **Pine** (`{colors.pine}`) is the one committed accent: app bar, primary buttons, active tabs, selection, focus rings.
- **Paper** (`{colors.paper}`) is the page ground; **card white** is the ledger surface. Ink text is pine-black (`{colors.ink}`), secondary text is sage (`{colors.muted-foreground}`, ≥4.5:1 on paper and white).
- **Status does the color work:** Solved = pine tint + pine-deep text (`badge-solved`); Open = gold tint + gold text with a dot (`badge-open`); karma numerals/icons are gold. Never use red except destructive actions and unread badges.
- Borders are sage hairlines (`{colors.border}`); form fields use the slightly stronger `{colors.input}`.

## Typography

Libre Franklin everywhere (loaded via `next/font/google` as `--font-franklin`). Display face (`font-display`) for page/group titles, names, and big tabular numbers — semibold/bold, tight tracking. Body is the same family at regular weight. All counts (votes, karma, ranks) use `tabular-nums`. Uppercase micro-labels are 11px semibold with wide tracking, used sparingly (vote rails, karma captions, section eyebrows are **not** used above headings).

## Layout

- App shell: deep-pine sticky bar (wordmark, nav, profile, sign-out); content column `max-w-5xl` (64rem) centered, 16px gutters.
- Group header: cohort icon tile, display title, invite-only/public chip, member/question counts and gold per-cohort karma; Ask button top-right on desktop, full-width below on mobile.
- Lists (feed, members, leaderboard) are single bordered containers with `divide-y` hairline rows — never a grid of cards. Rows: 20px horizontal / 14px vertical padding on desktop, 16/14 on mobile.
- Landing (Persuade) borrows the same ledger: headline left, a real feed excerpt right, mechanism as divided rows below. No hero-metric templates, no fake social proof.

## Elevation & Depth

Flat by design. Surfaces separate by hairline borders and ground tint, not shadows. Cards, rows, and panels carry no drop shadow; the pine app bar carries no shadow. Focus rings are 2px pine.

## Shapes

Small radii: 6px controls/inputs, 8px containers/cards, full-round status chips and avatars. No pills-as-buttons, no one-sided accent bars, no hard offset shadows, no gradients.

## Components

- **Question row (anchor):** vote-score rail (display numeral + "votes" micro-label), title (semibold, pine underline on hover), 2-line body snippet, meta line (author · age · answers · tag chips), status stamp right (Solved pine / Open gold dot; Pinned gold badge under it when pinned).
- **Vote widget:** bordered 32px chevron buttons; active vote fills pine; net score in bold tabular display numerals with an "N up · M down" caption on ≥sm.
- **Tabs/filters:** underline style — 2px bottom border, pine + semibold when active, transparent otherwise. Never pill backgrounds.
- **Karma:** gold star icon + tabular numeral; always captioned "in this cohort" / "karma in this group" — never global.
- **Buttons:** pine primary (hover pine-hover), muted secondary, bordered outline, ghost. 6px radius.
- **AI panel:** pine-tinted surface (`pine-tint/40`) with pine border — part of the ledger, not a violet add-on.
- **Accepted answer:** pine-tinted card with pine border/ring; Open questions show the gold Open stamp so state is unmistakable either way.

## Do's and Don'ts

- Do keep Solved vs Open, vote counts, per-cohort karma, and invite-only context scannable within seconds.
- Do preserve seeded demo cohorts/content so screens never look blank; do not invent users, testimonials, ratings, pricing, or counts.
- Don't use generic SaaS card grids, neon gradients, glassmorphism, or marketing fluff.
- Don't use emoji as icons (rank medals are numerals; karma is a drawn star). Group icons are user-chosen content and stay.
- Don't rebuild with new UI libraries; extend `src/components/ui/*` and the tokens in `src/app/globals.css`.
