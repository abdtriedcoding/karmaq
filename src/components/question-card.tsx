import Link from "next/link";
import { CheckCircle2, MessagesSquare, Pin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { plural, timeAgo } from "@/lib/utils";

export type QuestionCardData = {
  id: string;
  title: string;
  body: string;
  isPinned: boolean;
  createdAt: Date;
  author: { name: string };
  tags: { tag: { name: string } }[];
  votes: { value: number }[];
  answers: { isAccepted: boolean }[];
};

export function QuestionCard({ groupId, question }: { groupId: string; question: QuestionCardData }) {
  const solved = question.answers.some((a) => a.isAccepted);
  const netVotes = question.votes.reduce((sum, v) => sum + v.value, 0);
  return (
    <Link
      href={`/groups/${groupId}/questions/${question.id}`}
      className="group block px-4 py-3.5 transition-colors hover:bg-pine-tint/50 sm:px-5"
      data-testid="question-card"
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="w-11 shrink-0 pt-0.5 text-center">
          <span className="block font-display text-xl leading-none font-bold tabular-nums">{netVotes}</span>
          <span className="mt-1 block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            votes
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-[17px] leading-snug font-semibold group-hover:text-primary group-hover:underline group-hover:decoration-2 group-hover:underline-offset-2">
              {question.title}
            </h3>
          </div>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{question.body}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{question.author.name}</span>
            <span aria-hidden="true">·</span>
            <span>{timeAgo(question.createdAt)}</span>
            <span className="flex items-center gap-1">
              <MessagesSquare className="h-3.5 w-3.5" /> {plural(question.answers.length, "answer")}
            </span>
            {question.tags.map(({ tag }) => (
              <span
                key={tag.name}
                className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground"
              >
                #{tag.name}
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
          {solved ? (
            <Badge variant="success" data-testid="solved-badge">
              <CheckCircle2 className="h-3 w-3" /> Solved
            </Badge>
          ) : (
            <span
              data-testid="open-badge"
              className="inline-flex items-center gap-1.5 rounded-full bg-gold-bg px-2 py-0.5 text-[11px] font-semibold text-gold"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
              Open
            </span>
          )}
          {question.isPinned && (
            <Badge variant="warning" data-testid="pinned-badge">
              <Pin className="h-3 w-3" /> Pinned
            </Badge>
          )}
        </div>
      </div>
    </Link>
  );
}
