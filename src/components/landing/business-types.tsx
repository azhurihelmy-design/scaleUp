"use client";

import {
  Building2,
  CakeSlice,
  Coffee,
  Factory,
  Repeat,
  Scissors,
  Shirt,
  Snowflake,
  Sparkles,
  Store,
  Truck,
  UtensilsCrossed,
} from "lucide-react";
import { FadeIn } from "@/components/landing/fade-in";
import { SectionHeading } from "@/components/landing/section-heading";

const BUSINESS_TYPES = [
  { icon: UtensilsCrossed, label: "F&B / Kuliner" },
  { icon: Coffee, label: "Coffee Shop" },
  { icon: CakeSlice, label: "Bakery / Cake" },
  { icon: Snowflake, label: "Frozen Food" },
  { icon: Shirt, label: "Fashion" },
  { icon: Sparkles, label: "Skincare / Beauty" },
  { icon: Repeat, label: "Reseller" },
  { icon: Truck, label: "Dropshipper" },
  { icon: Scissors, label: "Craft & Handmade" },
  { icon: Store, label: "Toko Kelontong" },
  { icon: Factory, label: "Distributor" },
  { icon: Building2, label: "Multi Cabang" },
] as const;

export function BusinessTypes() {
  return (
    <section className="bg-muted/40 py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeading title="Cocok untuk berbagai jenis bisnis" />
        </FadeIn>
        <FadeIn delay={0.1}>
          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {BUSINESS_TYPES.map((type) => (
              <div
                key={type.label}
                className="card-hover flex items-center justify-center gap-2 rounded-full border border-border bg-card px-3 py-2.5 text-sm font-medium text-foreground"
              >
                <type.icon className="size-4 shrink-0 text-primary" />
                <span className="truncate">{type.label}</span>
              </div>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
