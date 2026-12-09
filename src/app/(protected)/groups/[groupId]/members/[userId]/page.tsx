import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireMembership } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { timeAgo } from "@/lib/utils";

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ groupId: string; userId: string }>;
}) {
  const { groupId, userId } = await params;
  const { user: currentUser } = await requireMembership(groupId);

  const membership = await prisma.membership.findUnique({
    where: { userId_groupId: { userId, groupId } },
    include: { user: true },
  });
  if (!membership) notFound();

  const [acceptedCount, answersCount, questionsCount, higherKarma] = await Promise.all([
    prisma.answer.count({
      where: { authorId: userId, isAccepted: true, question: { groupId } },
    }),
    prisma.answer.count({ where: { authorId: userId, question: { groupId } } }),
    prisma.question.count({ where: { authorId: userId, groupId } }),
    prisma.membership.count({ where: { groupId, karma: { gt: membership.karma } } }),
  ]);

  const rank = higherKarma + 1;

  const [userQuestionIds, userAnswerIds, recentAnswers] = await Promise.all([
    prisma.question.findMany({ where: { authorId: userId, groupId }, select: { id: true } }),
    prisma.answer.findMany({
      where: { authorId: userId, question: { groupId } },
      select: { id: true },
    }),
    prisma.answer.findMany({
      where: { authorId: userId, question: { groupId } },
      include: { question: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const targetIds = [
    ...userQuestionIds.map((q) => q.id),
    ...userAnswerIds.map((a) => a.id),
  ];
  const upvotesReceived =
    targetIds.length === 0
      ? 0
      : await prisma.vote.count({ where: { value: 1, targetId: { in: targetIds } } });

  const stats = [
    { label: "Karma", value: Math.max(0, membership.karma) },
    { label: "Rank in group", value: `#${rank}` },
    { label: "Accepted answers", value: acceptedCount },
    { label: "Answers given", value: answersCount },
    { label: "Questions asked", value: questionsCount },
    { label: "Upvotes received", value: upvotesReceived },
  ];

  return (
    <div className="flex flex-col gap-5" data-testid="member-profile">
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-pine-tint font-display text-2xl font-bold text-pine-deep">
            {membership.user.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[28px] leading-tight font-bold tracking-tight">{membership.user.name}</h1>
              {membership.role === "admin" && <Badge>Admin</Badge>}
              {rank <= 3 && membership.karma > 0 && <Badge variant="success">Top Helper</Badge>}
              {membership.role !== "admin" && (membership.karma >= 50 || acceptedCount >= 5) && (
                <Badge variant="warning">Senior</Badge>
              )}
              {membership.user.batchTag && <Badge variant="outline">{membership.user.batchTag}</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Joined {timeAgo(membership.joinedAt)} · {Math.max(0, membership.karma)} karma in this group
            </p>
            {currentUser.id !== userId && (
              <Link href={`/messages/${userId}`} className="mt-2 inline-block">
                <Button size="sm" variant="outline" data-testid="message-profile-btn">
                  <MessageCircle className="h-4 w-4" /> Message
                </Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label} data-testid="profile-stat">
            <CardContent className="p-4 text-center">
              <p className="font-display text-2xl font-bold tabular-nums">{s.value}</p>
              <p className="text-xs tracking-wide text-muted-foreground uppercase">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent answers</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {recentAnswers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No answers yet in this group.</p>
          ) : (
            recentAnswers.map((a) => (
              <div key={a.id} className="rounded-lg bg-muted/60 p-3">
                <Link
                  href={`/groups/${groupId}/questions/${a.question.id}`}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  {a.question.title}
                </Link>
                <p className="mt-1 line-clamp-2 text-sm">{a.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {timeAgo(a.createdAt)}{a.isAccepted ? " · Accepted" : ""}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
