"use client";

import React, { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegistrar() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore SW registration failure in unsupported environments
      });
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 z-40 bg-white border border-[#E4E2D8] shadow-lg rounded-2xl px-4 py-3 flex items-center gap-3 max-w-xs">
      <div className="flex-1">
        <p className="text-xs font-semibold text-[#1F2923]">
          Install HostelFit AI
        </p>
        <p className="text-[11px] text-[#5E6B63]">
          Quick access from your home screen
        </p>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="px-3 py-1.5 rounded-xl bg-[#4E7A5B] text-white text-xs font-medium flex items-center gap-1"
      >
        <Download className="w-3.5 h-3.5" /> Install
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss install prompt"
        className="p-1 text-[#5E6B63] hover:text-[#1F2923]"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
