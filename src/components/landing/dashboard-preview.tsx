"use client";

import { BarChart3, Globe, RefreshCw } from "lucide-react";
import { FadeIn } from "@/components/landing/fade-in";
import { SectionHeading } from "@/components/landing/section-heading";

const PREVIEW_FEATURES = [
  {
    icon: RefreshCw,
    title: "Sinkron real-time",
    desc: "Omzet, stok, dan transaksi dari kasir di toko langsung terlihat di HP Anda.",
  },
  {
    icon: Globe,
    title: "Berbasis web",
    desc: "Laptop, tablet, atau HP. Tanpa install. Satu akun bisa login dari perangkat mana saja.",
  },
  {
    icon: BarChart3,
    title: "Laporan otomatis",
    desc: "Laba rugi bisa dicek kapan saja, tanpa rekap manual.",
  },
] as const;

export function DashboardPreview() {
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="rounded-3xl border border-border bg-secondary/40 px-6 py-10 sm:px-10 md:py-12">
            <SectionHeading title="Pantau bisnis dari mana saja." />
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {PREVIEW_FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="card-hover flex items-start gap-4 rounded-2xl border border-border bg-card p-5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent">
                    <feature.icon className="size-5 text-primary" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {feature.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {feature.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
