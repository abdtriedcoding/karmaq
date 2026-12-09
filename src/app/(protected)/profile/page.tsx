import Link from "next/link";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { updateProfileAction } from "@/lib/actions/auth";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const sessionUser = await requireUser();
  const { saved, error } = await searchParams;
  const user = await prisma.user.findUnique({ where: { id: sessionUser.id } });
  if (!user) return null;

  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    include: { group: true },
    orderBy: { karma: "desc" },
  });

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-[28px] leading-tight font-bold tracking-tight">Your profile</h1>
        <p className="text-sm text-muted-foreground">{user.email}</p>
      </div>

      {saved === "1" && (
        <p role="status" data-testid="profile-saved" className="rounded-lg bg-pine-tint px-3 py-2 text-sm text-pine-deep">
          Profile saved.
        </p>
      )}
      {error === "invalid" && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Please check the form and try again.
        </p>
      )}

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateProfileAction} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" name="name" required defaultValue={user.name} data-testid="profile-name" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="batchTag">Batch / year tag</Label>
              <Input id="batchTag" name="batchTag" defaultValue={user.batchTag ?? ""} data-testid="profile-batch" placeholder="Batch 2026, CSE" />
            </div>
            <Button type="submit" className="w-fit" data-testid="profile-save-btn">Save profile</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="font-display text-lg tracking-tight">Your groups &amp; karma</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {memberships.length === 0 ? (
            <p className="text-sm text-muted-foreground">You have not joined any group yet.</p>
          ) : (
            memberships.map((m) => (
              <Link
                key={m.id}
                href={`/groups/${m.groupId}`}
                className="flex items-center gap-3 rounded-lg border p-3 hover:bg-accent"
                data-testid="profile-group-row"
              >
                <span className="text-xl">{m.group.icon}</span>
                <span className="flex-1 font-medium">{m.group.name}</span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-gold tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  {Math.max(0, m.karma)} karma in this cohort{m.role === "admin" ? " · Admin" : ""}
                </span>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
