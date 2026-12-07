"use client";

import { Package, ShieldCheck, Sparkles, Star, Users } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { scrollToSection } from "@/components/landing/scroll";
import { FadeIn } from "@/components/landing/fade-in";
import { InstallAppButton } from "@/components/pwa/install-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const TRUST_ITEMS = [
  { icon: Users, label: "1.532+ pengguna aktif", iconClassName: "text-primary" },
  { icon: Star, label: "Rating 4,9/5", iconClassName: "fill-amber-400 text-amber-400" },
  { icon: ShieldCheck, label: "Gratis selamanya", iconClassName: "text-primary" },
] as const;

const RECEIPT_ROWS = [
  { label: "HPP / cup", value: "Rp 8.700" },
  { label: "Harga jual", value: "Rp 18.000" },
] as const;

export function Hero() {
  const setView = useAppStore((s) => s.setView);

  return (
    <section id="top" className="hero-gradient scroll-mt-24">
      <div className="mx-auto grid w-full max-w-6xl gap-14 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-8">
        <FadeIn>
          <Badge className="border border-primary/30 bg-primary/10 text-primary">
            <Sparkles className="size-3" />
            100% Gratis — tanpa langganan, tanpa biaya
          </Badge>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl xl:text-6xl">
            Pebisnis lain sibuk rekap manual.{" "}
            <span className="text-primary">Anda sibuk hitung cuan.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            Hitung HPP, jualan pakai kasir, kelola stok, catat cashflow, sampai
            lihat laporan laba rugi dalam satu aplikasi. Gratis, dan bisa
            didownload ke ponsel Anda.
          </p>
          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button
              size="lg"
              className="w-full sm:w-auto"
              onClick={() => setView("app")}
            >
              Coba sekarang, gratis
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => scrollToSection("fitur")}
            >
              Lihat fitur
            </Button>
            <InstallAppButton size="lg" className="w-full sm:w-auto" />
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
            {TRUST_ITEMS.map((item) => (
              <div key={item.label} className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-full border border-border bg-card shadow-sm">
                  <item.icon className={`size-4 ${item.iconClassName}`} />
                </span>
                <span className="text-sm font-medium text-foreground">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </FadeIn>

        <FadeIn delay={0.15}>
          <div className="relative mx-auto w-full max-w-xs pb-8 sm:max-w-sm">
            <div className="receipt-paper rotate-1 rounded-xl border border-border px-6 py-6 shadow-xl">
              <div className="font-mono text-[13px] leading-relaxed">
                <p className="text-center font-bold tracking-wide">
                  STRUK — Kopi Susu Aren
                </p>
                <p className="mt-1 text-center text-[11px] text-muted-foreground">
                  No. 0421 · Kasir 01
                </p>
                <div className="my-3 border-t border-dashed border-border" />
                <div className="space-y-1.5">
                  {RECEIPT_ROWS.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between"
                    >
                      <span className="text-muted-foreground">{row.label}</span>
                      <span className="font-medium">{row.value}</span>
                    </div>
                  ))}
                </div>
                <div className="my-3 border-t border-dashed border-border" />
                <div className="flex items-center justify-between font-bold">
                  <span>Untung / cup</span>
                  <span>Rp 9.300</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-muted-foreground">Margin</span>
                  <span className="font-semibold text-primary">51,7%</span>
                </div>
                <div className="my-3 border-t border-dashed border-border" />
                <div
                  aria-hidden
                  className="mx-auto mt-1 h-7 w-28"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(90deg, #23301f 0 2px, transparent 2px 5px, #23301f 5px 6px, transparent 6px 9px)",
                  }}
                />
                <p className="mt-3 text-center text-[11px] text-muted-foreground">
                  Dihitung otomatis oleh Kalkulator HPP
                </p>
              </div>
            </div>
            <div className="absolute -bottom-1 left-0 flex -rotate-2 items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-lg sm:-left-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent">
                <Package className="size-4 text-primary" />
              </span>
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Stok kopi bubuk: 4.500 gram
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Sinkron realtime dengan resep
                </p>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
