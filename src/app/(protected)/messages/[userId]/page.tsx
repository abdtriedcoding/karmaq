import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { MessageThreadLive } from "@/components/message-thread-live";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { sendMessageAction, sharesGroupWith } from "@/lib/actions/messages";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { cn, timeAgo } from "@/lib/utils";

export default async function MessageThreadPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const user = await requireUser();
  const { userId: otherId } = await params;
  if (otherId === user.id) redirect("/messages");

  const other = await prisma.user.findUnique({
    where: { id: otherId },
    select: { id: true, name: true, batchTag: true },
  });
  if (!other) notFound();
  if (!(await sharesGroupWith(user.id, otherId))) redirect("/messages");

  const messages = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: user.id, receiverId: otherId },
        { senderId: otherId, receiverId: user.id },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  return (
    <div className="flex flex-col gap-4">
      <MessageThreadLive otherUserId={otherId} />
      <Link href="/messages" className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All messages
      </Link>

      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pine-tint font-bold text-pine-deep">
          {other.name.slice(0, 1).toUpperCase()}
        </span>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight" data-testid="thread-with">{other.name}</h1>
          {other.batchTag && <p className="text-xs text-muted-foreground">{other.batchTag}</p>}
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4">
          {messages.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground" data-testid="thread-empty">
              No messages yet — say hello.
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === user.id;
              return (
                <div key={m.id} data-testid="message-bubble" data-mine={mine ? "true" : "false"} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[80%] rounded-lg px-3.5 py-2 sm:max-w-[65%]", mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm border bg-card")}>
                    <p className="text-sm whitespace-pre-wrap">{m.body}</p>
                    <p className={cn("mt-0.5 text-right text-[11px]", mine ? "text-primary-foreground/70" : "text-muted-foreground")}>
                      {timeAgo(m.createdAt)}
                      {mine ? (m.isRead ? " · Read" : " · Sent") : ""}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <form action={sendMessageAction.bind(null, otherId)} className="flex gap-2">
        <Input name="body" required placeholder={`Message ${other.name.split(" ")[0]}…`} data-testid="message-input" autoComplete="off" />
        <Button type="submit" data-testid="message-send-btn">
          <Send className="h-4 w-4" /> <span className="hidden sm:inline">Send</span>
        </Button>
      </form>
      <Badge variant="outline" className="hidden" data-testid="thread-count">{messages.length}</Badge>
    </div>
  );
}
