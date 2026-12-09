import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { createGroupAction } from "@/lib/actions/groups";

const ICONS = ["💬", "📚", "💻", "🎓", "🧪", "🚀"];

export default async function NewGroupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader>
        <CardTitle className="font-display text-2xl tracking-tight">Create a cohort group</CardTitle>
        <p className="text-sm text-muted-foreground">
          You will become the admin. Share the invite code with your batch.
        </p>
      </CardHeader>
      <CardContent>
        <form action={createGroupAction} className="flex flex-col gap-4">
          {error === "limit" ? (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" data-testid="group-limit-error">
              Free accounts can create up to 3 groups.{" "}
              <a href="/billing" className="font-medium underline">Upgrade to Pro</a> for unlimited groups.
            </p>
          ) : error ? (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              Please check the form — group name needs at least 3 characters.
            </p>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Group name</Label>
            <Input id="name" name="name" required data-testid="group-name" placeholder="Watson Cohort" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="icon">Icon</Label>
            <select
              id="icon"
              name="icon"
              data-testid="group-icon"
              className="h-10 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {ICONS.map((icon) => (
                <option key={icon} value={icon}>{icon}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="description">Description <span className="text-muted-foreground">(optional)</span></Label>
            <Textarea id="description" name="description" data-testid="group-description" placeholder="What is this group for?" rows={3} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="visibility">Visibility</Label>
            <select
              id="visibility"
              name="visibility"
              data-testid="group-visibility"
              className="h-10 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="private">Private — invite only</option>
              <option value="public">Public — anyone signed in can discover &amp; join</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rules">Group rules <span className="text-muted-foreground">(optional)</span></Label>
            <Textarea id="rules" name="rules" data-testid="group-rules" placeholder="Be respectful. Search before asking." rows={3} />
          </div>
          <Button type="submit" data-testid="create-group-submit">Create group</Button>
        </form>
      </CardContent>
    </Card>
  );
}
