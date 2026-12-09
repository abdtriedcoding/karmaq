import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { regenerateInviteAction, updateGroupAction } from "@/lib/actions/groups";
import { requireAdmin } from "@/lib/guards";

const ICONS = ["💬", "📚", "💻", "🎓", "🧪", "🚀"];

export default async function GroupSettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { groupId } = await params;
  const { saved, error } = await searchParams;
  const { membership } = await requireAdmin(groupId);
  const group = membership.group;

  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Group settings</h2>
        <p className="text-sm text-muted-foreground">Admin only. Changes apply to the whole cohort.</p>
      </div>

      {saved === "1" && (
        <p role="status" data-testid="settings-saved" className="rounded-lg bg-pine-tint px-3 py-2 text-sm text-pine-deep">
          Group settings saved.
        </p>
      )}
      {error === "invalid" && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Group name needs at least 3 characters.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Group details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateGroupAction.bind(null, groupId)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Group name</Label>
              <Input id="name" name="name" required defaultValue={group.name} data-testid="settings-group-name" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="icon">Icon</Label>
              <select
                id="icon"
                name="icon"
                defaultValue={group.icon}
                data-testid="settings-group-icon"
                className="h-10 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {ICONS.map((icon) => (
                  <option key={icon} value={icon}>{icon}</option>
                ))}
                {!ICONS.includes(group.icon) && <option value={group.icon}>{group.icon}</option>}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" rows={3} defaultValue={group.description ?? ""} data-testid="settings-group-description" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="visibility">Visibility</Label>
              <select
                id="visibility"
                name="visibility"
                defaultValue={group.visibility}
                data-testid="settings-group-visibility"
                className="h-10 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="private">Private — invite only</option>
                <option value="public">Public — discoverable &amp; joinable by signed-in users</option>
              </select>
              <p className="text-xs text-muted-foreground">Public groups show up on Discover. Their content always stays members-only.</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rules">Group rules</Label>
              <Textarea id="rules" name="rules" rows={4} defaultValue={group.rules ?? ""} data-testid="settings-group-rules" />
            </div>
            <Button type="submit" className="w-fit" data-testid="settings-save-btn">Save settings</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Invite link</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Share this code or link with cohort members. Regenerating invalidates the old code.
          </p>
          <div className="rounded-md border bg-pine-tint/60 p-3 font-mono text-sm break-all" data-testid="invite-link">
            /groups/join/{group.inviteCode}
          </div>
          <p className="text-sm">
            Invite code: <strong data-testid="invite-code">{group.inviteCode}</strong>
          </p>
          <form action={regenerateInviteAction.bind(null, groupId)}>
            <Button type="submit" variant="outline" size="sm" data-testid="regenerate-invite-btn">
              Regenerate invite code
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
