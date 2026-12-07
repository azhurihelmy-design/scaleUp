"use client";

import { Calculator, TrendingUp } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { FadeIn } from "@/components/landing/fade-in";
import { InstallAppButton } from "@/components/pwa/install-button";
import { Button } from "@/components/ui/button";

export function FinalCta() {
  const setView = useAppStore((s) => s.setView);

  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary/80 px-6 py-14 text-center shadow-xl sm:px-12 md:py-16">
            <Calculator
              aria-hidden
              className="pointer-events-none absolute -left-6 -top-6 size-28 opacity-10"
            />
            <TrendingUp
              aria-hidden
              className="pointer-events-none absolute -bottom-8 -right-8 size-32 opacity-10"
            />
            <h2 className="relative mx-auto max-w-2xl text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
              Siap pensiun dari Excel dan fokus ke profit?
            </h2>
            <p className="relative mx-auto mt-4 max-w-xl text-base text-primary-foreground/85 sm:text-lg">
              HPP, kasir, stok, cashflow, sampai laporan keuangan, semua dari
              satu dashboard — gratis dan bisa diinstall ke ponsel.
            </p>
            <div className="relative mt-8">
              <Button
                size="lg"
                className="bg-amber-400 text-amber-950 shadow-lg hover:bg-amber-300"
                onClick={() => setView("app")}
              >
                Mulai hitung cuan sekarang
              </Button>
              <div className="mt-3">
                <InstallAppButton
                  size="lg"
                  variant="outline"
                  className="w-full border-primary-foreground/40 bg-transparent text-primary-foreground shadow-lg hover:bg-primary-foreground/10 hover:text-primary-foreground sm:w-auto"
                />
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
