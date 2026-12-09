import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = {
  title: "Offline — KarmaQ",
};

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
        <WifiOff className="h-7 w-7 text-muted-foreground" />
      </span>
      <h1 className="text-xl font-bold" data-testid="offline-heading">
        You are offline
      </h1>
      <p className="text-sm text-muted-foreground">
        KarmaQ needs a connection for your cohort&apos;s questions and answers.
        Reconnect and try again.
      </p>
      <Link
        href="/groups"
        className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
      >
        Back to KarmaQ
      </Link>
    </main>
  );
}
