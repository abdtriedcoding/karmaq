"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { requireUser } from "@/lib/session";
import { createGroupSchema } from "@/lib/validators";
import { generateInviteCode } from "@/lib/invite";

export async function createGroupAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = createGroupSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? undefined,
    icon: formData.get("icon") ?? undefined,
    rules: formData.get("rules") ?? undefined,
  });
  if (!parsed.success) redirect("/groups/new?error=invalid");

  const group = await prisma.group.create({
    data: {
      name: parsed.data!.name,
      description: parsed.data!.description ?? null,
      icon: parsed.data!.icon,
      rules: parsed.data!.rules ?? null,
      inviteCode: generateInviteCode(),
      createdById: user.id,
      memberships: { create: { userId: user.id, role: "admin" } },
    },
  });
  redirect(`/groups/${group.id}`);
}

export async function joinGroupAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (!code) redirect("/groups?error=invalid-code");

  const group = await prisma.group.findUnique({ where: { inviteCode: code } });
  if (!group) redirect("/groups?error=invalid-code");

  const existing = await prisma.membership.findUnique({
    where: { userId_groupId: { userId: user.id, groupId: group!.id } },
  });
  if (!existing) {
    try {
      await prisma.membership.create({
        data: { userId: user.id, groupId: group!.id, role: "member" },
      });
    } catch (e) {
      // Concurrent double-join: membership now exists, which is the desired end state.
      if (!(e instanceof Error) || !("code" in e) || (e as { code: string }).code !== "P2002") throw e;
    }
  }
  redirect(`/groups/${group!.id}`);
}

export async function leaveGroupAction(groupId: string): Promise<void> {
  const user = await requireUser();
  const membership = await prisma.membership.findUnique({
    where: { userId_groupId: { userId: user.id, groupId } },
  });
  // The sole admin cannot leave: that would orphan the group with no way to
  // manage settings, invites, or moderation (no promote-admin exists in v1).
  if (membership?.role === "admin") {
    const adminCount = await prisma.membership.count({
      where: { groupId, role: "admin" },
    });
    if (adminCount <= 1) redirect(`/groups/${groupId}`);
  }
  await prisma.membership.deleteMany({
    where: { userId: user.id, groupId },
  });
  revalidatePath("/groups");
  redirect("/groups");
}

export async function removeMemberAction(
  groupId: string,
  formData: FormData,
): Promise<void> {
  const { user } = await requireAdmin(groupId);
  const memberUserId = String(formData.get("memberUserId") ?? "");
  if (!memberUserId || memberUserId === user.id) redirect(`/groups/${groupId}/members`);

  const target = await prisma.membership.findUnique({
    where: { userId_groupId: { userId: memberUserId, groupId } },
  });
  if (!target || target!.role === "admin") redirect(`/groups/${groupId}/members`);

  await prisma.membership.delete({ where: { id: target!.id } });
  revalidatePath(`/groups/${groupId}/members`);
  revalidatePath(`/groups/${groupId}`);
}

export async function updateGroupAction(groupId: string, formData: FormData): Promise<void> {
  await requireAdmin(groupId);
  const parsed = createGroupSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? undefined,
    icon: formData.get("icon") ?? undefined,
    rules: formData.get("rules") ?? undefined,
  });
  if (!parsed.success) redirect(`/groups/${groupId}/settings?error=invalid`);

  await prisma.group.update({
    where: { id: groupId },
    data: {
      name: parsed.data!.name,
      description: parsed.data!.description ?? null,
      icon: parsed.data!.icon,
      rules: parsed.data!.rules ?? null,
    },
  });
  revalidatePath(`/groups/${groupId}/settings`);
  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}/settings?saved=1`);
}

export async function regenerateInviteAction(groupId: string): Promise<void> {
  await requireAdmin(groupId);
  await prisma.group.update({
    where: { id: groupId },
    data: { inviteCode: generateInviteCode() },
  });
  revalidatePath(`/groups/${groupId}/settings`);
}
