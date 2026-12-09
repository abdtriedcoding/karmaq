import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Flag, HelpCircle, Settings, Trophy, Users } from "lucide-react";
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
    "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-3xl">
          {group.icon}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold">
            {group.name}
            {group.visibility === "public" && (
              <Badge variant="success" data-testid="group-visibility-badge">Public</Badge>
            )}
          </h1>
          {group.description && <p className="text-sm text-muted-foreground">{group.description}</p>}
          <p className="mt-1 text-xs text-muted-foreground">
            {plural(group._count.memberships, "member")} · {plural(group._count.questions, "question")}
            {isAdmin ? " · You are an admin" : ` · ${Math.max(0, membership.karma)} karma`}
          </p>
        </div>
        <Link href={`/groups/${groupId}/questions/new`}>
          <Button data-testid="ask-question-btn">
            <HelpCircle className="h-4 w-4" /> Ask a question
          </Button>
        </Link>
      </div>

      <nav className="flex flex-wrap items-center gap-1 border-b pb-3">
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
