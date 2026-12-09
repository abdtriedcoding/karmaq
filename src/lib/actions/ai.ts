"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { generateSummary, suggestTags } from "@/lib/ai";
import { getMembership } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

function detailPath(groupId: string, questionId: string) {
  return `/groups/${groupId}/questions/${questionId}`;
}

export async function generateAiSummaryAction(questionId: string): Promise<void> {
  const user = await requireUser();
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: {
      answers: {
        include: { author: { select: { name: true } }, votes: { select: { value: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!question) notFound();
  const membership = await getMembership(question!.groupId, user.id);
  if (!membership) redirect("/groups");

  const result = await generateSummary(
    question!.title,
    question!.body,
    question!.answers.map((a) => ({
      body: a.body,
      authorName: a.author.name,
      netVotes: a.votes.reduce((sum, v) => sum + v.value, 0),
      isAccepted: a.isAccepted,
    })),
  );

  await prisma.aiSummary.upsert({
    where: { questionId },
    create: { questionId, ...result },
    update: { content: result.content, mode: result.mode, answerCount: result.answerCount },
  });

  revalidatePath(detailPath(question!.groupId, questionId));
}

/** Add AI-suggested tags the question does not already have (author/admin only, max 3 total). */
export async function applySuggestedTagsAction(questionId: string): Promise<void> {
  const user = await requireUser();
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: { tags: { include: { tag: true } } },
  });
  if (!question) notFound();
  const membership = await getMembership(question!.groupId, user.id);
  if (!membership) redirect("/groups");
  if (question!.authorId !== user.id && membership!.role !== "admin") {
    redirect(detailPath(question!.groupId, questionId));
  }

  const existing = question!.tags.map((t) => t.tag.name);
  const suggested = suggestTags(`${question!.title} ${question!.body}`, 6).filter(
    (t) => !existing.includes(t),
  );
  const room = Math.max(0, 3 - existing.length);
  const toAdd = suggested.slice(0, room);
  if (toAdd.length === 0) return;

  await prisma.$transaction(async (tx) => {
    for (const name of toAdd) {
      const tag = await tx.tag.upsert({ where: { name }, create: { name }, update: {} });
      await tx.questionTag.create({ data: { questionId, tagId: tag.id } });
    }
  });

  revalidatePath(detailPath(question!.groupId, questionId));
  revalidatePath(`/groups/${question!.groupId}`);
}
