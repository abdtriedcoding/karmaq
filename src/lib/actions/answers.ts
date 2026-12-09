"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getMembership, requireMembership } from "@/lib/guards";
import { adjustKarma, KARMA, voteKarmaEffect } from "@/lib/karma";
import { createNotification, deleteNotifications } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { answerSchema } from "@/lib/validators";

function detailPath(groupId: string, questionId: string) {
  return `/groups/${groupId}/questions/${questionId}`;
}

export async function createAnswerAction(
  questionId: string,
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const parsed = answerSchema.safeParse({ body: formData.get("body") });
  if (!parsed.success) return;

  const question = await prisma.question.findUnique({ where: { id: questionId } });
  if (!question) notFound();
  const membership = await getMembership(question!.groupId, user.id);
  if (!membership) redirect("/groups");

  await prisma.$transaction(async (tx) => {
    const answer = await tx.answer.create({
      data: { questionId, authorId: user.id, body: parsed.data!.body },
    });
    await createNotification(tx, {
      userId: question!.authorId,
      actorId: user.id,
      type: "answer",
      groupId: question!.groupId,
      questionId,
      answerId: answer.id,
    });
  });

  revalidatePath(detailPath(question!.groupId, questionId));
  revalidatePath(`/groups/${question!.groupId}`);
}

export async function updateAnswerAction(
  answerId: string,
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const parsed = answerSchema.safeParse({ body: formData.get("body") });
  const answer = await prisma.answer.findUnique({
    where: { id: answerId },
    include: { question: true },
  });
  if (!answer) notFound();
  await requireMembership(answer.question.groupId);
  if (answer.authorId !== user.id) notFound();
  if (!parsed.success) redirect(`${detailPath(answer!.question.groupId, answer!.questionId)}#answers`);
  await prisma.answer.update({ where: { id: answerId }, data: { body: parsed.data!.body } });
  revalidatePath(detailPath(answer!.question.groupId, answer!.questionId));
}

export async function deleteAnswerAction(answerId: string): Promise<void> {
  const user = await requireUser();
  const answer = await prisma.answer.findUnique({
    where: { id: answerId },
    include: { question: true, votes: true },
  });
  if (!answer) notFound();

  const membership = await getMembership(answer!.question.groupId, user.id);
  if (!membership) redirect("/groups");
  if (answer!.authorId !== user.id && membership!.role !== "admin") {
    redirect(detailPath(answer!.question.groupId, answer!.questionId));
  }

  const groupId = answer!.question.groupId;
  const questionId = answer!.questionId;
  await prisma.$transaction(async (tx) => {
    // Re-read inside the tx so votes cast after the auth snapshot above are reversed too.
    const fresh = await tx.answer.findUnique({
      where: { id: answerId },
      include: { votes: true },
    });
    if (!fresh) return;
    let delta = 0;
    for (const vote of fresh.votes) delta -= voteKarmaEffect("answer", vote.value);
    if (fresh.isAccepted) delta -= KARMA.acceptedAnswer;
    await adjustKarma(tx, groupId, fresh.authorId, delta);
    await tx.vote.deleteMany({ where: { answerId } });
    await tx.notification.deleteMany({ where: { answerId } });
    await tx.report.deleteMany({ where: { targetId: answerId } });
    await tx.answer.delete({ where: { id: answerId } });
  });

  revalidatePath(detailPath(groupId, questionId));
  revalidatePath(`/groups/${groupId}`);
}

const voteSchema = z.object({
  targetType: z.enum(["question", "answer"]),
  targetId: z.string().min(1),
  intent: z.enum(["up", "down"]),
});

export async function voteAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = voteSchema.safeParse({
    targetType: formData.get("targetType"),
    targetId: formData.get("targetId"),
    intent: formData.get("intent"),
  });
  if (!parsed.success) return;
  const { targetType, targetId, intent } = parsed.data;
  const newValue = intent === "up" ? 1 : -1;

  let groupId = "";
  let questionId = "";

  try {
  await prisma.$transaction(async (tx) => {
    let authorId: string;

    if (targetType === "question") {
      const question = await tx.question.findUnique({ where: { id: targetId } });
      if (!question) return;
      authorId = question.authorId;
      groupId = question.groupId;
      questionId = question.id;
    } else {
      const answer = await tx.answer.findUnique({
        where: { id: targetId },
        include: { question: true },
      });
      if (!answer) return;
      authorId = answer.authorId;
      groupId = answer.question.groupId;
      questionId = answer.questionId;
    }

    if (authorId === user.id) return; // no self-voting

    const membership = await tx.membership.findUnique({
      where: { userId_groupId: { userId: user.id, groupId } },
    });
    if (!membership) return;

    const authorMembership = await tx.membership.findUnique({
      where: { userId_groupId: { userId: authorId, groupId } },
    });
    if (!authorMembership) return;

    const existing = await tx.vote.findUnique({
      where: {
        userId_targetType_targetId: {
          userId: user.id,
          targetType,
          targetId,
        },
      },
    });

    if (!existing) {
      await tx.vote.create({
        data: {
          userId: user.id,
          targetType,
          targetId,
          value: newValue,
          questionId: targetType === "question" ? targetId : null,
          answerId: targetType === "answer" ? targetId : null,
        },
      });
      await adjustKarma(tx, groupId, authorId, voteKarmaEffect(targetType, newValue));
      if (newValue > 0) {
        await deleteNotifications(tx, {
          userId: authorId,
          actorId: user.id,
          type: "upvote",
          questionId,
          answerId: targetType === "answer" ? targetId : undefined,
        });
        await createNotification(tx, {
          userId: authorId,
          actorId: user.id,
          type: "upvote",
          groupId,
          questionId,
          answerId: targetType === "answer" ? targetId : undefined,
        });
      }
    } else if (existing.value === newValue) {
      await tx.vote.delete({ where: { id: existing.id } });
      await adjustKarma(tx, groupId, authorId, -voteKarmaEffect(targetType, existing.value));
      if (existing.value > 0) {
        await deleteNotifications(tx, {
          userId: authorId,
          actorId: user.id,
          type: "upvote",
          questionId,
          answerId: targetType === "answer" ? targetId : undefined,
        });
      }
    } else {
      await tx.vote.update({ where: { id: existing.id }, data: { value: newValue } });
      await adjustKarma(
        tx,
        groupId,
        authorId,
        voteKarmaEffect(targetType, newValue) - voteKarmaEffect(targetType, existing.value),
      );
      if (newValue < 0 && existing.value > 0) {
        await deleteNotifications(tx, {
          userId: authorId,
          actorId: user.id,
          type: "upvote",
          questionId,
          answerId: targetType === "answer" ? targetId : undefined,
        });
      }
      if (newValue > 0) {
        await deleteNotifications(tx, {
          userId: authorId,
          actorId: user.id,
          type: "upvote",
          questionId,
          answerId: targetType === "answer" ? targetId : undefined,
        });
        await createNotification(tx, {
          userId: authorId,
          actorId: user.id,
          type: "upvote",
          groupId,
          questionId,
          answerId: targetType === "answer" ? targetId : undefined,
        });
      }
    }
  });
  } catch (e) {
    // Concurrent double-submit can hit the vote unique constraint (P2002);
    // the stored vote already reflects one submission, so treat as success.
    if (!(e instanceof Error) || !("code" in e) || (e as { code: string }).code !== "P2002") throw e;
  }

  if (groupId && questionId) {
    revalidatePath(detailPath(groupId, questionId));
    revalidatePath(`/groups/${groupId}`);
  }
}

export async function setAcceptedAction(
  questionId: string,
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const answerId = String(formData.get("answerId") ?? "");
  const intent = String(formData.get("intent") ?? "accept");
  if (!answerId) return;

  const question = await prisma.question.findUnique({ where: { id: questionId } });
  if (!question) notFound();
  const membership = await getMembership(question!.groupId, user.id);
  if (!membership) redirect("/groups");
  const isAsker = question!.authorId === user.id;
  const isAdmin = membership!.role === "admin";
  if (!isAsker && !isAdmin) redirect(detailPath(question!.groupId, questionId));

  const groupId = question!.groupId;
  await prisma.$transaction(async (tx) => {
    const answer = await tx.answer.findUnique({ where: { id: answerId } });
    if (!answer || answer.questionId !== questionId) return;
    if (answer.authorId === user.id) return; // cannot accept own answer

    const authorMembership = await tx.membership.findUnique({
      where: { userId_groupId: { userId: answer.authorId, groupId } },
    });
    if (!authorMembership) return;

    if (intent === "unaccept") {
      if (!answer.isAccepted) return;
      await tx.answer.update({ where: { id: answerId }, data: { isAccepted: false } });
      await adjustKarma(tx, groupId, answer.authorId, -KARMA.acceptedAnswer);
      await deleteNotifications(tx, { userId: answer.authorId, type: "accepted", answerId });
      return;
    }

    if (answer.isAccepted) return; // idempotent
    const previous = await tx.answer.findMany({
      where: { questionId, isAccepted: true },
    });
    for (const prev of previous) {
      await tx.answer.update({ where: { id: prev.id }, data: { isAccepted: false } });
      await adjustKarma(tx, groupId, prev.authorId, -KARMA.acceptedAnswer);
      await deleteNotifications(tx, { userId: prev.authorId, type: "accepted", answerId: prev.id });
    }
    await tx.answer.update({ where: { id: answerId }, data: { isAccepted: true } });
    await adjustKarma(tx, groupId, answer.authorId, KARMA.acceptedAnswer);
    await deleteNotifications(tx, {
      userId: answer.authorId,
      actorId: user.id,
      type: "accepted",
      answerId,
    });
    await createNotification(tx, {
      userId: answer.authorId,
      actorId: user.id,
      type: "accepted",
      groupId,
      questionId,
      answerId,
    });
  });

  revalidatePath(detailPath(groupId, questionId));
  revalidatePath(`/groups/${groupId}`);
}

export async function reportAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const targetType = String(formData.get("targetType") ?? "");
  const targetId = String(formData.get("targetId") ?? "");
  const returnQuestionId = String(formData.get("returnQuestionId") ?? "");
  const reason = String(formData.get("reason") ?? "other");
  if (!["question", "answer"].includes(targetType) || !targetId) return;

  let groupId: string | null = null;
  let targetAuthorId: string | null = null;
  if (targetType === "question") {
    const q = await prisma.question.findUnique({ where: { id: targetId } });
    groupId = q?.groupId ?? null;
    targetAuthorId = q?.authorId ?? null;
  } else {
    const a = await prisma.answer.findUnique({
      where: { id: targetId },
      include: { question: true },
    });
    groupId = a?.question.groupId ?? null;
    targetAuthorId = a?.authorId ?? null;
  }
  if (!groupId) return;
  const membership = await getMembership(groupId, user.id);
  if (!membership) redirect("/groups");

  const safeReason = ["spam", "harassment", "wrong-info", "other"].includes(reason)
    ? reason
    : "other";
  if (targetAuthorId && targetAuthorId === user.id) {
    if (returnQuestionId) redirect(`${detailPath(groupId, returnQuestionId)}?reported=1`);
    return;
  }
  const existingReport = await prisma.report.findFirst({
    where: { reporterId: user.id, targetType, targetId, status: "open" },
  });
  if (!existingReport) {
    await prisma.report.create({
      data: { reporterId: user.id, targetType, targetId, reason: safeReason },
    });
  }
  if (returnQuestionId) {
    redirect(`${detailPath(groupId, returnQuestionId)}?reported=1`);
  }
}
