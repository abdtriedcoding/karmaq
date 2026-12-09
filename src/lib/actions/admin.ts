"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function updateReportStatusAction(
  reportId: string,
  formData: FormData,
): Promise<void> {
  await requireUser();
  const status = String(formData.get("status") ?? "");
  if (!["resolved", "dismissed", "open"].includes(status)) return;

  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report) notFound();

  // Resolve the group from the reported target to enforce admin rights.
  let groupId: string | null = null;
  if (report.targetType === "question") {
    const q = await prisma.question.findUnique({ where: { id: report.targetId } });
    groupId = q?.groupId ?? null;
  } else if (report.targetType === "answer") {
    const a = await prisma.answer.findUnique({
      where: { id: report.targetId },
      include: { question: true },
    });
    groupId = a?.question.groupId ?? null;
  }
  // Fail closed: an orphaned report (target deleted) cannot be actioned by anyone.
  if (!groupId) notFound();
  await requireAdmin(groupId!);

  await prisma.report.update({ where: { id: reportId }, data: { status } });
  revalidatePath(`/groups/${groupId!}/reports`);
}
