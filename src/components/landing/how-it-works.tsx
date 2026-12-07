"use client";

import { Calculator, TrendingUp, UserPlus } from "lucide-react";
import { FadeIn } from "@/components/landing/fade-in";
import { SectionHeading } from "@/components/landing/section-heading";
import { Card, CardContent } from "@/components/ui/card";

const STEPS = [
  {
    num: "1",
    icon: UserPlus,
    title: "Daftar & setup bisnis",
    desc: "Input bahan baku, produk, dan biaya operasional. Ada yang kelupaan? AI kami siap bantu.",
  },
  {
    num: "2",
    icon: Calculator,
    title: "Hitung HPP & atur stok",
    desc: "HPP dihitung otomatis lengkap dengan saran harga jual. Stok bahan baku & produk tersinkron realtime.",
  },
  {
    num: "3",
    icon: TrendingUp,
    title: "Jualan & pantau profit",
    desc: "Transaksi lewat kasir, lalu cek laporan profit & cashflow harian dari satu dashboard.",
  },
] as const;

export function HowItWorks() {
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeading
            title="Mulai pakai dalam 3 langkah."
            subtitle="Tanpa training rumit. Setup awal kurang dari 10 menit."
          />
        </FadeIn>
        <FadeIn delay={0.1}>
          <div className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <Card key={step.num} className="card-hover">
                <CardContent className="px-6">
                  <div className="flex items-center justify-between">
                    <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {step.num}
                    </span>
                    <step.icon className="size-6 text-primary/60" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.desc}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
