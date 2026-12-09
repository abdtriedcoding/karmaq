import Link from "next/link";
import { Bell } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/lib/actions/notifications";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { cn, timeAgo } from "@/lib/utils";

const TYPE_LABELS: Record<string, string> = {
  answer: "answered your question",
  accepted: "accepted your answer",
  upvote: "upvoted your post",
  comment: "commented on your post",
  message: "sent you a message",
};

export default async function NotificationsPage() {
  const user = await requireUser();
  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const actorIds = [...new Set(notifications.map((n) => n.actorId))];
  const actors = actorIds.length
    ? await prisma.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } })
    : [];
  const actorName = new Map(actors.map((a) => [a.id, a.name]));

  const hasUnread = notifications.some((n) => !n.isRead);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-[28px] leading-tight font-bold tracking-tight">
            <Bell className="h-6 w-6 text-primary" /> Notifications
          </h1>
          <p className="text-sm text-muted-foreground">Answers, upvotes, and accepted marks on your posts.</p>
        </div>
        {hasUnread && (
          <form action={markAllNotificationsReadAction} className="ml-auto">
            <Button type="submit" variant="outline" size="sm" data-testid="mark-all-read-btn">
              Mark all read
            </Button>
          </form>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-lg border bg-card p-8 text-center" data-testid="notifications-empty">
          <p className="font-medium">No notifications yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            When someone answers or upvotes your posts, it will show up here.
          </p>
        </div>
      ) : (
        <div className="divide-y overflow-hidden rounded-lg border bg-card">
          {notifications.map((n) => (
            <div
              key={n.id}
              data-testid="notification-row"
              className={cn("flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5", !n.isRead && "bg-pine-tint/50")}
            >
              <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", n.isRead ? "bg-border" : "bg-primary")} />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <strong>{actorName.get(n.actorId) ?? "Someone"}</strong>{" "}
                  {TYPE_LABELS[n.type] ?? n.type}
                </p>
                <p className="text-xs text-muted-foreground">{timeAgo(n.createdAt)}</p>
              </div>
              {!n.isRead && <Badge>New</Badge>}
              {n.type === "message" ? (
                <Link
                  href={`/messages/${n.actorId}`}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  View
                </Link>
              ) : (
                n.questionId &&
                n.groupId && (
                  <Link
                    href={`/groups/${n.groupId}/questions/${n.questionId}`}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    View
                  </Link>
                )
              )}
              {!n.isRead && (
                <form action={markNotificationReadAction.bind(null, n.id)}>
                  <Button type="submit" variant="ghost" size="sm" data-testid="mark-read-btn">
                    Mark read
                  </Button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
