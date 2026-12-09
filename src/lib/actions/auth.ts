"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { profileSchema } from "@/lib/validators";

export type AuthState = { error: string } | null;

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Password needs at least 8 characters"),
  batchTag: z.string().trim().max(40).optional().transform((v) => v || undefined),
});

export async function signUpAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    batchTag: formData.get("batchTag") ?? undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again" };
  }
  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "An account with this email already exists. Log in instead." };

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  try {
    await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        batchTag: parsed.data.batchTag ?? null,
      },
    });
  } catch (e) {
    // Concurrent double-signup with the same email.
    if (e instanceof Error && "code" in e && (e as { code: string }).code === "P2002") {
      return { error: "An account with this email already exists. Log in instead." };
    }
    throw e;
  }

  try {
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirectTo: "/groups",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Account created — please log in." };
    }
    throw error;
  }
  return null;
}

export async function logInAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password" };
  try {
    await signIn("credentials", { email, password, redirectTo: "/groups" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid email or password" };
    }
    throw error;
  }
  return null;
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}

export async function updateProfileAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    batchTag: formData.get("batchTag") ?? undefined,
  });
  if (!parsed.success) redirect("/profile?error=invalid");
  await prisma.user.update({
    where: { id: user.id },
    data: { name: parsed.data!.name, batchTag: parsed.data!.batchTag },
  });
  revalidatePath("/profile");
  redirect("/profile?saved=1");
}
