"use client";

import { BadgeCheck } from "lucide-react";
import { FadeIn } from "@/components/landing/fade-in";
import { SectionHeading } from "@/components/landing/section-heading";
import { Badge } from "@/components/ui/badge";

const TESTIMONIALS = [
  {
    name: "Rina",
    role: "Owner Dessert Box",
    time: "14:32",
    message:
      "Akhirnya tahu ternyata margin dessert box aku cuma 18% padahal jualan tiap hari. Sesudah naikin harga sesuai saran AI, profit naik 2x lipat.",
  },
  {
    name: "Bang Oji",
    role: "Coffee Shop",
    time: "20:15",
    message:
      "Dulu tiap tutup toko rekap manual 1 jam. Sekarang tutup kasir langsung keluar laporan shift. Mantap.",
  },
  {
    name: "Mrs. Sari",
    role: "Frozen Food",
    time: "10:05",
    message:
      "Stok ayam fillet berkurang otomatis tiap ada order. Nggak pernah salah stok lagi.",
  },
] as const;

export function Testimonials() {
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeading title="Kata mereka yang sudah cuan." />
        </FadeIn>
        <FadeIn delay={0.1}>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((testimonial) => (
              <div
                key={testimonial.name}
                className="card-hover flex flex-col rounded-2xl border border-border bg-card p-5"
              >
                <div className="relative rounded-2xl rounded-tl-sm bg-secondary px-4 py-3 shadow-sm">
                  <span
                    aria-hidden
                    className="absolute -left-1.5 top-2 size-3 rotate-45 bg-secondary"
                  />
                  <p className="text-sm leading-relaxed text-secondary-foreground">
                    {testimonial.message}
                  </p>
                  <p className="mt-1 text-right text-[11px] text-secondary-foreground/60">
                    {testimonial.time}
                  </p>
                </div>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-foreground">
                    {testimonial.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {testimonial.role}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className="mt-3 w-full justify-center gap-1.5 py-1 text-[11px] font-medium text-primary"
                >
                  <BadgeCheck className="size-3" />
                  Terverifikasi pelanggan aktif
                </Badge>
              </div>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
