import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Flag, Pin } from "lucide-react";
import { VoteWidget } from "@/components/vote-widget";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import {
  deleteAnswerAction,
  reportAction,
  setAcceptedAction,
  updateAnswerAction,
} from "@/lib/actions/answers";
import { deleteQuestionAction, pinQuestionAction } from "@/lib/actions/questions";
import { requireMembership } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { timeAgo } from "@/lib/utils";

const selectClass =
  "h-9 rounded-lg border bg-card px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function tally(votes: { value: number }[]) {
  return {
    up: votes.filter((v) => v.value > 0).length,
    down: votes.filter((v) => v.value < 0).length,
  };
}

function ReportForm({
  targetType,
  targetId,
  questionId,
}: {
  targetType: "question" | "answer";
  targetId: string;
  questionId: string;
}) {
  return (
    <details>
      <summary className="flex cursor-pointer items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <Flag className="h-3.5 w-3.5" /> Report
      </summary>
      <form action={reportAction} className="mt-2 flex flex-wrap items-center gap-2">
        <input type="hidden" name="targetType" value={targetType} />
        <input type="hidden" name="targetId" value={targetId} />
        <input type="hidden" name="returnQuestionId" value={questionId} />
        <select name="reason" className={selectClass} data-testid="report-reason">
          <option value="spam">Spam</option>
          <option value="harassment">Harassment</option>
          <option value="wrong-info">Wrong information</option>
          <option value="other">Other</option>
        </select>
        <Button type="submit" variant="outline" size="sm" data-testid="report-submit">
          Submit report
        </Button>
      </form>
    </details>
  );
}

export default async function QuestionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string; questionId: string }>;
  searchParams: Promise<{ reported?: string }>;
}) {
  const { groupId, questionId } = await params;
  const { reported } = await searchParams;
  const { user, membership } = await requireMembership(groupId);
  const isAdmin = membership.role === "admin";

  const question = await prisma.question.findFirst({
    where: { id: questionId, groupId },
    include: {
      author: true,
      tags: { include: { tag: true } },
      votes: true,
      answers: {
        include: { author: true, votes: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!question) notFound();

  const isAsker = question.authorId === user.id;
  const solved = question.answers.some((a) => a.isAccepted);
  const qTally = tally(question.votes);
  const qCurrentVote = question.votes.find((v) => v.userId === user.id)?.value ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <Link
        href={`/groups/${groupId}`}
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to questions
      </Link>

      {reported === "1" && (
        <p role="status" data-testid="reported-banner" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Thanks — your report was sent to the group admins.
        </p>
      )}

      <Card>
        <CardContent className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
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
            {question.tags.map(({ tag }) => (
              <Link key={tag.id} href={`/groups/${groupId}?q=${encodeURIComponent(tag.name)}`}>
                <Badge variant="secondary">#{tag.name}</Badge>
              </Link>
            ))}
          </div>
          <h1 className="text-2xl font-bold" data-testid="question-title">{question.title}</h1>
          <p className="whitespace-pre-wrap text-[15px]">{question.body}</p>
          <p className="text-sm text-muted-foreground">
            Asked by{" "}
            <Link href={`/groups/${groupId}/members/${question.authorId}`} className="font-medium text-foreground hover:underline">
              {question.author.name}
            </Link>{" "}
            · {timeAgo(question.createdAt)}
          </p>

          <div className="flex flex-wrap items-center gap-3 border-t pt-3">
            <VoteWidget
              targetType="question"
              targetId={question.id}
              upCount={qTally.up}
              downCount={qTally.down}
              currentVote={qCurrentVote}
              canVote={question.authorId !== user.id}
              testIdPrefix="question-vote"
            />
            {isAsker && (
              <Link href={`/groups/${groupId}/questions/${question.id}/edit`} data-testid="edit-question-btn" className="text-sm font-medium text-primary hover:underline">
                Edit question
              </Link>
            )}
            {(isAsker || isAdmin) && (
              <form action={deleteQuestionAction.bind(null, question.id)}>
                <Button type="submit" variant="ghost" size="sm" className="text-red-600 hover:text-red-700" data-testid="delete-question-btn">
                  Delete question
                </Button>
              </form>
            )}
            {isAdmin && (
              <form action={pinQuestionAction.bind(null, question.id)}>
                <input type="hidden" name="intent" value={question.isPinned ? "unpin" : "pin"} />
                <Button type="submit" variant="outline" size="sm" data-testid="pin-question-btn">
                  <Pin className="h-3.5 w-3.5" /> {question.isPinned ? "Unpin" : "Pin"}
                </Button>
              </form>
            )}
            <span className="ml-auto">
              <ReportForm targetType="question" targetId={question.id} questionId={question.id} />
            </span>
          </div>
        </CardContent>
      </Card>

      <section id="answers" className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">
          {question.answers.length} {question.answers.length === 1 ? "Answer" : "Answers"}
        </h2>

        {question.answers.map((answer) => {
          const aTally = tally(answer.votes);
          const aCurrentVote = answer.votes.find((v) => v.userId === user.id)?.value ?? 0;
          const canAcceptControls = (isAsker || isAdmin) && answer.authorId !== user.id;
          return (
            <Card
              key={answer.id}
              data-testid="answer-item"
              data-answer-id={answer.id}
              className={answer.isAccepted ? "border-emerald-300 ring-1 ring-emerald-200" : undefined}
            >
              <CardContent className="flex flex-col gap-3 p-5">
                {answer.isAccepted && (
                  <Badge variant="success" data-testid="accepted-badge" className="w-fit">
                    <CheckCircle2 className="h-3 w-3" /> Accepted answer
                  </Badge>
                )}
                <p className="whitespace-pre-wrap text-[15px]">{answer.body}</p>
                <p className="text-sm text-muted-foreground">
                  <Link href={`/groups/${groupId}/members/${answer.authorId}`} className="font-medium text-foreground hover:underline">
                    {answer.author.name}
                  </Link>{" "}
                  · {timeAgo(answer.createdAt)}
                </p>
                <div className="flex flex-wrap items-center gap-3 border-t pt-3">
                  <VoteWidget
                    targetType="answer"
                    targetId={answer.id}
                    upCount={aTally.up}
                    downCount={aTally.down}
                    currentVote={aCurrentVote}
                    canVote={answer.authorId !== user.id}
                    testIdPrefix={`answer-vote-${answer.id}`}
                  />
                  {canAcceptControls && (
                    <form action={setAcceptedAction.bind(null, question.id)}>
                      <input type="hidden" name="answerId" value={answer.id} />
                      <input type="hidden" name="intent" value={answer.isAccepted ? "unaccept" : "accept"} />
                      <Button
                        type="submit"
                        size="sm"
                        variant={answer.isAccepted ? "outline" : "default"}
                        data-testid={answer.isAccepted ? "unaccept-answer-btn" : "accept-answer-btn"}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {answer.isAccepted ? "Unmark accepted" : "Mark as Accepted"}
                      </Button>
                    </form>
                  )}
                  {answer.authorId === user.id && (
                    <details>
                      <summary className="cursor-pointer text-sm font-medium text-primary hover:underline">
                        Edit answer
                      </summary>
                      <form action={updateAnswerAction.bind(null, answer.id)} className="mt-2 flex flex-col gap-2">
                        <Textarea name="body" required defaultValue={answer.body} rows={4} data-testid="edit-answer-body" />
                        <Button type="submit" size="sm" className="w-fit" data-testid="update-answer-btn">
                          Save answer
                        </Button>
                      </form>
                    </details>
                  )}
                  {(answer.authorId === user.id || isAdmin) && (
                    <form action={deleteAnswerAction.bind(null, answer.id)}>
                      <Button type="submit" variant="ghost" size="sm" className="text-red-600 hover:text-red-700" data-testid="delete-answer-btn">
                        Delete answer
                      </Button>
                    </form>
                  )}
                  <span className="ml-auto">
                    <ReportForm targetType="answer" targetId={answer.id} questionId={question.id} />
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <Card>
        <CardContent className="flex flex-col gap-3 p-5">
          <h2 className="font-semibold">Your answer</h2>
          <form action={async (formData: FormData) => {
            "use server";
            const { createAnswerAction } = await import("@/lib/actions/answers");
            await createAnswerAction(question.id, formData);
          }} className="flex flex-col gap-3">
            <Textarea name="body" required rows={4} placeholder="Share a helpful answer…" data-testid="answer-body" />
            <Button type="submit" className="w-fit" data-testid="answer-submit">Post answer</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
