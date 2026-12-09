"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

/**
 * Registers the service worker (production only) and shows an install CTA:
 * native prompt on Chromium, Add-to-Home-Screen guidance on iOS Safari.
 */
export function PwaRegister() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    if (isStandalone()) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    if (isIos()) setShowIosHint(true);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (dismissed || (!deferred && !showIosHint)) return null;

  return (
    <div
      data-testid="pwa-install"
      className="fixed right-3 bottom-3 z-50 flex max-w-xs flex-col gap-2 rounded-xl border bg-card p-3 shadow-lg sm:right-4 sm:bottom-4"
    >
      <div className="flex items-start gap-2">
        <p className="flex-1 text-sm font-medium">
          {deferred ? "Install KarmaQ on this device" : "Add KarmaQ to your home screen"}
        </p>
        <button
          type="button"
          aria-label="Dismiss install prompt"
          onClick={() => setDismissed(true)}
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {deferred ? (
        <Button
          size="sm"
          data-testid="pwa-install-btn"
          onClick={async () => {
        await deferred.prompt().catch(() => undefined);
            setDeferred(null);
            setDismissed(true);
          }}
        >
          <Download className="h-4 w-4" /> Install app
        </Button>
      ) : (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground" data-testid="pwa-ios-hint">
          <Share className="h-3.5 w-3.5 shrink-0" />
          Tap Share, then “Add to Home Screen”.
        </p>
      )}
    </div>
  );
}
