import Link from "next/link";
import { Globe, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { joinPublicGroupAction } from "@/lib/actions/groups";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { plural } from "@/lib/utils";

export default async function DiscoverGroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser();
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const groups = await prisma.group.findMany({
    where: {
      visibility: "public",
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      _count: { select: { memberships: true, questions: true } },
      memberships: { where: { userId: user.id }, select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const sorted = [...groups].sort(
    (a, b) => b._count.memberships - a._count.memberships,
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-[28px] leading-tight font-bold tracking-tight">
            <Globe className="h-6 w-6 text-primary" /> Discover public groups
          </h1>
          <p className="text-sm text-muted-foreground">
            Open cohorts anyone signed in can join — no invite code needed. Content stays for members.
          </p>
        </div>
        <form method="get" className="flex gap-2 sm:ml-auto sm:w-72">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={query} placeholder="Search public groups…" data-testid="discover-search" className="pl-8" />
          </div>
          <Button type="submit" variant="secondary" data-testid="discover-search-btn">Search</Button>
        </form>
      </div>

      {sorted.length === 0 ? (
        <Card data-testid="discover-empty">
          <CardContent className="p-8 text-center">
            <p className="font-medium">No public groups found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {query ? "Try different words — or create a public group yourself." : "Create a group and set it to public so others can find it."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {sorted.map((g) => {
            const joined = g.memberships.length > 0;
            return (
              <Card key={g.id} data-testid="public-group-card" data-group-id={g.id} className="h-full">
                <CardContent className="flex h-full flex-col gap-3 p-5">
                  <div className="flex gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border bg-pine-tint text-2xl">
                      {g.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{g.name}</span>
                        <Badge variant="success">Public</Badge>
                        {joined && <Badge variant="outline">Joined</Badge>}
                      </span>
                      {g.description && (
                        <span className="mt-0.5 block line-clamp-2 text-sm text-muted-foreground">{g.description}</span>
                      )}
                      <span className="mt-2 block text-xs text-muted-foreground">
                        {plural(g._count.memberships, "member")} · {plural(g._count.questions, "question")}
                      </span>
                    </span>
                  </div>
                  <div className="mt-auto flex gap-2 pt-1">
                    {joined ? (
                      <Link href={`/groups/${g.id}`}>
                        <Button size="sm" data-testid="open-public-btn">Open group</Button>
                      </Link>
                    ) : (
                      <form action={joinPublicGroupAction.bind(null, g.id)}>
                        <Button type="submit" size="sm" data-testid="join-public-btn">Join group</Button>
                      </form>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
