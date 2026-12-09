import Link from "next/link";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { removeMemberAction } from "@/lib/actions/groups";
import { requireMembership } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { plural, timeAgo } from "@/lib/utils";

export default async function MembersPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  const { user, membership: current } = await requireMembership(groupId);
  const isAdmin = current.role === "admin";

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

  const answerGroups = await prisma.answer.groupBy({
    by: ["authorId"],
    where: { question: { groupId } },
    _count: { id: true },
  });
  const answersMap = new Map(answerGroups.map((g) => [g.authorId, g._count.id]));

  const byKarma = [...memberships].sort((a, b) => b.karma - a.karma || a.joinedAt.getTime() - b.joinedAt.getTime());
  const topHelperIds = new Set(byKarma.slice(0, 3).filter((m) => m.karma > 0).map((m) => m.userId));

  const sorted = [...memberships].sort((a, b) => {
    const aAdmin = a.role === "admin" ? 0 : 1;
    const bAdmin = b.role === "admin" ? 0 : 1;
    return aAdmin - bAdmin || b.karma - a.karma;
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Members</h2>
        <p className="text-sm text-muted-foreground">{memberships.length} people in this cohort</p>
      </div>
      <div className="divide-y overflow-hidden rounded-lg border bg-card" data-testid="member-list">
        {sorted.map((m) => (
            <div key={m.id} data-testid="member-row" className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pine-tint font-bold text-pine-deep">
                {m.user.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/groups/${groupId}/members/${m.userId}`} className="font-medium hover:underline" data-testid="member-name">
                    {m.user.name}
                  </Link>
                  {m.role === "admin" && <Badge>Admin</Badge>}
                  {topHelperIds.has(m.userId) && <Badge variant="success">Top Helper</Badge>}
                  {m.role !== "admin" && (m.karma >= 50 || (acceptedMap.get(m.userId) ?? 0) >= 5) && (
                    <Badge variant="warning">Senior</Badge>
                  )}
                  {m.user.batchTag && <Badge variant="outline">{m.user.batchTag}</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">
                  Joined {timeAgo(m.joinedAt)} · {plural(answersMap.get(m.userId) ?? 0, "answer")} ·{" "}
                  {acceptedMap.get(m.userId) ?? 0} accepted
                </p>
              </div>
              <div className="text-right">
                <p className="flex items-center justify-end gap-1 font-display text-lg leading-none font-bold tabular-nums text-gold" data-testid="member-karma">
                  <Star className="h-4 w-4 fill-current" aria-hidden="true" />
                  {Math.max(0, m.karma)}
                </p>
                <p className="mt-1 text-[11px] tracking-wide text-muted-foreground uppercase">karma in this cohort</p>
              </div>
              {m.userId !== user.id && (
                <Link href={`/messages/${m.userId}`}>
                  <Button type="submit" variant="outline" size="sm" data-testid="message-member-btn">
                    Message
                  </Button>
                </Link>
              )}
              {isAdmin && m.role === "member" && m.userId !== user.id && (
                <form action={removeMemberAction.bind(null, groupId)}>
                  <input type="hidden" name="memberUserId" value={m.userId} />
                  <Button type="submit" variant="outline" size="sm" className="text-red-600 hover:text-red-700" data-testid="remove-member-btn">
                    Remove
                  </Button>
                </form>
              )}
            </div>
        ))}
      </div>
    </div>
  );
}
