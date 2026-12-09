import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { requireMembership } from "@/lib/guards";
import { KARMA, voteKarmaEffect } from "@/lib/karma";
import { prisma } from "@/lib/prisma";

const MEDALS = ["🥇", "🥈", "🥉"];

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
      ? "rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
      : "rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 className="text-xl font-bold">Top Helpers</h2>
          <p className="text-sm text-muted-foreground">
            {isWeek ? "Karma earned in the last 7 days" : "All-time karma in this group"}
          </p>
        </div>
        <div className="ml-auto flex gap-1">
          <Link href={`/groups/${groupId}/leaderboard?range=all`} data-testid="leaderboard-all" className={toggleClass(!isWeek)}>
            All time
          </Link>
          <Link href={`/groups/${groupId}/leaderboard?range=week`} data-testid="leaderboard-week" className={toggleClass(isWeek)}>
            This week
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-2" data-testid="leaderboard-list">
        {rows.map((row, i) => (
          <Card key={row.userId} data-testid="leaderboard-row">
            <CardContent className="flex items-center gap-3 p-4">
              <span className="w-8 text-center text-lg font-bold">
                {MEDALS[i] ?? `#${i + 1}`}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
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
                <span className="block text-lg leading-none font-bold" data-testid="leaderboard-score">{Math.max(0, row.score)}</span>
                <span className="text-[11px] tracking-wide text-muted-foreground uppercase">
                  {isWeek ? "pts this week" : "karma"}
                </span>
              </span>
            </CardContent>
          </Card>
        ))}
        {rows.length === 0 && (
          <p className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
            No members yet.
          </p>
        )}
      </div>
    </div>
  );
}
