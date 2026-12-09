import { redirect } from "next/navigation";
import { auth } from "./auth";
import { prisma } from "./prisma";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  batchTag?: string | null;
  plan?: string | null;
  subscriptionStatus?: string | null;
  currentPeriodEnd?: Date | null;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  // Verify the account still exists (deleted users' JWTs must not pass) and
  // read fresh profile fields instead of trusting possibly-stale token claims.
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true, name: true, email: true, batchTag: true,
      plan: true, subscriptionStatus: true, currentPeriodEnd: true,
    },
  });
  if (!dbUser) return null;
  return dbUser;
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
