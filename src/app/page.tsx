import { ArrowRight, CheckCircle2, Lock, MessagesSquare, SearchCheck, Trophy } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";

const DEMO_ROWS = [
  {
    votes: 7,
    title: "Why does Next.js App Router throw ‘Hydration failed’ when formatting dates with toLocaleTimeString()?",
    answers: "2 answers",
    solved: true,
  },
  {
    votes: 3,
    title: "Auth.js v5 Credentials provider: why does session.user.id return undefined in Server Actions?",
    answers: "2 answers",
    solved: false,
  },
  {
    votes: 3,
    title: "Best way to seed Playwright E2E tests cleanly without slowing down every spec file?",
    answers: "No answers yet",
    solved: false,
  },
];

const MECHANISM = [
  {
    icon: MessagesSquare,
    title: "Votes surface the best answer",
    text: "Every answer can be upvoted or downvoted by cohort members, so the helpful reply rises above the noise.",
  },
  {
    icon: SearchCheck,
    title: "The asker marks it Solved",
    text: "The person who asked accepts the best answer. Solved doubts stay easy to find — and stop getting re-asked.",
  },
  {
    icon: Trophy,
    title: "Helpers earn karma, in this cohort",
    text: "Accepted answers and upvotes build per-group karma, visible on the leaderboard. No global popularity contest.",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect("/groups");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center gap-10 px-4 py-14 sm:px-6">
      <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="font-display text-lg font-extrabold tracking-tight text-primary">KarmaQ</p>
          <h1 className="mt-3 font-display text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-5xl">
            Study groups where good answers rise — and helpers earn karma
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted-foreground">
            Ask in your private cohort, get voted answers marked <strong className="text-foreground">Solved</strong>, and
            instantly see who has actually helped. No more buried WhatsApp doubts.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/signup">
              <Button size="lg">
                Create free account <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline">
                Log in
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Sign up with your email, then join a cohort with invite code{" "}
            <strong className="text-foreground">WATSON26</strong> to explore right away.
          </p>
        </div>

        <div>
          <div className="divide-y overflow-hidden rounded-lg border bg-card">
            <div className="flex items-center gap-2 px-4 py-3 sm:px-5">
              <span className="font-display font-bold tracking-tight">Watson Cohort</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                <Lock className="h-3 w-3" aria-hidden="true" /> Invite-only
              </span>
            </div>
            {DEMO_ROWS.map((row) => (
              <div key={row.title} className="flex items-start gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
                <div className="w-11 shrink-0 pt-0.5 text-center">
                  <span className="block font-display text-xl leading-none font-bold tabular-nums">{row.votes}</span>
                  <span className="mt-1 block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    votes
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="leading-snug font-semibold">{row.title}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" /> {row.answers}
                  </p>
                </div>
                {row.solved ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-pine-tint px-2 py-0.5 text-[11px] font-semibold text-pine-deep">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Solved
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gold-bg px-2 py-0.5 text-[11px] font-semibold text-gold">
                    <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" /> Open
                  </span>
                )}
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-xs text-muted-foreground">
            A real cohort feed: votes, answer counts, and Solved state at a glance.
          </p>
        </div>
      </div>

      <div className="divide-y border-y bg-transparent">
        {MECHANISM.map((item) => (
          <div key={item.title} className="flex items-start gap-4 py-4 sm:gap-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border bg-pine-tint text-primary">
              <item.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display font-bold tracking-tight">{item.title}</h2>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{item.text}</p>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
