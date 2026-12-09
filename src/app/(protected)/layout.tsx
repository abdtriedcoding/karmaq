import Link from "next/link";
import type { ReactNode } from "react";
import { Bell, CreditCard, Globe, LogOut, MessageCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/actions/auth";
import { PAYMENTS_ENABLED } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [unread, dmUnread] = await Promise.all([
    prisma.notification.count({
      where: { userId: user.id, isRead: false },
    }),
    prisma.message.count({
      where: { receiverId: user.id, isRead: false },
    }),
  ]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-primary text-primary-foreground">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
          <Link href="/groups" className="flex shrink-0 items-center gap-2 font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-foreground font-display text-base font-extrabold text-primary">
              K
            </span>
            <span className="font-display tracking-tight">KarmaQ</span>
          </Link>
          <nav className="ml-1 flex items-center gap-0.5 text-xs sm:ml-2 sm:gap-1 sm:text-sm">
            <Link
              href="/groups"
              className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 hover:bg-white/10 sm:px-3"
            >
              <Users className="h-4 w-4 shrink-0" />
              <span>
                <span className="hidden sm:inline">My </span>Groups
              </span>
            </Link>
            <Link
              href="/groups/discover"
              className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 hover:bg-white/10 sm:px-3"
            >
              <Globe className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Discover</span>
            </Link>
            <Link
              href="/messages"
              className="relative flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 hover:bg-white/10 sm:px-3"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Messages</span>
              {dmUnread > 0 && (
                <span
                  data-testid="dm-unread-badge"
                  className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white"
                >
                  {dmUnread}
                </span>
              )}
            </Link>
            {/* Hidden while payments are disabled (free app) — see src/lib/plans.ts */}
            {PAYMENTS_ENABLED && (
              <Link
                href="/billing"
                className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 hover:bg-white/10 sm:px-3"
                data-testid="billing-link"
              >
                <CreditCard className="h-4 w-4 shrink-0" />
                <span className="hidden lg:inline">Billing</span>
              </Link>
            )}
            <Link
              href="/notifications"
              className="relative flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 hover:bg-white/10 sm:px-3"
            >
              <Bell className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Notifications</span>
              {unread > 0 && (
                <span
                  data-testid="unread-badge"
                  className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white"
                >
                  {unread}
                </span>
              )}
            </Link>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link href="/profile" className="hidden text-sm font-medium hover:underline sm:block">
              {user.name}
              {user.batchTag ? <span className="text-primary-foreground/70"> · {user.batchTag}</span> : null}
            </Link>
            <form action={signOutAction}>
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                aria-label="Sign out"
                title="Sign out"
                className="px-2 text-primary-foreground hover:bg-white/10 hover:text-white sm:px-3"
                data-testid="sign-out"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
