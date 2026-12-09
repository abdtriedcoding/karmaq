"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { requireAdmin, requireMembership } from "@/lib/guards";
import { adjustKarma, voteKarmaEffect, KARMA } from "@/lib/karma";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { askQuestionSchema, parseTags, TAG_PATTERN } from "@/lib/validators";

async function syncTags(
  tx: Prisma.TransactionClient,
  questionId: string,
  tags: string[],
): Promise<void> {
  await tx.questionTag.deleteMany({ where: { questionId } });
  for (const name of tags) {
    const tag = await tx.tag.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    await tx.questionTag.create({ data: { questionId, tagId: tag.id } });
  }
}

function validatedTags(raw: string, errorPath: string): string[] {
  const tags = parseTags(raw);
  if (tags.length > 3) redirect(`${errorPath}?error=tags`);
  if (tags.some((t) => !TAG_PATTERN.test(t))) redirect(`${errorPath}?error=tags`);
  return tags;
}

export async function createQuestionAction(
  groupId: string,
  formData: FormData,
): Promise<void> {
  const { user } = await requireMembership(groupId);
  const parsed = askQuestionSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    tagsRaw: formData.get("tags") ?? undefined,
  });
  if (!parsed.success) redirect(`/groups/${groupId}/questions/new?error=invalid`);
  const tags = validatedTags(parsed.data!.tagsRaw, `/groups/${groupId}/questions/new`);

  const question = await prisma.$transaction(async (tx) => {
    const q = await tx.question.create({
      data: {
        groupId,
        authorId: user.id,
        title: parsed.data!.title,
        body: parsed.data!.body,
      },
    });
    await syncTags(tx, q.id, tags);
    return q;
  });

  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}/questions/${question.id}`);
}

export async function updateQuestionAction(
  questionId: string,
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const existing = await prisma.question.findUnique({ where: { id: questionId } });
  if (!existing) notFound();
  await requireMembership(existing.groupId);
  if (existing.authorId !== user.id) notFound();

  const parsed = askQuestionSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    tagsRaw: formData.get("tags") ?? undefined,
  });
  if (!parsed.success) redirect(`/groups/${existing.groupId}/questions/${questionId}/edit?error=invalid`);
  const tags = validatedTags(
    parsed.data!.tagsRaw,
    `/groups/${existing.groupId}/questions/${questionId}/edit`,
  );

  await prisma.$transaction(async (tx) => {
    await tx.question.update({
      where: { id: questionId },
      data: { title: parsed.data!.title, body: parsed.data!.body },
    });
    await syncTags(tx, questionId, tags);
  });

  revalidatePath(`/groups/${existing.groupId}/questions/${questionId}`);
  redirect(`/groups/${existing.groupId}/questions/${questionId}`);
}

export async function deleteQuestionAction(questionId: string): Promise<void> {
  const user = await requireUser();
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: {
      votes: true,
      answers: { include: { votes: true } },
    },
  });
  if (!question) notFound();

  const membership = await prisma.membership.findUnique({
    where: { userId_groupId: { userId: user.id, groupId: question.groupId } },
  });
  if (!membership) redirect("/groups");
  if (question.authorId !== user.id && membership!.role !== "admin") {
    redirect(`/groups/${question.groupId}/questions/${questionId}`);
  }

  const groupId = question.groupId;
  await prisma.$transaction(async (tx) => {
    // Re-read inside the tx so votes cast after the auth snapshot above are reversed too.
    const fresh = await tx.question.findUnique({
      where: { id: questionId },
      include: { votes: true, answers: { include: { votes: true } } },
    });
    if (!fresh) return;

    const deltas = new Map<string, number>();
    const add = (userId: string, delta: number) =>
      deltas.set(userId, (deltas.get(userId) ?? 0) + delta);

    for (const vote of fresh.votes) {
      add(fresh.authorId, -voteKarmaEffect("question", vote.value));
    }
    for (const answer of fresh.answers) {
      for (const vote of answer.votes) {
        add(answer.authorId, -voteKarmaEffect("answer", vote.value));
      }
      if (answer.isAccepted) add(answer.authorId, -KARMA.acceptedAnswer);
    }
    for (const [authorId, delta] of deltas) {
      await adjustKarma(tx, groupId, authorId, delta);
    }

    const answerIds = fresh.answers.map((a) => a.id);
    await tx.vote.deleteMany({
      where: {
        OR: [{ questionId }, { answerId: { in: answerIds } }],
      },
    });
    await tx.notification.deleteMany({ where: { questionId } });
    await tx.report.deleteMany({
      where: { targetId: { in: [questionId, ...answerIds] } },
    });
    await tx.question.delete({ where: { id: questionId } });
  });

  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}`);
}

export async function pinQuestionAction(
  questionId: string,
  formData: FormData,
): Promise<void> {
  const question = await prisma.question.findUnique({ where: { id: questionId } });
  if (!question) notFound();
  await requireAdmin(question.groupId);
  const intent = String(formData.get("intent") ?? "");
  if (intent !== "pin" && intent !== "unpin") return;
  const isPinned = intent === "pin";
  await prisma.question.update({ where: { id: questionId }, data: { isPinned } });
  revalidatePath(`/groups/${question.groupId}`);
  revalidatePath(`/groups/${question.groupId}/questions/${questionId}`);
}
