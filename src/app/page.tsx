"use client";

import { useEffect } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import { useAppStore, type AppModule } from "@/lib/store";
import { LandingPage } from "@/components/landing/landing-page";
import { AppShell } from "@/components/app/app-shell";
import { LoginScreen } from "@/components/app/login-screen";
import { ThemeProvider } from "@/components/theme-provider";
import { Loader2 } from "lucide-react";

const VALID_MODULES: AppModule[] = [
  "dashboard",
  "kasir",
  "produk",
  "hpp",
  "stok",
  "cashflow",
  "laporan",
  "riwayat",
  "pelanggan",
  "meja",
  "pembelian",
  "pengaturan",
];

function Splash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
      <img src="/logo.svg" alt="Logo ScaleUP" className="h-12 w-12 rounded-xl" />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Memuat…
      </div>
    </div>
  );
}

function AppGate() {
  const { data: session, status } = useSession();
  const view = useAppStore((s) => s.view);
  const setModule = useAppStore((s) => s.setModule);

  // Dukungan shortcut PWA: /?module=kasir langsung membuka modul terkait
  useEffect(() => {
    const mod = new URLSearchParams(window.location.search).get("module");
    if (mod && VALID_MODULES.includes(mod as AppModule)) {
      setModule(mod as AppModule);
    }
  }, [setModule]);

  if (view === "landing") {
    return <LandingPage />;
  }
  if (status === "loading") {
    return <Splash />;
  }
  if (!session) {
    return <LoginScreen />;
  }
  return <AppShell />;
}

export default function Home() {
  return (
    <ThemeProvider>
      <SessionProvider>
        <div className="min-h-screen flex flex-col bg-background text-foreground">
          <AppGate />
        </div>
      </SessionProvider>
    </ThemeProvider>
  );
}
