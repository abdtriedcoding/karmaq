import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const PASSWORD = "Password123!";
export const GROUP_CODE = "WATSON26";

async function main() {
  await prisma.comment.deleteMany();
  await prisma.message.deleteMany();
  await prisma.aiSummary.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.vote.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.report.deleteMany();
  await prisma.answer.deleteMany();
  await prisma.questionTag.deleteMany();
  await prisma.question.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.group.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const admin = await prisma.user.create({
    data: {
      name: "Asha Admin", email: "admin@karmaq.test", passwordHash, batchTag: "Faculty",
      // Founder/demo account on Pro so group-limit tests use fresh free accounts.
      plan: "pro", subscriptionStatus: "active",
    },
  });
  const member = await prisma.user.create({
    data: { name: "Rahul Member", email: "member@karmaq.test", passwordHash, batchTag: "Batch 2026, CSE" },
  });
  const helper = await prisma.user.create({
    data: { name: "Priya Helper", email: "helper@karmaq.test", passwordHash, batchTag: "Batch 2025, CSE" },
  });
  await prisma.user.create({
    data: { name: "Outsider One", email: "outsider@karmaq.test", passwordHash },
  });

  const group = await prisma.group.create({
    data: {
      name: "Watson Cohort",
      icon: "🎓",
      description: "Private Q&A for the Watson cohort. Search before asking!",
      rules: "Be respectful. No spam. Mark solved when your doubt is cleared.",
      inviteCode: GROUP_CODE,
      createdById: admin.id,
      memberships: {
        create: [
          { userId: admin.id, role: "admin" },
          { userId: member.id, role: "member" },
          { userId: helper.id, role: "member", karma: 5 },
        ],
      },
    },
  });

  const q1 = await prisma.question.create({
    data: {
      groupId: group.id,
      authorId: member.id,
      title: "How to center a div in CSS?",
      body: "I tried margin auto but the div is full width. What is the modern way to center a div both ways?",
    },
  });
  const cssTag = await prisma.tag.create({ data: { name: "css" } });
  await prisma.questionTag.create({ data: { questionId: q1.id, tagId: cssTag.id } });

  const q2 = await prisma.question.create({
    data: {
      groupId: group.id,
      authorId: helper.id,
      title: "Best way to learn React hooks in a week?",
      body: "I know basic React components. What is a good plan to get comfortable with hooks fast?",
    },
  });
  const reactTag = await prisma.tag.create({ data: { name: "react" } });
  await prisma.questionTag.create({ data: { questionId: q2.id, tagId: reactTag.id } });

  const a1 = await prisma.answer.create({
    data: {
      questionId: q1.id,
      authorId: helper.id,
      body: "Use flexbox on the parent: display: flex; align-items: center; justify-content: center. That centers the child on both axes.",
    },
  });

  // Member upvoted the helper's answer -> helper karma 5 (set above).
  await prisma.vote.create({
    data: {
      userId: member.id,
      targetType: "answer",
      targetId: a1.id,
      value: 1,
      answerId: a1.id,
    },
  });

  await prisma.group.create({
    data: {
      name: "Open Study Circle",
      icon: "🚀",
      description: "A public demo cohort anyone signed in can discover and join.",
      inviteCode: "OPEN26",
      visibility: "public",
      createdById: admin.id,
      memberships: {
        create: [
          { userId: admin.id, role: "admin" },
          { userId: member.id, role: "member" },
        ],
      },
    },
  });

  console.log("Seeded users: admin/member/helper/outsider @karmaq.test (Password123!)");
  console.log(`Seeded group "${group.name}" id=${group.id} inviteCode=${GROUP_CODE}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
