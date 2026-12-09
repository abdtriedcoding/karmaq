import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { joinGroupAction } from "@/lib/actions/groups";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { plural } from "@/lib/utils";

export default async function JoinGroupPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const user = await requireUser();
  const group = await prisma.group.findUnique({
    where: { inviteCode: code.toUpperCase() },
    include: { _count: { select: { memberships: true } } },
  });

  if (!group) {
    return (
      <Card className="mx-auto w-full max-w-md">
        <CardContent className="p-8 text-center">
          <p className="font-semibold">Invite link not found</p>
          <p className="mt-1 text-sm text-muted-foreground">This invite code is invalid or has been regenerated.</p>
        </CardContent>
      </Card>
    );
  }

  const existing = await prisma.membership.findUnique({
    where: { userId_groupId: { userId: user.id, groupId: group.id } },
  });
  if (existing) redirect(`/groups/${group.id}`);

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-3 font-display text-2xl tracking-tight">
          <span className="flex h-12 w-12 items-center justify-center rounded-lg border bg-pine-tint text-2xl">{group.icon}</span> {group.name}
        </CardTitle>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary">
            <Lock className="h-3 w-3" /> Invite-only
          </Badge>
          <span>{plural(group._count.memberships, "member")} · You were invited to join this private cohort.</span>
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {group.description && <p className="text-sm">{group.description}</p>}
        {group.rules && (
          <div className="rounded-md border bg-pine-tint/60 p-3 text-sm">
            <p className="mb-1 font-medium">Group rules</p>
            <p className="whitespace-pre-wrap text-muted-foreground">{group.rules}</p>
          </div>
        )}
        <form action={joinGroupAction}>
          <input type="hidden" name="code" value={group.inviteCode} />
          <Button type="submit" className="w-full" data-testid="join-confirm-btn">
            Join {group.name}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
