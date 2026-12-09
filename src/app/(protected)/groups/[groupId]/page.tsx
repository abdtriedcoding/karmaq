import Link from "next/link";
import { Pin, Search } from "lucide-react";
import { QuestionCard } from "@/components/question-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireMembership } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

const FILTERS = [
  { key: "newest", label: "Newest" },
  { key: "trending", label: "Trending" },
  { key: "unanswered", label: "Unanswered" },
  { key: "solved", label: "Solved" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default async function GroupFeedPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ filter?: string; q?: string }>;
}) {
  const { groupId } = await params;
  await requireMembership(groupId);
  const { filter: rawFilter, q } = await searchParams;
  const filter: FilterKey = FILTERS.some((f) => f.key === rawFilter)
    ? (rawFilter as FilterKey)
    : "newest";
  const query = q?.trim() ?? "";

  const questions = await prisma.question.findMany({
    where: {
      groupId,
      ...(query
        ? {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { body: { contains: query, mode: "insensitive" } },
              { tags: { some: { tag: { name: { contains: query.toLowerCase(), mode: "insensitive" } } } } },
            ],
          }
        : {}),
    },
    include: {
      author: { select: { name: true } },
      tags: { include: { tag: true } },
      votes: { select: { value: true } },
      answers: { select: { isAccepted: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const net = (qq: (typeof questions)[number]) =>
    qq.votes.reduce((sum, v) => sum + v.value, 0);

  let filtered = [...questions];
  if (filter === "solved") filtered = filtered.filter((qq) => qq.answers.some((a) => a.isAccepted));
  if (filter === "unanswered") filtered = filtered.filter((qq) => qq.answers.length === 0);
  if (filter === "trending") {
    filtered.sort((a, b) => net(b) - net(a) || b.createdAt.getTime() - a.createdAt.getTime());
  }

  const showPinned = filter === "newest" && !query;
  const pinned = showPinned ? filtered.filter((qq) => qq.isPinned) : [];
  const main = showPinned ? filtered.filter((qq) => !qq.isPinned) : filtered;

  const hrefFor = (key: string) =>
    `/groups/${groupId}?filter=${key}${query ? `&q=${encodeURIComponent(query)}` : ""}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1 border-b">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={hrefFor(f.key)}
              data-testid={`filter-${f.key}`}
              aria-current={filter === f.key ? "page" : undefined}
              className={
                filter === f.key
                  ? "-mb-px border-b-2 border-primary px-3 py-2 text-sm font-semibold text-primary"
                  : "-mb-px border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              }
            >
              {f.label}
            </Link>
          ))}
        </div>
        <form method="get" className="flex gap-2 sm:ml-auto sm:w-72">
          {filter !== "newest" && <input type="hidden" name="filter" value={filter} />}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={query} placeholder="Search questions…" data-testid="search-input" className="pl-8" />
          </div>
          <Button type="submit" variant="secondary" data-testid="search-btn">Search</Button>
        </form>
      </div>

      {query && (
        <p className="text-sm text-muted-foreground">
          Results for <strong className="text-foreground">“{query}”</strong> ·{" "}
          <Link href={`/groups/${groupId}`} className="text-primary hover:underline">clear</Link>
        </p>
      )}

      {pinned.length > 0 && (
        <section data-testid="pinned-section" className="flex flex-col gap-2">
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            <Pin className="h-4 w-4 text-primary" /> Pinned by admin
          </h2>
          <div className="divide-y overflow-hidden rounded-lg border bg-card">
            {pinned.map((qq) => (
              <QuestionCard key={qq.id} groupId={groupId} question={qq} />
            ))}
          </div>
        </section>
      )}

      <section data-testid="feed-list">
        {main.length === 0 ? (
          <div className="rounded-lg border bg-card p-8 text-center" data-testid="feed-empty">
            <p className="font-medium">
              {filter === "unanswered"
                ? "Every question has an answer 🎉"
                : filter === "solved"
                  ? "No solved questions yet"
                  : query
                    ? "No questions match your search"
                    : "No questions yet"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {query && filter !== "unanswered" && filter !== "solved"
                ? "Try different words, or ask this question yourself."
                : "Be the first to ask something in this group."}
            </p>
            <div className="mt-3 flex justify-center gap-2">
              <Badge variant="secondary">Tip: search before asking</Badge>
            </div>
          </div>
        ) : (
          <div className="divide-y overflow-hidden rounded-lg border bg-card">
            {main.map((qq) => (
              <QuestionCard key={qq.id} groupId={groupId} question={qq} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
