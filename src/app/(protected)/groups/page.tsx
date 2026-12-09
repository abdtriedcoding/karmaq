import Link from "next/link";
import { Globe, Plus, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { joinGroupAction } from "@/lib/actions/groups";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { plural } from "@/lib/utils";

export default async function MyGroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { error } = await searchParams;
  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    orderBy: { joinedAt: "desc" },
    include: { group: { include: { _count: { select: { memberships: true, questions: true } } } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-[28px] leading-tight font-bold tracking-tight">My Groups</h1>
          <p className="text-sm text-muted-foreground">Your private cohort Q&amp;A spaces.</p>
        </div>
        <div className="ml-auto flex gap-2">
          <Link href="/groups/discover">
            <Button variant="outline" data-testid="discover-link">
              <Globe className="h-4 w-4" /> Discover
            </Button>
          </Link>
          <Link href="/groups/new">
            <Button data-testid="new-group-link">
              <Plus className="h-4 w-4" /> Create group
            </Button>
          </Link>
        </div>
      </div>

      {error === "invalid-code" && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          That invite code was not found. Check it and try again.
        </p>
      )}

      <Card>
        <CardContent className="flex flex-col gap-3 p-5">
          <form action={joinGroupAction} className="flex w-full flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="code" className="text-sm font-medium">Join with invite code</label>
              <Input id="code" name="code" required placeholder="e.g. WATSON26" data-testid="join-code-input" className="uppercase" />
            </div>
            <Button type="submit" variant="secondary" data-testid="join-group-btn">Join group</Button>
          </form>
          <p className="text-xs text-muted-foreground">
            Explore public demo cohorts with invite codes{" "}
            <strong className="text-foreground">WATSON26</strong>,{" "}
            <strong className="text-foreground">DSAPREP26</strong>, or{" "}
            <strong className="text-foreground">SYSDESIGN</strong>.
          </p>
        </CardContent>
      </Card>

      {memberships.length === 0 ? (
        <Card data-testid="empty-groups">
          <CardContent className="p-8 text-center">
            <p className="font-medium">You are not in any group yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a cohort group or join one with an invite code from your admin.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {memberships.map((m) => (
            <Link key={m.id} href={`/groups/${m.groupId}`} data-testid="group-card">
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardContent className="flex gap-4 p-5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border bg-pine-tint text-2xl">
                    {m.group.icon}
                  </span>
                  <span>
                    <span className="flex flex-wrap items-center gap-2 font-semibold">
                      {m.group.name}
                      {m.group.visibility === "public" && <Badge variant="success">Public</Badge>}
                    </span>
                    {m.group.description && (
                      <span className="mt-0.5 block line-clamp-2 text-sm text-muted-foreground">
                        {m.group.description}
                      </span>
                    )}
                    <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span>{plural(m.group._count.memberships, "member")}</span>
                      <span aria-hidden="true">·</span>
                      <span>{plural(m.group._count.questions, "question")}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-gold">
                        <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        {Math.max(0, m.karma)} karma in this cohort
                      </span>
                      {m.role === "admin" && <span>· Admin</span>}
                    </span>
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
