import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Flag, HelpCircle, Lock, Settings, Star, Trophy, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { leaveGroupAction } from "@/lib/actions/groups";
import { requireMembership } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { plural } from "@/lib/utils";

export default async function GroupLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  const { membership } = await requireMembership(groupId);
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: { _count: { select: { memberships: true, questions: true } } },
  });
  if (!group) notFound();
  const isAdmin = membership.role === "admin";

  const tabClass =
    "-mb-px flex items-center gap-1.5 border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border bg-pine-tint text-3xl">
          {group.icon}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 font-display text-[28px] leading-tight font-bold tracking-tight">
            {group.name}
            {group.visibility === "public" ? (
              <Badge variant="success" data-testid="group-visibility-badge">Public</Badge>
            ) : (
              <Badge variant="secondary" data-testid="group-visibility-badge">
                <Lock className="h-3 w-3" /> Invite-only
              </Badge>
            )}
          </h1>
          {group.description && <p className="mt-0.5 text-sm text-muted-foreground">{group.description}</p>}
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span>{plural(group._count.memberships, "member")}</span>
            <span aria-hidden="true">·</span>
            <span>{plural(group._count.questions, "question")}</span>
            {isAdmin ? (
              <>
                <span aria-hidden="true">·</span>
                <span>You are an admin</span>
              </>
            ) : (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-gold">
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  {Math.max(0, membership.karma)} karma in this cohort
                </span>
              </>
            )}
          </p>
        </div>
        </div>
        <Link href={`/groups/${groupId}/questions/new`} className="w-full sm:w-auto">
          <Button data-testid="ask-question-btn" className="w-full sm:w-auto">
            <HelpCircle className="h-4 w-4" /> Ask a question
          </Button>
        </Link>
      </div>

      <nav className="flex flex-wrap items-center gap-1 border-b">
        <Link href={`/groups/${groupId}`} className={tabClass}>Questions</Link>
        <Link href={`/groups/${groupId}/members`} className={tabClass}>
          <Users className="h-4 w-4" /> Members
        </Link>
        <Link href={`/groups/${groupId}/leaderboard`} className={tabClass}>
          <Trophy className="h-4 w-4" /> Leaderboard
        </Link>
        {isAdmin && (
          <>
            <Link href={`/groups/${groupId}/settings`} className={tabClass}>
              <Settings className="h-4 w-4" /> Settings
            </Link>
            <Link href={`/groups/${groupId}/reports`} className={tabClass}>
              <Flag className="h-4 w-4" /> Reports
            </Link>
          </>
        )}
        <form action={leaveGroupAction.bind(null, groupId)} className="ml-auto">
          <Button type="submit" variant="ghost" size="sm" className="text-red-600 hover:text-red-700" data-testid="leave-group-btn">
            Leave group
          </Button>
        </form>
      </nav>

      {children}
    </div>
  );
}
