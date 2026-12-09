import Link from "next/link";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { requireMembership } from "@/lib/guards";
import { KARMA, voteKarmaEffect } from "@/lib/karma";
import { prisma } from "@/lib/prisma";

export default async function LeaderboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const { groupId } = await params;
  const { range } = await searchParams;
  const isWeek = range === "week";
  await requireMembership(groupId);

  const memberships = await prisma.membership.findMany({
    where: { groupId },
    include: { user: true },
  });

  const acceptedGroups = await prisma.answer.groupBy({
    by: ["authorId"],
    where: { isAccepted: true, question: { groupId } },
    _count: { id: true },
  });
  const acceptedMap = new Map(acceptedGroups.map((g) => [g.authorId, g._count.id]));

  type Row = {
    userId: string;
    name: string;
    karma: number;
    score: number;
    accepted: number;
    joinedAt: Date;
  };

  let rows: Row[] = memberships.map((m) => ({
    userId: m.userId,
    name: m.user.name,
    karma: m.karma,
    score: m.karma,
    accepted: acceptedMap.get(m.userId) ?? 0,
    joinedAt: m.joinedAt,
  }));

  if (isWeek) {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const scores = new Map<string, number>(rows.map((r) => [r.userId, 0]));

    const acceptedRecent = await prisma.answer.findMany({
      where: { isAccepted: true, createdAt: { gte: since }, question: { groupId } },
      select: { authorId: true, question: { select: { authorId: true } } },
    });
    for (const a of acceptedRecent) {
      if (a.authorId === a.question.authorId) continue;
      scores.set(a.authorId, (scores.get(a.authorId) ?? 0) + KARMA.acceptedAnswer);
    }

    const recentVotes = await prisma.vote.findMany({
      where: {
        createdAt: { gte: since },
        OR: [{ question: { groupId } }, { answer: { question: { groupId } } }],
      },
      include: {
        question: { select: { authorId: true } },
        answer: { select: { authorId: true } },
      },
    });
    for (const v of recentVotes) {
      const authorId = v.targetType === "question" ? v.question?.authorId : v.answer?.authorId;
      if (!authorId || authorId === v.userId) continue;
      scores.set(authorId, (scores.get(authorId) ?? 0) + voteKarmaEffect(v.targetType, v.value));
    }

    rows = rows.map((r) => ({ ...r, score: scores.get(r.userId) ?? 0 }));
    rows.sort((a, b) => b.score - a.score || b.karma - a.karma || a.joinedAt.getTime() - b.joinedAt.getTime());
  } else {
    rows.sort((a, b) => b.score - a.score || a.joinedAt.getTime() - b.joinedAt.getTime());
  }

  const toggleClass = (active: boolean) =>
    active
      ? "-mb-px border-b-2 border-primary px-3 py-2 text-sm font-semibold text-primary"
      : "-mb-px border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Top Helpers</h2>
          <p className="text-sm text-muted-foreground">
            {isWeek ? "Karma earned in this cohort in the last 7 days" : "All-time karma in this cohort"}
          </p>
        </div>
        <div className="ml-auto flex gap-1 border-b">
          <Link href={`/groups/${groupId}/leaderboard?range=all`} data-testid="leaderboard-all" className={toggleClass(!isWeek)}>
            All time
          </Link>
          <Link href={`/groups/${groupId}/leaderboard?range=week`} data-testid="leaderboard-week" className={toggleClass(isWeek)}>
            This week
          </Link>
        </div>
      </div>

      <div className="divide-y overflow-hidden rounded-lg border bg-card" data-testid="leaderboard-list">
        {rows.map((row, i) => (
            <div key={row.userId} data-testid="leaderboard-row" className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
              <span
                className={
                  i === 0
                    ? "w-8 shrink-0 text-center font-display text-xl font-extrabold text-gold tabular-nums"
                    : "w-8 shrink-0 text-center font-display text-lg font-bold text-muted-foreground tabular-nums"
                }
              >
                {i + 1}
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pine-tint font-bold text-pine-deep">
                {row.name.slice(0, 1).toUpperCase()}
              </span>
              <Link
                href={`/groups/${groupId}/members/${row.userId}`}
                className="flex-1 font-medium hover:underline"
                data-testid="leaderboard-name"
              >
                {row.name}
              </Link>
              {row.accepted > 0 && <Badge variant="secondary">{row.accepted} accepted</Badge>}
              <span className="text-right">
                <span className="flex items-center gap-1 font-display text-lg leading-none font-bold text-gold tabular-nums" data-testid="leaderboard-score">
                  <Star className="h-4 w-4 fill-current" aria-hidden="true" />
                  {Math.max(0, row.score)}
                </span>
                <span className="mt-1 block text-[11px] tracking-wide text-muted-foreground uppercase">
                  {isWeek ? "pts this week" : "karma"}
                </span>
              </span>
            </div>
        ))}
        {rows.length === 0 && (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No members yet.
          </p>
        )}
      </div>
    </div>
  );
}
