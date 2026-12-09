/**
 * AI summaries for KarmaQ questions.
 *
 * Two engines:
 *  1. LLM — any OpenAI-compatible chat API when AI_API_KEY is set
 *     (AI_MODEL / AI_BASE_URL override the defaults). Any failure falls back.
 *  2. Extractive (default, offline, zero keys) — ranks answer sentences by
 *     keyword overlap with the question, answer upvotes, and accepted status,
 *     then picks the best ones. Honest, deterministic, and testable.
 */

export type AiAnswerInput = {
  body: string;
  authorName: string;
  netVotes: number;
  isAccepted: boolean;
};

export type AiSummaryResult = {
  content: string;
  mode: string; // "llm:<model>" | "extractive"
  answerCount: number;
};

const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
  "how", "what", "why", "when", "where", "which", "who", "whom", "this",
  "that", "these", "those", "i", "you", "he", "she", "it", "we", "they",
  "my", "your", "his", "her", "its", "our", "their", "me", "him", "them",
  "do", "does", "did", "can", "could", "should", "would", "will", "shall",
  "may", "might", "must", "to", "of", "in", "on", "at", "for", "with",
  "by", "from", "as", "and", "or", "but", "if", "then", "than", "so",
  "am", "an", "have", "has", "had", "having", "get", "got", "using",
  "use", "used", "try", "tried", "want", "need", "help", "please", "best",
  "way", "ways", "make", "makes", "made",
]);

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/[\s,]+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
}

function splitSentences(body: string): string[] {
  return body
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);
}

export function suggestTags(text: string, limit = 3): string[] {
  const freq = new Map<string, number>();
  for (const t of tokens(text)) freq.set(t, (freq.get(t) ?? 0) + 1);
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([t]) => t);
}

export function extractiveSummary(
  title: string,
  body: string,
  answers: AiAnswerInput[],
): string {
  if (answers.length === 0) {
    const keys = suggestTags(`${title} ${body}`, 3);
    const topic = keys.length ? keys.join(", ") : "the topic";
    return `No answers yet. This question is about ${topic}. Askers should check back once members reply — the accepted answer will be summarised here.`;
  }

  const questionTokens = new Set(tokens(`${title} ${body}`));
  type Scored = { sentence: string; score: number; answerIndex: number; sentenceIndex: number };
  const scored: Scored[] = [];

  answers.forEach((answer, answerIndex) => {
    splitSentences(answer.body).forEach((sentence, sentenceIndex) => {
      const words = tokens(sentence);
      const overlap = words.filter((w) => questionTokens.has(w)).length;
      let score = overlap * 2;
      if (answer.isAccepted) score += 6;
      score += Math.max(-3, Math.min(6, answer.netVotes));
      // Prefer readable, informative sentences over very short/long fragments.
      if (sentence.length < 40) score -= 1;
      if (sentence.length > 280) score -= 1;
      scored.push({ sentence, score, answerIndex, sentenceIndex });
    });
  });

  const accepted = answers.find((a) => a.isAccepted);
  const picked = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .sort((a, b) => a.answerIndex - b.answerIndex || a.sentenceIndex - b.sentenceIndex);

  const lines: string[] = [];
  if (picked.length > 0) {
    lines.push("Key points from the answers:");
    for (const p of picked) lines.push(`• ${p.sentence}`);
  } else {
    lines.push(`There ${answers.length === 1 ? "is 1 answer" : `are ${answers.length} answers`} but none are long enough to summarise sentence-by-sentence yet.`);
  }
  if (accepted) {
    lines.push(`The accepted answer (by ${accepted.authorName}) is the one to trust first.`);
  } else {
    lines.push("No answer has been marked accepted yet — weigh the upvoted answers above.");
  }
  return lines.join("\n");
}

async function llmSummary(
  title: string,
  body: string,
  answers: AiAnswerInput[],
): Promise<string | null> {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const transcript = answers
    .map(
      (a, i) =>
        `Answer ${i + 1} by ${a.authorName} (${a.netVotes} net upvotes${a.isAccepted ? ", ACCEPTED" : ""}): ${a.body}`,
    )
    .join("\n\n");

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You summarise student Q&A threads. Be brief, faithful to the answers, and say when the accepted answer should be trusted. Use short bullet lines starting with '• '. Never invent facts not in the answers.",
          },
          {
            role: "user",
            content: `Question: ${title}\nDetails: ${body}\n\n${transcript}\n\nSummarise this thread in at most 4 bullet lines.`,
          },
        ],
        temperature: 0.2,
        max_tokens: 400,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    return content ? content : null;
  } catch {
    return null;
  }
}

export async function generateSummary(
  title: string,
  body: string,
  answers: AiAnswerInput[],
): Promise<AiSummaryResult> {
  const llm = await llmSummary(title, body, answers);
  if (llm) {
    return {
      content: llm,
      mode: `llm:${process.env.AI_MODEL || "gpt-4o-mini"}`,
      answerCount: answers.length,
    };
  }
  return {
    content: extractiveSummary(title, body, answers),
    mode: "extractive",
    answerCount: answers.length,
  };
}
