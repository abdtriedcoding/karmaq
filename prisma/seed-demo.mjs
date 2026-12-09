import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const PASSWORD = "Password123!";

const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);
const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

async function main() {
  await prisma.vote.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.report.deleteMany();
  await prisma.answer.deleteMany();
  await prisma.questionTag.deleteMany();
  await prisma.question.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.group.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const usersData = [
    { key: "admin", name: "Asha Admin", email: "admin@karmaq.test", batchTag: "Faculty" },
    { key: "member", name: "Rahul Member", email: "member@karmaq.test", batchTag: "Batch 2026, CSE" },
    { key: "helper", name: "Priya Helper", email: "helper@karmaq.test", batchTag: "Batch 2025, CSE" },
    { key: "zoya", name: "Zoya Khan", email: "zoya@karmaq.test", batchTag: "Batch 2025, IT" },
    { key: "arjun", name: "Arjun Mehta", email: "arjun@karmaq.test", batchTag: "Batch 2026, CSE" },
    { key: "kabir", name: "Kabir Verma", email: "kabir@karmaq.test", batchTag: "Batch 2026, ECE" },
    { key: "neha", name: "Neha Nair", email: "neha@karmaq.test", batchTag: "Batch 2026, CSE" },
    { key: "dev", name: "Dev Patel", email: "dev@karmaq.test", batchTag: "Batch 2025, CSE" },
    { key: "sana", name: "Sana Ali", email: "sana@karmaq.test", batchTag: "Batch 2026, AI & DS" },
    { key: "outsider", name: "Outsider One", email: "outsider@karmaq.test", batchTag: null },
  ];

  const u = {};
  for (const item of usersData) {
    u[item.key] = await prisma.user.create({
      data: {
        name: item.name,
        email: item.email,
        passwordHash,
        batchTag: item.batchTag,
      },
    });
  }

  // Create groups
  const watson = await prisma.group.create({
    data: {
      name: "Watson Cohort",
      icon: "🎓",
      description:
        "Private Q&A for the Watson Full-Stack Cohort. Ask doubts, share clean solutions, and earn karma — no more buried WhatsApp threads.",
      rules:
        "1. Search before asking a duplicate question.\n2. Include error logs or minimal code snippets.\n3. Mark the helpful answer as Accepted so future students find it fast.",
      inviteCode: "WATSON26",
      createdById: u.admin.id,
    },
  });

  const dsaGroup = await prisma.group.create({
    data: {
      name: "DSA & Interview Prep",
      icon: "💻",
      description:
        "Daily LeetCode patterns, recursion/DP breakdowns, and mock interview prep for 2025 & 2026 placement batches.",
      rules: "Explain time & space complexity in your answers. Tag topics clearly (#dp, #graphs, #trees).",
      inviteCode: "DSAPREP26",
      createdById: u.helper.id,
    },
  });

  const sysDesignGroup = await prisma.group.create({
    data: {
      name: "System Design Lab",
      icon: "🚀",
      description:
        "Architecture deep-dives: caching, rate limiting, SQL vs NoSQL trade-offs, queues, and production case studies.",
      rules: "Keep discussions grounded in real trade-offs and latency/throughput numbers.",
      inviteCode: "SYSDESIGN",
      createdById: u.admin.id,
    },
  });

  // Track karma per (groupId, userId) so DB matches votes + accepted answers 100%
  const karmaMap = new Map();
  const addKarma = (groupId, userId, delta) => {
    const key = `${groupId}:${userId}`;
    karmaMap.set(key, (karmaMap.get(key) ?? 0) + delta);
  };

  const watsonMembers = [
    { key: "admin", role: "admin", joinedAt: daysAgo(45) },
    { key: "helper", role: "member", joinedAt: daysAgo(42) },
    { key: "zoya", role: "member", joinedAt: daysAgo(40) },
    { key: "dev", role: "member", joinedAt: daysAgo(38) },
    { key: "member", role: "member", joinedAt: daysAgo(30) },
    { key: "arjun", role: "member", joinedAt: daysAgo(28) },
    { key: "kabir", role: "member", joinedAt: daysAgo(25) },
    { key: "neha", role: "member", joinedAt: daysAgo(18) },
    { key: "sana", role: "member", joinedAt: daysAgo(12) },
  ];

  for (const m of watsonMembers) {
    await prisma.membership.create({
      data: {
        userId: u[m.key].id,
        groupId: watson.id,
        role: m.role,
        karma: 0,
        joinedAt: m.joinedAt,
      },
    });
  }

  const dsaMembers = [
    { key: "helper", role: "admin", joinedAt: daysAgo(35) },
    { key: "member", role: "member", joinedAt: daysAgo(27) },
    { key: "zoya", role: "member", joinedAt: daysAgo(32) },
    { key: "arjun", role: "member", joinedAt: daysAgo(20) },
    { key: "kabir", role: "member", joinedAt: daysAgo(19) },
    { key: "neha", role: "member", joinedAt: daysAgo(15) },
  ];

  for (const m of dsaMembers) {
    await prisma.membership.create({
      data: {
        userId: u[m.key].id,
        groupId: dsaGroup.id,
        role: m.role,
        karma: 0,
        joinedAt: m.joinedAt,
      },
    });
  }

  const sysMembers = [
    { key: "admin", role: "admin", joinedAt: daysAgo(22) },
    { key: "helper", role: "member", joinedAt: daysAgo(21) },
    { key: "zoya", role: "member", joinedAt: daysAgo(19) },
    { key: "dev", role: "member", joinedAt: daysAgo(16) },
  ];
  for (const m of sysMembers) {
    await prisma.membership.create({
      data: {
        userId: u[m.key].id,
        groupId: sysDesignGroup.id,
        role: m.role,
        karma: 0,
        joinedAt: m.joinedAt,
      },
    });
  }

  // Helper to get/create tags
  const tagCache = new Map();
  async function attachTags(questionId, tagNames) {
    for (const raw of tagNames) {
      const name = raw.toLowerCase();
      let tag = tagCache.get(name);
      if (!tag) {
        tag = await prisma.tag.upsert({
          where: { name },
          update: {},
          create: { name },
        });
        tagCache.set(name, tag);
      }
      await prisma.questionTag.create({
        data: { questionId, tagId: tag.id },
      });
    }
  }

  async function voteQuestion(question, voterKeys, downVoterKeys = []) {
    for (const vk of voterKeys) {
      if (u[vk].id === question.authorId) continue;
      await prisma.vote.create({
        data: {
          userId: u[vk].id,
          targetType: "question",
          targetId: question.id,
          value: 1,
          questionId: question.id,
          createdAt: new Date(question.createdAt.getTime() + 3600_000),
        },
      });
      addKarma(question.groupId, question.authorId, 2);
    }
    for (const dk of downVoterKeys) {
      if (u[dk].id === question.authorId) continue;
      await prisma.vote.create({
        data: {
          userId: u[dk].id,
          targetType: "question",
          targetId: question.id,
          value: -1,
          questionId: question.id,
          createdAt: new Date(question.createdAt.getTime() + 4000_000),
        },
      });
    }
  }

  async function voteAnswer(answer, groupId, voterKeys, downVoterKeys = []) {
    for (const vk of voterKeys) {
      if (u[vk].id === answer.authorId) continue;
      await prisma.vote.create({
        data: {
          userId: u[vk].id,
          targetType: "answer",
          targetId: answer.id,
          value: 1,
          answerId: answer.id,
          createdAt: new Date(answer.createdAt.getTime() + 1800_000),
        },
      });
      addKarma(groupId, answer.authorId, 5);
    }
    for (const dk of downVoterKeys) {
      if (u[dk].id === answer.authorId) continue;
      await prisma.vote.create({
        data: {
          userId: u[dk].id,
          targetType: "answer",
          targetId: answer.id,
          value: -1,
          answerId: answer.id,
          createdAt: new Date(answer.createdAt.getTime() + 2400_000),
        },
      });
      addKarma(groupId, answer.authorId, -2);
    }
  }

  // ==================== WATSON COHORT QUESTIONS ====================

  // 1. Pinned Announcement
  const wQ1 = await prisma.question.create({
    data: {
      groupId: watson.id,
      authorId: u.admin.id,
      isPinned: true,
      title: "Welcome to Watson Cohort Q&A — How Karma & Solved Answers Work",
      body: "Use this space for all technical doubts instead of letting answers get buried in WhatsApp.\n\n• Tag every question with up to 3 topics (e.g. #nextjs, #prisma, #css)\n• Upvote helpful answers (+5 karma) and mark the best one Accepted (+25 karma)\n• Weekly office hours: Thursdays 7:00 PM IST — drop blockers beforehand!",
      createdAt: daysAgo(11),
    },
  });
  await attachTags(wQ1.id, ["announcements", "guidelines"]);
  await voteQuestion(wQ1, ["helper", "zoya", "member", "arjun", "neha", "kabir"]);

  const wQ1A1 = await prisma.answer.create({
    data: {
      questionId: wQ1.id,
      authorId: u.helper.id,
      body: "Tip for newcomers: check the Solved tab first before posting — most Prisma setup and Next.js hydration issues from Week 1-3 are already answered there!",
      createdAt: daysAgo(10),
    },
  });
  await voteAnswer(wQ1A1, watson.id, ["admin", "member", "zoya", "arjun"]);

  // 2. High-voted Solved question (great for Question Detail & Trending!)
  const wQ2 = await prisma.question.create({
    data: {
      groupId: watson.id,
      authorId: u.member.id,
      title: "Why does Next.js App Router throw 'Hydration failed' when formatting dates with toLocaleTimeString()?",
      body: "I'm rendering `new Date(item.createdAt).toLocaleTimeString()` inside a Client Component, and Next.js throws a hydration mismatch warning in dev mode.\n\nServer renders UTC while my browser is IST (+05:30). Should I suppressHydrationWarning or format on the server?",
      createdAt: daysAgo(2),
    },
  });
  await attachTags(wQ2.id, ["nextjs", "react", "typescript"]);
  await voteQuestion(wQ2, ["helper", "zoya", "arjun", "dev", "neha", "sana", "admin"]);

  const wQ2A1 = await prisma.answer.create({
    data: {
      questionId: wQ2.id,
      authorId: u.helper.id,
      isAccepted: true,
      body: "Don't reach for suppressHydrationWarning right away — fix the root cause:\n\n1. Compute relative strings like `timeAgo(date)` inside a Server Component if they don't need live ticking.\n2. If you need the user's local timezone in a Client Component, initialize state as `null` and format inside `useEffect` (or pass a fixed `timeZone` option like `{ timeZone: 'UTC' }` to `Intl.DateTimeFormat`).\n\nThat keeps SSR and initial client hydration byte-for-byte identical.",
      createdAt: daysAgo(2),
    },
  });
  addKarma(watson.id, u.helper.id, 25);
  await voteAnswer(wQ2A1, watson.id, ["member", "admin", "zoya", "arjun", "dev", "kabir"]);

  const wQ2A2 = await prisma.answer.create({
    data: {
      questionId: wQ2.id,
      authorId: u.zoya.id,
      body: "Also worth noting: `useSyncExternalStore` with a server snapshot returning `null` is even cleaner than `useEffect` in React 19 because it avoids an extra cascading render warning.",
      createdAt: daysAgo(1),
    },
  });
  await voteAnswer(wQ2A2, watson.id, ["helper", "member", "dev"]);

  // 3. Prisma SQLite transaction question (Solved, recent)
  const wQ3 = await prisma.question.create({
    data: {
      groupId: watson.id,
      authorId: u.arjun.id,
      title: "Prisma + SQLite: how to keep karma updates atomic when toggling a vote?",
      body: "If two users upvote or switch votes at the same time, doing `findUnique` and then `update` separately risks drifting the karma counter. How should we wrap this in Prisma?",
      createdAt: daysAgo(3),
    },
  });
  await attachTags(wQ3.id, ["prisma", "sqlite", "backend"]);
  await voteQuestion(wQ3, ["member", "helper", "zoya", "dev"]);

  const wQ3A1 = await prisma.answer.create({
    data: {
      questionId: wQ3.id,
      authorId: u.zoya.id,
      isAccepted: true,
      body: "Wrap both the Vote upsert/delete AND the `membership.updateMany({ data: { karma: { increment: delta } } })` inside `prisma.$transaction(async (tx) => { ... })`.\n\nUsing atomic `{ increment: delta }` instead of reading-then-writing the integer guarantees concurrent votes never overwrite each other.",
      createdAt: daysAgo(3),
    },
  });
  addKarma(watson.id, u.zoya.id, 25);
  await voteAnswer(wQ3A1, watson.id, ["arjun", "helper", "admin", "member", "dev"]);

  // 4. CSS Flex/Grid question (Solved)
  const wQ4 = await prisma.question.create({
    data: {
      groupId: watson.id,
      authorId: u.kabir.id,
      title: "Tailwind CSS: long code blocks inside a flex row overflow the card on mobile",
      body: "On 390px screens, my question card expands past the viewport width whenever someone posts a long URL or invite token inside a flex child. Why doesn't `overflow-hidden` stop it?",
      createdAt: daysAgo(4),
    },
  });
  await attachTags(wQ4.id, ["css", "tailwind"]);
  await voteQuestion(wQ4, ["member", "neha", "sana"]);

  const wQ4A1 = await prisma.answer.create({
    data: {
      questionId: wQ4.id,
      authorId: u.dev.id,
      isAccepted: true,
      body: "Flex children default to `min-width: auto`, so they refuse to shrink below their content width! Add `min-w-0` on the flex child (`flex-1 min-w-0`) and `break-all` or `overflow-x-auto` on the URL/code block.",
      createdAt: daysAgo(4),
    },
  });
  addKarma(watson.id, u.dev.id, 25);
  await voteAnswer(wQ4A1, watson.id, ["kabir", "helper", "member", "arjun"]);

  // 5. React Hooks question (Solved by Priya earlier — > 7 days ago to differentiate All-Time vs This Week!)
  const wQ5 = await prisma.question.create({
    data: {
      groupId: watson.id,
      authorId: u.neha.id,
      title: "Best mental model for useEffect cleanup when fetching data on route param change?",
      body: "Sometimes when clicking between tabs fast, an older fetch resolves after the newer one and overwrites state. How do I prevent stale responses cleanly?",
      createdAt: daysAgo(9),
    },
  });
  await attachTags(wQ5.id, ["react", "typescript"]);
  await voteQuestion(wQ5, ["member", "arjun", "kabir", "sana"]);

  const wQ5A1 = await prisma.answer.create({
    data: {
      questionId: wQ5.id,
      authorId: u.helper.id,
      isAccepted: true,
      body: "Pass an `AbortController` signal to `fetch(url, { signal: controller.signal })` and call `controller.abort()` inside the `useEffect` cleanup function. Or better yet, fetch in a Server Component when using Next.js App Router!",
      createdAt: daysAgo(9),
    },
  });
  addKarma(watson.id, u.helper.id, 25);
  await voteAnswer(wQ5A1, watson.id, ["neha", "member", "zoya", "dev", "admin"]);

  // 6. Auth.js v5 question (Answered, not yet accepted, includes a downvoted bad answer!)
  const wQ6 = await prisma.question.create({
    data: {
      groupId: watson.id,
      authorId: u.sana.id,
      title: "Auth.js v5 Credentials provider: why does session.user.id return undefined in Server Actions?",
      body: "I set up NextAuth v5 beta with Credentials and JWT strategy, and `session.user.email` works, but `session.user.id` is missing when I call `auth()`.",
      createdAt: hoursAgo(18),
    },
  });
  await attachTags(wQ6.id, ["nextjs", "auth", "typescript"]);
  await voteQuestion(wQ6, ["member", "arjun", "kabir"]);

  const wQ6A1 = await prisma.answer.create({
    data: {
      questionId: wQ6.id,
      authorId: u.helper.id,
      body: "You need both callbacks in `auth.ts`: put `token.id = user.id` inside the `jwt` callback, and copy `session.user.id = token.id` inside the `session` callback. Also augment `Session['user']` in `src/types/next-auth.d.ts`.",
      createdAt: hoursAgo(14),
    },
  });
  await voteAnswer(wQ6A1, watson.id, ["sana", "member", "zoya"]);

  const wQ6A2 = await prisma.answer.create({
    data: {
      questionId: wQ6.id,
      authorId: u.kabir.id,
      body: "Just store the user ID in a plain browser cookie via `document.cookie` on login and read it directly — much simpler than configuring callbacks.",
      createdAt: hoursAgo(12),
    },
  });
  // Downvoted because insecure advice (and will be reported as wrong-info!)
  await voteAnswer(wQ6A2, watson.id, [], ["admin", "helper", "zoya"]);

  // 7. Question by Rahul Member with a good answer ready to show or answered by Zoya
  const wQ7 = await prisma.question.create({
    data: {
      groupId: watson.id,
      authorId: u.member.id,
      title: "Git rebase vs merge on a shared feature branch — which should we use for team PRs?",
      body: "Our 3-person capstone team keeps getting duplicate commits when pulling `main` into our feature branch. Should we use `git pull --rebase` or merge commits?",
      createdAt: hoursAgo(9),
    },
  });
  await attachTags(wQ7.id, ["git", "workflow"]);
  await voteQuestion(wQ7, ["arjun", "neha", "helper"]);

  const wQ7A1 = await prisma.answer.create({
    data: {
      questionId: wQ7.id,
      authorId: u.zoya.id,
      body: "Rule of thumb: use `git pull --rebase` on your personal branch so history stays linear, and squash-and-merge when merging the PR into `main`. Never rebase a branch that other teammates are actively pushing to.",
      createdAt: hoursAgo(7),
    },
  });
  await voteAnswer(wQ7A1, watson.id, ["member", "admin", "dev"]);

  // 8. Unanswered questions (for the Unanswered filter!)
  const wQ8 = await prisma.question.create({
    data: {
      groupId: watson.id,
      authorId: u.neha.id,
      title: "How to stream Server-Sent Events (SSE) from a Next.js Route Handler without buffering?",
      body: "I'm returning a `ReadableStream` from `app/api/stream/route.ts`, works locally in `next dev`, but batches chunks together behind a reverse proxy. Which headers are required?",
      createdAt: hoursAgo(5),
    },
  });
  await attachTags(wQ8.id, ["nextjs", "streaming"]);
  await voteQuestion(wQ8, ["member", "arjun", "helper"]);

  const wQ9 = await prisma.question.create({
    data: {
      groupId: watson.id,
      authorId: u.arjun.id,
      title: "Best way to seed Playwright E2E tests cleanly without slowing down every spec file?",
      body: "Right now we re-seed SQLite once in `webServer` startup and share it across tests. How do you avoid flaky state collisions when tests mutate data?",
      createdAt: hoursAgo(3),
    },
  });
  await attachTags(wQ9.id, ["playwright", "testing"]);
  await voteQuestion(wQ9, ["helper", "zoya", "member"]);

  const wQ10 = await prisma.question.create({
    data: {
      groupId: watson.id,
      authorId: u.sana.id,
      title: "Zod v4 safeParse vs parse in Next.js Server Actions — recommended error pattern?",
      body: "When a form submits invalid fields, should the Server Action return `{ error: '...' }` for `useActionState` or redirect with `?error=` searchParams?",
      createdAt: hoursAgo(1),
    },
  });
  await attachTags(wQ10.id, ["zod", "nextjs"]);

  // ==================== DSA & INTERVIEW PREP GROUP ====================
  const dQ1 = await prisma.question.create({
    data: {
      groupId: dsaGroup.id,
      authorId: u.member.id,
      isPinned: true,
      title: "Blind 75 & NeetCode 150 Weekly Tracker — Week 4 (Trees & Graphs)",
      body: "This week's focus: BFS/DFS, Topological Sort, and Union-Find. Post tricky edge cases here and explain your recurrence or invariant!",
      createdAt: daysAgo(5),
    },
  });
  await attachTags(dQ1.id, ["graphs", "roadmap"]);

  const dQ2 = await prisma.question.create({
    data: {
      groupId: dsaGroup.id,
      authorId: u.arjun.id,
      title: "How to spot whether a DP problem needs 1D rolling array vs 2D table?",
      body: "In Knapsack and Edit Distance I always get confused about loop direction when compressing from 2D `dp[i][j]` to 1D `dp[j]`.",
      createdAt: daysAgo(2),
    },
  });
  await attachTags(dQ2.id, ["dp", "algorithms"]);
  await voteQuestion(dQ2, ["member", "helper", "zoya"]);

  const dQ2A1 = await prisma.answer.create({
    data: {
      questionId: dQ2.id,
      authorId: u.member.id,
      isAccepted: true,
      body: "Look at which previous cells `dp[i][j]` reads from:\n• If it only reads `dp[i-1][j]` and `dp[i-1][j-w]` (0/1 Knapsack), iterate `j` BACKWARDS so you don't overwrite `dp[j-w]` from row `i-1`.\n• If it reads `dp[i][j-w]` (Unbounded Knapsack), iterate `j` FORWARDS!",
      createdAt: daysAgo(2),
    },
  });
  addKarma(dsaGroup.id, u.member.id, 25);
  await voteAnswer(dQ2A1, dsaGroup.id, ["arjun", "helper", "zoya", "kabir"]);

  const dQ3 = await prisma.question.create({
    data: {
      groupId: dsaGroup.id,
      authorId: u.kabir.id,
      title: "Sliding window: why does 'atMost(k) - atMost(k-1)' work for exact K distinct subarrays?",
      body: "Direct two-pointer fails when shrinking the window misses valid subarrays starting inside the window. Why does subtracting two `atMost` calls fix it in O(n)?",
      createdAt: hoursAgo(10),
    },
  });
  await attachTags(dQ3.id, ["sliding-window", "arrays"]);

  // ==================== SYSTEM DESIGN LAB GROUP ====================
  const sQ1 = await prisma.question.create({
    data: {
      groupId: sysDesignGroup.id,
      authorId: u.admin.id,
      title: "Token Bucket vs Sliding Window Log for API rate limiting at 50k RPS?",
      body: "Comparing Redis memory overhead and burst tolerance when implementing per-user rate limiting in an API gateway.",
      createdAt: daysAgo(4),
    },
  });
  await attachTags(sQ1.id, ["rate-limiting", "redis"]);
  const sQ1A1 = await prisma.answer.create({
    data: {
      questionId: sQ1.id,
      authorId: u.helper.id,
      isAccepted: true,
      body: "Token Bucket uses O(1) memory per key (2 numbers: tokens + lastRefill) and allows controlled bursts, whereas Sliding Window Log stores every timestamp. Use Token Bucket (or Sliding Window Counter) for high-throughput gateways.",
      createdAt: daysAgo(3),
    },
  });
  addKarma(sysDesignGroup.id, u.helper.id, 25);
  await voteAnswer(sQ1A1, sysDesignGroup.id, ["admin", "zoya", "dev"]);

  // Persist exact calculated karma onto memberships
  for (const [key, karma] of karmaMap.entries()) {
    const [groupId, userId] = key.split(":");
    await prisma.membership.update({
      where: { userId_groupId: { userId, groupId } },
      data: { karma },
    });
  }

  // ==================== NOTIFICATIONS ====================
  // Unread + read notifications for Rahul Member
  await prisma.notification.createMany({
    data: [
      {
        userId: u.member.id,
        actorId: u.zoya.id,
        type: "answer",
        groupId: watson.id,
        questionId: wQ7.id,
        answerId: wQ7A1.id,
        isRead: false,
        createdAt: hoursAgo(7),
      },
      {
        userId: u.member.id,
        actorId: u.helper.id,
        type: "upvote",
        groupId: watson.id,
        questionId: wQ2.id,
        isRead: false,
        createdAt: hoursAgo(11),
      },
      {
        userId: u.member.id,
        actorId: u.arjun.id,
        type: "accepted",
        groupId: dsaGroup.id,
        questionId: dQ2.id,
        answerId: dQ2A1.id,
        isRead: false,
        createdAt: daysAgo(1),
      },
      {
        userId: u.member.id,
        actorId: u.helper.id,
        type: "answer",
        groupId: watson.id,
        questionId: wQ2.id,
        answerId: wQ2A1.id,
        isRead: true,
        createdAt: daysAgo(2),
      },
    ],
  });

  // Notifications for Priya Helper
  await prisma.notification.createMany({
    data: [
      {
        userId: u.helper.id,
        actorId: u.member.id,
        type: "accepted",
        groupId: watson.id,
        questionId: wQ2.id,
        answerId: wQ2A1.id,
        isRead: false,
        createdAt: daysAgo(1),
      },
      {
        userId: u.helper.id,
        actorId: u.sana.id,
        type: "upvote",
        groupId: watson.id,
        questionId: wQ6.id,
        answerId: wQ6A1.id,
        isRead: false,
        createdAt: hoursAgo(10),
      },
    ],
  });

  // ==================== REPORTS (for Admin moderation screen) ====================
  await prisma.report.createMany({
    data: [
      {
        reporterId: u.helper.id,
        targetType: "answer",
        targetId: wQ6A2.id,
        reason: "wrong-info",
        status: "open",
        createdAt: hoursAgo(8),
      },
      {
        reporterId: u.member.id,
        targetType: "question",
        targetId: wQ4.id,
        reason: "other",
        status: "dismissed",
        createdAt: daysAgo(4),
      },
      {
        reporterId: u.zoya.id,
        targetType: "answer",
        targetId: wQ1A1.id,
        reason: "spam",
        status: "resolved",
        createdAt: daysAgo(9),
      },
    ],
  });

  console.log("Seeded rich demo data across 3 groups and 10 users.");
  for (const [key, karma] of karmaMap.entries()) {
    console.log("Karma", key, "=", karma);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
