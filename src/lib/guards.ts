import { redirect } from "next/navigation";
import { prisma } from "./prisma";
import { requireUser, type CurrentUser } from "./session";

export type MembershipWithUser = Awaited<ReturnType<typeof getMembership>>;

export async function getMembership(groupId: string, userId: string) {
  return prisma.membership.findUnique({
    where: { userId_groupId: { userId, groupId } },
    include: { user: true, group: true },
  });
}

export async function requireMembership(
  groupId: string,
): Promise<{ user: CurrentUser; membership: NonNullable<Awaited<ReturnType<typeof getMembership>>> }> {
  const user = await requireUser();
  const membership = await getMembership(groupId, user.id);
  if (!membership) redirect("/groups");
  return { user, membership: membership! };
}

export async function requireAdmin(groupId: string) {
  const result = await requireMembership(groupId);
  if (result.membership.role !== "admin") redirect(`/groups/${groupId}`);
  return result;
}
