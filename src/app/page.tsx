import { ArrowRight, MessagesSquare, SearchCheck, Trophy } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/session";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect("/groups");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-8 px-4 py-16">
      <div className="text-center">
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">KarmaQ</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Study groups where good answers rise — and helpers earn karma
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
          Ask in your private cohort, get voted answers marked <strong>Solved</strong>, and
          instantly see who has actually helped. No more buried WhatsApp doubts.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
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
          Want to explore right away? Join demo cohort <strong className="text-foreground">WATSON26</strong> after
          signing up, or log in with <span className="font-mono">member@karmaq.test</span> /{" "}
          <span className="font-mono">Password123!</span>
        </p>
      </div>

      <div className="grid w-full gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <MessagesSquare className="mb-2 h-5 w-5 text-primary" />
            <h2 className="font-semibold">Voted answers</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every answer can be upvoted or downvoted by cohort members.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <SearchCheck className="mb-2 h-5 w-5 text-primary" />
            <h2 className="font-semibold">Marked Solved</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The asker accepts the best answer so it stays easy to find later.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <Trophy className="mb-2 h-5 w-5 text-primary" />
            <h2 className="font-semibold">Visible karma</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Helpers build per-group karma and climb the leaderboard.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
