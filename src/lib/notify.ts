import type { Prisma } from "@prisma/client";

type NotificationInput = {
  userId: string;
  actorId: string;
  type: string;
  groupId?: string;
  questionId?: string;
  answerId?: string;
};

/** Create a notification inside a transaction. No-ops on self-notifications. */
export async function createNotification(
  tx: Prisma.TransactionClient,
  { userId, actorId, type, groupId, questionId, answerId }: NotificationInput,
): Promise<void> {
  if (userId === actorId) return;
  await tx.notification.create({
    data: { userId, actorId, type, groupId, questionId, answerId },
  });
}

/**
 * Delete matching notifications (used to coalesce vote/accept toggles so
 * cycling a vote cannot flood a member, and to retract on reversal).
 */
export async function deleteNotifications(
  tx: Prisma.TransactionClient,
  where: {
    userId: string;
    actorId?: string;
    type: string;
    answerId?: string;
    questionId?: string;
  },
): Promise<void> {
  await tx.notification.deleteMany({
    where: {
      userId: where.userId,
      type: where.type,
      ...(where.actorId ? { actorId: where.actorId } : {}),
      ...(where.answerId ? { answerId: where.answerId } : {}),
      ...(where.questionId ? { questionId: where.questionId } : {}),
    },
  });
}
