import Link from "next/link";
import { CheckCircle2, MessagesSquare, Pin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
    <Link href={`/groups/${groupId}/questions/${question.id}`} className="block">
      <Card className="transition-shadow hover:shadow-md" data-testid="question-card">
        <CardContent className="flex gap-4 p-4">
          <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-muted py-2 text-xs font-semibold">
            <span>{netVotes}</span>
            <span className="font-normal text-muted-foreground">votes</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{question.title}</h3>
              {solved && (
                <Badge variant="success" data-testid="solved-badge">
                  <CheckCircle2 className="h-3 w-3" /> Solved
                </Badge>
              )}
              {question.isPinned && (
                <Badge variant="warning" data-testid="pinned-badge">
                  <Pin className="h-3 w-3" /> Pinned
                </Badge>
              )}
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{question.body}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>{question.author.name}</span>
              <span>·</span>
              <span>{timeAgo(question.createdAt)}</span>
              <span className="flex items-center gap-1">
                <MessagesSquare className="h-3.5 w-3.5" /> {plural(question.answers.length, "answer")}
              </span>
              {question.tags.map(({ tag }) => (
                <Badge key={tag.name} variant="secondary">#{tag.name}</Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
