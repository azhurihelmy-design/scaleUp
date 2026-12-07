"use client";

import { useCallback, useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type InstallOutcome =
  | "accepted"
  | "dismissed"
  | "unavailable"
  | "installed";

/**
 * Hook untuk fitur "install ke ponsel" (PWA).
 * - Android/Chrome/Edge: event beforeinstallprompt → prompt() bawaan browser.
 * - iOS Safari: tidak ada event → tampilkan petunjuk "Tambahkan ke Layar Utama".
 */
export function useInstallApp() {
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Deteksi lingkungan setelah paint (menghindari hydration mismatch)
    const raf = requestAnimationFrame(() => {
      const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean })
          .standalone === true;
      setInstalled(isStandalone);

      const ua = window.navigator.userAgent.toLowerCase();
      const ios =
        /iphone|ipad|ipod/.test(ua) ||
        (/mac/.test(ua) && "ontouchend" in document);
      setIsIos(ios);
      setReady(true);
    });

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<InstallOutcome> => {
    if (installed) return "installed";
    if (!promptEvent) return "unavailable";
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setPromptEvent(null);
    return choice.outcome;
  }, [promptEvent, installed]);

  // Tombol tampil bila: belum terinstall DAN (ada prompt bawaan ATAU perangkat iOS)
  const canInstall = ready && !installed && (promptEvent !== null || isIos);

  return { canInstall, install, installed, isIos, ready };
}
