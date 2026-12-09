import type { Prisma } from "@prisma/client";

export const KARMA = {
  answerUpvote: 5,
  answerDownvote: -2,
  acceptedAnswer: 25,
  questionUpvote: 2,
} as const;

/** Karma effect of a vote value on the target author, per PRD rules. */
export function voteKarmaEffect(targetType: string, value: number): number {
  if (targetType === "answer") {
    return value > 0 ? KARMA.answerUpvote : KARMA.answerDownvote;
  }
  // question
  return value > 0 ? KARMA.questionUpvote : 0;
}

/**
 * Adjust a member's per-group karma atomically. Call inside a transaction.
 * Stored value is intentionally UNCLAMPED so reversals are exact (a −2 at
 * karma 0 followed by its reversal must net to 0, not mint +2); every
 * display surface clamps with Math.max(0, karma).
 */
export async function adjustKarma(
  tx: Prisma.TransactionClient,
  groupId: string,
  userId: string,
  delta: number,
): Promise<void> {
  if (delta === 0) return;
  await tx.membership.updateMany({
    where: { userId, groupId },
    data: { karma: { increment: delta } },
  });
}
