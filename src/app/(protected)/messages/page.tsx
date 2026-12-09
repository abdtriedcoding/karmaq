import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { timeAgo } from "@/lib/utils";

export default async function MessagesPage() {
  const user = await requireUser();

  const myGroupIds = (
    await prisma.membership.findMany({
      where: { userId: user.id },
      select: { groupId: true },
    })
  ).map((m) => m.groupId);

  const coMembers = myGroupIds.length
    ? await prisma.user.findMany({
        where: {
          id: { not: user.id },
          memberships: { some: { groupId: { in: myGroupIds } } },
        },
        select: { id: true, name: true, batchTag: true },
        orderBy: { name: "asc" },
      })
    : [];

  const messages = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: user.id },
        { receiverId: user.id },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 1000,
  });

  const byOther = new Map<string, { last?: (typeof messages)[number]; unread: number }>();
  for (const m of messages) {
    const otherId = m.senderId === user.id ? m.receiverId : m.senderId;
    const entry = byOther.get(otherId) ?? { unread: 0 };
    if (!entry.last) entry.last = m;
    if (m.receiverId === user.id && !m.isRead) entry.unread += 1;
    byOther.set(otherId, entry);
  }

  const withHistory = coMembers
    .filter((u) => byOther.has(u.id))
    .sort(
      (a, b) =>
        (byOther.get(b.id)?.last?.createdAt.getTime() ?? 0) -
        (byOther.get(a.id)?.last?.createdAt.getTime() ?? 0),
    );
  const withoutHistory = coMembers.filter((u) => !byOther.has(u.id));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-[28px] leading-tight font-bold tracking-tight">
          <MessageCircle className="h-6 w-6 text-primary" /> Messages
        </h1>
        <p className="text-sm text-muted-foreground">
          Direct messages with people who share a group with you.
        </p>
      </div>

      {coMembers.length === 0 ? (
        <div className="rounded-lg border bg-card p-8 text-center" data-testid="messages-empty">
          <p className="font-medium">No one to message yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Join or create a group first — you can message anyone in your groups.
          </p>
        </div>
      ) : (
        <>
          {withHistory.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Conversations</h2>
              <div className="divide-y overflow-hidden rounded-lg border bg-card">
                {withHistory.map((u) => {
                  const info = byOther.get(u.id)!;
                  const last = info.last!;
                  return (
                    <Link
                      key={u.id}
                      href={`/messages/${u.id}`}
                      data-testid="conversation-row"
                      data-user-id={u.id}
                      className="flex flex-wrap items-center gap-3 px-4 py-3.5 transition-colors hover:bg-pine-tint/50 sm:px-5"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pine-tint font-bold text-pine-deep">
                        {u.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{u.name}</span>
                        <span className="block truncate text-sm text-muted-foreground" data-testid="conversation-last">
                          {last.senderId === user.id ? "You: " : ""}
                          {last.body}
                        </span>
                      </span>
                      <span className="flex flex-col items-end gap-1">
                        <span className="text-xs text-muted-foreground">{timeAgo(last.createdAt)}</span>
                        {info.unread > 0 && (
                          <Badge data-testid="conversation-unread">{info.unread} new</Badge>
                        )}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {withoutHistory.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Start a chat</h2>
              <div className="divide-y overflow-hidden rounded-lg border bg-card">
                {withoutHistory.map((u) => (
                  <div key={u.id} data-testid="start-chat-row" data-user-id={u.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pine-tint font-bold text-pine-deep">
                      {u.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{u.name}</span>
                      {u.batchTag && <span className="block text-xs text-muted-foreground">{u.batchTag}</span>}
                    </span>
                    <Link href={`/messages/${u.id}`}>
                      <Button size="sm" variant="outline" data-testid="start-chat-btn">
                        <MessageCircle className="h-4 w-4" /> Message
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
