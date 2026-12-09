"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { createNotification } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { messageSchema } from "@/lib/validators";

/** True when both users share at least one group membership. */
export async function sharesGroupWith(userId: string, otherId: string): Promise<boolean> {
  const shared = await prisma.membership.findFirst({
    where: {
      userId,
      group: { memberships: { some: { userId: otherId } } },
    },
    select: { id: true },
  });
  return Boolean(shared);
}

export async function sendMessageAction(receiverId: string, formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = messageSchema.safeParse({ body: formData.get("body") });
  if (!parsed.success || !receiverId || receiverId === user.id) return;

  const receiver = await prisma.user.findUnique({ where: { id: receiverId } });
  if (!receiver) notFound();
  if (!(await sharesGroupWith(user.id, receiverId))) redirect("/messages");

  await prisma.$transaction(async (tx) => {
    await tx.message.create({
      data: { senderId: user.id, receiverId, body: parsed.data!.body },
    });
    await createNotification(tx, {
      userId: receiverId,
      actorId: user.id,
      type: "message",
    });
  });

  revalidatePath(`/messages/${receiverId}`);
  revalidatePath("/messages");
}

export async function markThreadReadAction(otherUserId: string): Promise<void> {
  const user = await requireUser();
  await prisma.message.updateMany({
    where: { senderId: otherUserId, receiverId: user.id, isRead: false },
    data: { isRead: true },
  });
  revalidatePath("/messages");
  revalidatePath(`/messages/${otherUserId}`);
}
