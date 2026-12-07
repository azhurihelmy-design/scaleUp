"use client";

import {
  Check,
  Gift,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { FadeIn } from "@/components/landing/fade-in";
import { SectionHeading } from "@/components/landing/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const INCLUDED_ITEMS = [
  "Kalkulator HPP unlimited 3 mode bisnis",
  "Rekomendasi harga jual AI",
  "Aplikasi Kasir (POS)",
  "Manajemen stok & resep",
  "Cashflow, rekap penjualan & laporan keuangan",
  "Invoice, laporan shift, mitra & pelanggan",
  "Tim & akun kasir, multi worksheet",
  "Akses seumur hidup & gratis update fitur",
] as const;

const BONUS_ITEMS = [
  "Install ke ponsel seperti aplikasi asli",
  "Tanpa iklan & tanpa gangguan",
  "Gratis update fitur baru",
  "Data tersimpan aman & sinkron otomatis",
] as const;

export function PricingCard() {
  const setView = useAppStore((s) => s.setView);

  return (
    <section id="beli" className="scroll-mt-24 py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeading title="Semua fitur, tanpa biaya apa pun." />
        </FadeIn>
        <FadeIn delay={0.1}>
          <Card className="card-hover relative mx-auto mt-14 max-w-lg border-2 border-primary shadow-xl shadow-primary/10">
            <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 gap-1 border-transparent bg-amber-400 text-amber-950">
              <Sparkles className="size-3" />
              100% Gratis
            </Badge>
            <CardHeader className="items-center text-center">
              <CardTitle className="text-xl text-foreground">
                ScaleUP Gratis
              </CardTitle>
              <div className="mt-2 flex items-baseline justify-center gap-2">
                <span className="text-sm text-muted-foreground line-through">
                  Rp 249.000
                </span>
                <span className="text-4xl font-extrabold tracking-tight text-primary">
                  Rp 0
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                Tanpa bayar, tanpa biaya bulanan, tanpa kartu kredit
              </p>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-semibold text-foreground">
                Yang Anda dapat
              </p>
              <ul className="mt-3 space-y-2.5">
                {INCLUDED_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="text-foreground">{item}</span>
                  </li>
                ))}
              </ul>
              <Separator className="my-5" />
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Gift className="size-4 text-amber-500" />
                Fitur tambahan
              </p>
              <ul className="mt-3 space-y-2.5">
                {BONUS_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm">
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-amber-500" />
                    <span className="text-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter className="flex-col items-stretch gap-3 border-t border-border">
              <Button
                size="lg"
                className="w-full"
                onClick={() => setView("app")}
              >
                Mulai gratis sekarang
              </Button>
              <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="size-3.5 text-primary" />
                Bisa didownload ke ponsel & selamanya gratis
              </p>
            </CardFooter>
          </Card>
        </FadeIn>
      </div>
    </section>
  );
}
