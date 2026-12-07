"use client";

import { ArrowRight, Check } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { FadeIn } from "@/components/landing/fade-in";
import { SectionHeading } from "@/components/landing/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const TOOL_PRICES = [
  { name: "Aplikasi kasir (POS)", price: "Rp 99.000/bln" },
  { name: "Manajemen stok", price: "Rp 79.000/bln" },
  { name: "Cashflow / akuntansi", price: "Rp 99.000/bln" },
  { name: "Aplikasi invoice", price: "Rp 49.000/bln" },
  { name: "Tools HPP / pricing", price: "Rp 49.000/bln" },
] as const;

export function PricingComparison() {
  const setView = useAppStore((s) => s.setView);

  return (
    <section id="harga" className="scroll-mt-24 py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeading
            title="Coba kita itung-itungan."
            subtitle="Bayangkan kalau setiap kebutuhan bisnis harus langganan aplikasi sendiri-sendiri."
          />
        </FadeIn>

        <FadeIn delay={0.1}>
          <div className="mx-auto mt-14 grid max-w-4xl items-stretch gap-8 md:grid-cols-2 md:gap-6">
            <Card className="card-hover">
              <CardHeader>
                <CardTitle>Langganan tools terpisah</CardTitle>
                <CardDescription>
                  Cara lama: bayar 5 aplikasi tiap bulan, selamanya.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-3">
                  {TOOL_PRICES.map((tool) => (
                    <li
                      key={tool.name}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-muted-foreground">{tool.name}</span>
                      <span className="shrink-0 font-medium tabular-nums text-foreground">
                        {tool.price}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter className="flex-col items-stretch gap-1.5 border-t border-border">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total per bulan</span>
                  <span className="font-semibold tabular-nums">Rp 375.000</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total per tahun</span>
                  <span className="font-semibold tabular-nums text-destructive">
                    Rp 4.500.000
                  </span>
                </div>
              </CardFooter>
            </Card>

            <Card className="card-hover relative border-2 border-primary shadow-lg shadow-primary/10">
              <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 border-transparent bg-amber-400 text-amber-950">
                Hemat Rp 4.500.000/tahun
              </Badge>
              <CardHeader>
                <CardTitle className="text-primary">
                  ScaleUP — Gratis
                </CardTitle>
                <CardDescription>
                  Rp 0. Semua tools langsung aktif penuh.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-3">
                  {TOOL_PRICES.map((tool) => (
                    <li
                      key={tool.name}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span>{tool.name}</span>
                      <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-primary">
                        <Check className="size-4" />
                        Termasuk
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter className="flex-col items-stretch gap-4 border-t border-border">
                <p className="text-sm text-muted-foreground">
                  Selamanya gratis — tanpa perpanjangan apa pun
                </p>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Total biaya
                  </p>
                  <p className="mt-1 text-3xl font-extrabold tracking-tight text-foreground">
                    Rp 0
                  </p>
                </div>
                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => setView("app")}
                >
                  Mulai gratis sekarang
                  <ArrowRight className="size-4" />
                </Button>
              </CardFooter>
            </Card>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
