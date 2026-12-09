import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const createGroupSchema = z.object({
  name: z.string().trim().min(3, "Group name needs at least 3 characters").max(80),
  description: optionalText(300),
  icon: z.string().trim().max(8).optional().transform((v) => v || "💬"),
  rules: optionalText(1000),
  visibility: z.enum(["private", "public"]).optional().default("private"),
});

export const askQuestionSchema = z.object({
  title: z.string().trim().min(5, "Title needs at least 5 characters").max(120),
  body: z.string().trim().min(1, "Describe your question").max(5000),
  tagsRaw: z.string().trim().max(120).optional().transform((v) => v ?? ""),
});

export const answerSchema = z.object({
  body: z.string().trim().min(1, "Write an answer").max(3000),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, "Write a comment").max(1000),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1, "Write a message").max(2000),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  batchTag: z.string().trim().max(40).optional().transform((v) => v || null),
});

export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of raw.toLowerCase().split(/[\s,]+/)) {
    const tag = part.trim().replace(/^#+/, "");
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }
  return tags;
}

export const TAG_PATTERN = /^[a-z0-9+#.\-]{1,30}$/;
