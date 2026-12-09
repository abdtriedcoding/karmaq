"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { getMembership } from "@/lib/guards";
import { createNotification } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { commentSchema } from "@/lib/validators";

function detailPath(groupId: string, questionId: string) {
  return `/groups/${groupId}/questions/${questionId}`;
}

export async function createCommentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = commentSchema.safeParse({ body: formData.get("body") });
  if (!parsed.success) return;

  const questionId = String(formData.get("questionId") ?? "");
  const answerId = String(formData.get("answerId") ?? "");
  const parentId = String(formData.get("parentId") ?? "");
  if (!questionId) return;

  const question = await prisma.question.findUnique({ where: { id: questionId } });
  if (!question) notFound();
  const membership = await getMembership(question!.groupId, user.id);
  if (!membership) redirect("/groups");

  let answerAuthorId: string | null = null;
  if (answerId) {
    const answer = await prisma.answer.findUnique({ where: { id: answerId } });
    if (!answer || answer.questionId !== questionId) return;
    answerAuthorId = answer.authorId;
  }

  let parentAuthorId: string | null = null;
  if (parentId) {
    const parent = await prisma.comment.findUnique({ where: { id: parentId } });
    if (!parent) return;
    // A reply must stay on the same target as its parent.
    if (parent.questionId !== (answerId ? null : questionId)) return;
    if (answerId && parent.answerId !== answerId) return;
    parentAuthorId = parent.authorId;
  }

  const notifyIds = [...new Set([question.authorId, answerAuthorId, parentAuthorId].filter(Boolean))] as string[];

  await prisma.$transaction(async (tx) => {
    await tx.comment.create({
      data: {
        body: parsed.data!.body,
        authorId: user.id,
        questionId: answerId ? null : questionId,
        answerId: answerId || null,
        parentId: parentId || null,
      },
    });
    for (const recipientId of notifyIds) {
      await createNotification(tx, {
        userId: recipientId,
        actorId: user.id,
        type: "comment",
        groupId: question!.groupId,
        questionId,
        answerId: answerId || undefined,
      });
    }
  });

  revalidatePath(detailPath(question!.groupId, questionId));
  revalidatePath(`/groups/${question!.groupId}`);
}

async function loadOwnComment(commentId: string) {
  const user = await requireUser();
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    include: {
      question: true,
      answer: { include: { question: true } },
    },
  });
  if (!comment) notFound();
  const groupId = comment.answer?.question.groupId ?? comment.question?.groupId;
  const questionId = comment.answer?.questionId ?? comment.questionId;
  if (!groupId || !questionId) notFound();
  return { user, comment: comment!, groupId: groupId!, questionId: questionId! };
}

export async function updateCommentAction(commentId: string, formData: FormData): Promise<void> {
  const parsed = commentSchema.safeParse({ body: formData.get("body") });
  const { user, comment, groupId, questionId } = await loadOwnComment(commentId);
  if (comment.authorId !== user.id) notFound();
  if (!parsed.success) redirect(detailPath(groupId, questionId));
  await prisma.comment.update({ where: { id: commentId }, data: { body: parsed.data!.body } });
  revalidatePath(detailPath(groupId, questionId));
}

export async function deleteCommentAction(commentId: string): Promise<void> {
  const { user, comment, groupId, questionId } = await loadOwnComment(commentId);
  const membership = await getMembership(groupId, user.id);
  if (!membership) redirect("/groups");
  if (comment.authorId !== user.id && membership!.role !== "admin") {
    redirect(detailPath(groupId, questionId));
  }
  // Replies cascade via the Comment.parent relation (onDelete: Cascade).
  await prisma.comment.delete({ where: { id: commentId } });
  revalidatePath(detailPath(groupId, questionId));
  revalidatePath(`/groups/${groupId}`);
}
