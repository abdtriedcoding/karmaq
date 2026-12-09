import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Flag, Pin, Sparkles } from "lucide-react";
import { CommentSection, type CommentNode } from "@/components/comment-section";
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
import { applySuggestedTagsAction, generateAiSummaryAction } from "@/lib/actions/ai";
import { suggestTags } from "@/lib/ai";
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
      aiSummary: true,
      answers: {
        include: { author: true, votes: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!question) notFound();

  const flatComments = await prisma.comment.findMany({
    where: { OR: [{ questionId }, { answer: { questionId } }] },
    include: { author: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });
  const nodeById = new Map<string, CommentNode>();
  for (const c of flatComments) {
    nodeById.set(c.id, {
      id: c.id,
      body: c.body,
      authorId: c.authorId,
      authorName: c.author.name,
      createdAt: c.createdAt,
      replies: [],
    });
  }
  const questionComments: CommentNode[] = [];
  const answerComments = new Map<string, CommentNode[]>();
  for (const c of flatComments) {
    const node = nodeById.get(c.id)!;
    if (c.parentId && nodeById.has(c.parentId)) {
      nodeById.get(c.parentId)!.replies.push(node);
    } else if (c.answerId) {
      const list = answerComments.get(c.answerId) ?? [];
      list.push(node);
      answerComments.set(c.answerId, list);
    } else {
      questionComments.push(node);
    }
  }

  const isAsker = question.authorId === user.id;
  const existingTags = question.tags.map((t) => t.tag.name);
  const missingSuggestedTags = suggestTags(`${question.title} ${question.body}`, 6).filter(
    (t) => !existingTags.includes(t),
  );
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
        <p role="status" data-testid="reported-banner" className="rounded-lg bg-pine-tint px-3 py-2 text-sm text-pine-deep">
          Thanks — your report was sent to the group admins.
        </p>
      )}

      <Card>
        <CardContent className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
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
                Open doubt
              </span>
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
          <h1 className="font-display text-[28px] leading-tight font-bold tracking-tight" data-testid="question-title">{question.title}</h1>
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

          <div className="border-t pt-3">
            <CommentSection
              title="Comments"
              comments={questionComments}
              groupId={groupId}
              questionId={question.id}
              currentUserId={user.id}
              isAdmin={isAdmin}
              testIdPrefix="question"
            />
          </div>
        </CardContent>
      </Card>

      <Card data-testid="ai-panel" className="border-primary/25 bg-pine-tint/40">
        <CardContent className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-1.5 font-semibold">
              <Sparkles className="h-4 w-4 text-primary" /> AI summary
            </h2>
            {question.aiSummary && (
              <Badge variant="outline" data-testid="ai-summary-mode">
                {question.aiSummary.mode.startsWith("llm:")
                  ? `LLM · ${question.aiSummary.mode.slice(4)}`
                  : "Extractive · offline"}
                {" · "}
                {question.aiSummary.answerCount} {question.aiSummary.answerCount === 1 ? "answer" : "answers"}
              </Badge>
            )}
            <form action={generateAiSummaryAction.bind(null, question.id)} className="ml-auto">
              <Button type="submit" size="sm" variant={question.aiSummary ? "outline" : "default"} data-testid={question.aiSummary ? "ai-regenerate-btn" : "ai-generate-btn"}>
                <Sparkles className="h-4 w-4" /> {question.aiSummary ? "Regenerate" : "Generate AI summary"}
              </Button>
            </form>
          </div>

          {question.aiSummary ? (
            <>
              <p className="text-[15px] whitespace-pre-wrap" data-testid="ai-summary-content">
                {question.aiSummary.content}
              </p>
              <p className="text-xs text-muted-foreground">
                Draft generated {timeAgo(question.aiSummary.updatedAt)} — verify against the answers below.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Get a TL;DR of this thread from {question.answers.length}{" "}
              {question.answers.length === 1 ? "answer" : "answers"} in one click.
            </p>
          )}

          {missingSuggestedTags.length > 0 && existingTags.length < 3 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-primary/20 pt-3" data-testid="ai-suggested-tags">
              <span className="text-xs font-medium text-muted-foreground">Suggested tags:</span>
              {missingSuggestedTags.slice(0, 3 - existingTags.length).map((t) => (
                <Badge key={t} variant="secondary">#{t}</Badge>
              ))}
              {(isAsker || isAdmin) && (
                <form action={applySuggestedTagsAction.bind(null, question.id)}>
                  <Button type="submit" size="sm" variant="outline" data-testid="ai-apply-tags-btn">
                    Apply suggested tags
                  </Button>
                </form>
              )}
            </div>
          )}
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
              className={answer.isAccepted ? "border-primary/50 bg-pine-tint/40 ring-1 ring-primary/25" : undefined}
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
                <div className="border-t pt-3">
                  <CommentSection
                    title="Comments"
                    comments={answerComments.get(answer.id) ?? []}
                    groupId={groupId}
                    questionId={question.id}
                    answerId={answer.id}
                    currentUserId={user.id}
                    isAdmin={isAdmin}
                    testIdPrefix={`answer-${answer.id}`}
                  />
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
