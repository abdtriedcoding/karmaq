"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { markThreadReadAction } from "@/lib/actions/messages";

/** Polls the thread so new messages appear, and marks incoming messages read on open. */
export function MessageThreadLive({ otherUserId }: { otherUserId: string }) {
  const router = useRouter();
  const marked = useRef(false);

  useEffect(() => {
    if (!marked.current) {
      marked.current = true;
      void markThreadReadAction(otherUserId).then(() => router.refresh());
    }
    const id = setInterval(() => {
      // Re-mark on every poll so replies received while the thread stays open
      // also flip their read receipts for the sender.
      void markThreadReadAction(otherUserId).then(() => router.refresh());
    }, 4000);
    return () => clearInterval(id);
  }, [otherUserId, router]);

  return null;
}
