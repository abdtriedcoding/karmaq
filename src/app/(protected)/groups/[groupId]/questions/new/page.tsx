import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { createQuestionAction } from "@/lib/actions/questions";

export default async function AskQuestionPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { groupId } = await params;
  const { error } = await searchParams;

  return (
    <Card className="mx-auto w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="font-display text-2xl tracking-tight">Ask a doubt</CardTitle>
        <p className="text-sm text-muted-foreground">
          Give a clear title — it is what people will search for later. Search the cohort feed first:
          your doubt may already be Solved.
        </p>
      </CardHeader>
      <CardContent>
        <form action={createQuestionAction.bind(null, groupId)} className="flex flex-col gap-4">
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
            <Input id="title" name="title" required minLength={5} data-testid="question-title" placeholder="How do I center a div in CSS?" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="body">Details</Label>
            <Textarea id="body" name="body" required rows={6} data-testid="question-body" placeholder="What have you tried? Any error message?" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tags">Tags <span className="text-muted-foreground">(up to 3, comma separated)</span></Label>
            <Input id="tags" name="tags" data-testid="question-tags" placeholder="css, react" />
          </div>
          <Button type="submit" data-testid="ask-submit">Post question</Button>
        </form>
      </CardContent>
    </Card>
  );
}
