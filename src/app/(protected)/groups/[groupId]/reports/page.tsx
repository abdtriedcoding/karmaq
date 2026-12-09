import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { updateReportStatusAction } from "@/lib/actions/admin";
import { requireAdmin } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { timeAgo } from "@/lib/utils";

const STATUS_VARIANT: Record<string, "warning" | "success" | "secondary"> = {
  open: "warning",
  resolved: "success",
  dismissed: "secondary",
};

export default async function ReportsPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  await requireAdmin(groupId);

  const reports = await prisma.report.findMany({
    orderBy: { createdAt: "desc" },
    include: { reporter: { select: { name: true } } },
  });

  // Keep only reports whose target belongs to this group.
  const questionIds = reports.filter((r) => r.targetType === "question").map((r) => r.targetId);
  const answerIds = reports.filter((r) => r.targetType === "answer").map((r) => r.targetId);
  const [questions, answers] = await Promise.all([
    questionIds.length
      ? prisma.question.findMany({ where: { id: { in: questionIds }, groupId }, select: { id: true, title: true } })
      : [],
    answerIds.length
      ? prisma.answer.findMany({
          where: { id: { in: answerIds }, question: { groupId } },
          select: { id: true, body: true, questionId: true },
        })
      : [],
  ]);
  const questionMap = new Map(questions.map((q) => [q.id, q]));
  const answerMap = new Map(answers.map((a) => [a.id, a]));

  const visible = reports.filter((r) =>
    r.targetType === "question" ? questionMap.has(r.targetId) : answerMap.has(r.targetId),
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-bold">Reports</h2>
        <p className="text-sm text-muted-foreground">Content reported by group members.</p>
      </div>

      {visible.length === 0 ? (
        <Card data-testid="reports-empty">
          <CardContent className="p-8 text-center">
            <p className="font-medium">No reports</p>
            <p className="mt-1 text-sm text-muted-foreground">Reported questions and answers will appear here.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {visible.map((r) => {
            const question = r.targetType === "question" ? questionMap.get(r.targetId) : undefined;
            const answer = r.targetType === "answer" ? answerMap.get(r.targetId) : undefined;
            const href = question
              ? `/groups/${groupId}/questions/${question.id}`
              : answer
                ? `/groups/${groupId}/questions/${answer.questionId}`
                : null;
            const snippet = question?.title ?? (answer ? answer.body.slice(0, 120) : "Deleted content");
            return (
              <Card key={r.id} data-testid="report-row">
                <CardContent className="flex flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{r.targetType}</Badge>
                    <Badge variant={STATUS_VARIANT[r.status] ?? "secondary"} data-testid="report-status">
                      {r.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {r.reason ?? "no reason"} · by {r.reporter.name} · {timeAgo(r.createdAt)}
                    </span>
                  </div>
                  {href ? (
                    <Link href={href} className="font-medium text-primary hover:underline">
                      {snippet}
                    </Link>
                  ) : (
                    <p className="font-medium">{snippet}</p>
                  )}
                  {r.status === "open" && (
                    <div className="flex gap-2">
                      <form action={updateReportStatusAction.bind(null, r.id)}>
                        <input type="hidden" name="status" value="resolved" />
                        <Button type="submit" size="sm" data-testid={`report-resolved-${r.id}`}>Mark resolved</Button>
                      </form>
                      <form action={updateReportStatusAction.bind(null, r.id)}>
                        <input type="hidden" name="status" value="dismissed" />
                        <Button type="submit" variant="outline" size="sm" data-testid={`report-dismissed-${r.id}`}>
                          Dismiss
                        </Button>
                      </form>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
