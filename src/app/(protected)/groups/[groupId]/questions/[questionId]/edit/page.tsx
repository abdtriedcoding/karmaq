import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { updateQuestionAction } from "@/lib/actions/questions";
import { requireMembership } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export default async function EditQuestionPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string; questionId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { groupId, questionId } = await params;
  const { error } = await searchParams;
  const { user } = await requireMembership(groupId);

  const question = await prisma.question.findFirst({
    where: { id: questionId, groupId },
    include: { tags: { include: { tag: true } } },
  });
  if (!question) notFound();
  if (question.authorId !== user.id) redirect(`/groups/${groupId}/questions/${questionId}`);

  const tags = question.tags.map(({ tag }) => tag.name).join(", ");

  return (
    <Card className="mx-auto w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="font-display text-2xl tracking-tight">Edit question</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={updateQuestionAction.bind(null, questionId)} className="flex flex-col gap-4">
          {error === "invalid" && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              Title needs at least 5 characters, and please add some detail in the body.
            </p>
          )}
          {error === "tags" && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              Use up to 3 simple tags (letters, numbers, +, #, ., -), separated by commas.
            </p>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" required minLength={5} defaultValue={question.title} data-testid="edit-question-title" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="body">Details</Label>
            <Textarea id="body" name="body" required rows={6} defaultValue={question.body} data-testid="edit-question-body" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tags">Tags <span className="text-muted-foreground">(up to 3, comma separated)</span></Label>
            <Input id="tags" name="tags" defaultValue={tags} data-testid="edit-question-tags" />
          </div>
          <Button type="submit" data-testid="edit-question-submit">Save changes</Button>
        </form>
      </CardContent>
    </Card>
  );
}
