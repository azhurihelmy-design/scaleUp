"use client";

import {
  ArrowDown,
  Check,
  Gift,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { FadeIn } from "@/components/landing/fade-in";
import { SectionHeading } from "@/components/landing/section-heading";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface TabBullet {
  title: string;
  desc: string;
  bullets: readonly string[];
}

const TAB_CONTENT: Record<string, TabBullet> = {
  mode: {
    title: "Tiga mode, satu kalkulator",
    desc: "Produksi massal (batch) atau per satuan? Tersedia 3 mode bisnis dengan perhitungan HPP yang menyesuaikan cara bisnis Anda berjalan.",
    bullets: [
      "Mode per satuan, batch produksi, dan konveksi",
      "Biaya overhead otomatis menyesuaikan tiap mode",
    ],
  },
  ai: {
    title: "Harga jual mantap, bukan terkaan",
    desc: "Setelah HPP terhitung, AI memberi 3 tingkatan saran harga jual (Kompetitif, Standar, Premium) lengkap dengan estimasi profit & margin.",
    bullets: [
      "3 tingkatan harga: Kompetitif, Standar, Premium",
      "Estimasi profit & margin untuk tiap skenario",
    ],
  },
  bundling: {
    title: "Naikkan nilai per transaksi",
    desc: "Punya beberapa produk? AI bantu menyusun harga paket bundling untuk menaikkan nilai transaksi rata-rata (AOV).",
    bullets: [
      "Kombinasi produk disusun dari data penjualan",
      "Diskon bundling tetap menjaga margin aman",
    ],
  },
  turunan: {
    title: "Satu bahan, banyak produk",
    desc: "Satu bahan baku diolah jadi beberapa produk berbeda? HPP tiap produk turunan tetap terhitung akurat.",
    bullets: [
      "Satu bahan baku diolah jadi banyak produk",
      "Stok bahan terpotong otomatis per resep",
    ],
  },
};

const AI_PRICE_TIERS = [
  {
    name: "Kompetitif",
    hint: "Margin 29% · cepat laku",
    price: "Rp 12.500",
    highlight: false,
  },
  {
    name: "Standar",
    hint: "Margin 42% · seimbang",
    price: "Rp 15.000",
    highlight: true,
  },
  {
    name: "Premium",
    hint: "Margin 53% · positioning atas",
    price: "Rp 18.500",
    highlight: false,
  },
] as const;

const DERIVED_PRODUCTS = [
  { name: "Sate Ayam", hpp: "Rp 6.200 / porsi" },
  { name: "Ayam Geprek", hpp: "Rp 7.800 / porsi" },
  { name: "Nugget Ayam", hpp: "Rp 5.400 / 100gr" },
] as const;

function TabCopy({ id }: { id: string }) {
  const content = TAB_CONTENT[id];
  return (
    <div>
      <h3 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
        {content.title}
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
        {content.desc}
      </p>
      <ul className="mt-5 space-y-2.5">
        {content.bullets.map((bullet) => (
          <li key={bullet} className="flex items-start gap-2.5 text-sm">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" />
            <span className="text-foreground">{bullet}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ModeIllustration() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Mode bisnis
      </p>
      <div className="mt-4 space-y-3">
        <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-primary bg-accent px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-foreground">Per satuan</p>
            <p className="text-xs text-muted-foreground">
              HPP dihitung per pcs / porsi
            </p>
          </div>
          <Check className="size-4 shrink-0 text-primary" />
        </div>
        <div className="rounded-xl border border-border px-4 py-3">
          <p className="text-sm font-semibold text-foreground">
            Batch / produksi massal
          </p>
          <p className="text-xs text-muted-foreground">
            Biaya dibagi rata per jumlah produksi
          </p>
        </div>
        <div className="rounded-xl border border-border px-4 py-3">
          <p className="text-sm font-semibold text-foreground">
            Konveksi / custom order
          </p>
          <p className="text-xs text-muted-foreground">
            HPP dinamis mengikuti tiap pesanan
          </p>
        </div>
      </div>
    </div>
  );
}

function AiIllustration() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-primary" />
        <p className="text-sm font-semibold text-foreground">
          Saran harga jual dari AI
        </p>
      </div>
      <div className="mt-4 space-y-3">
        {AI_PRICE_TIERS.map((tier) => (
          <div
            key={tier.name}
            className={
              tier.highlight
                ? "flex items-center justify-between gap-3 rounded-xl border-2 border-primary bg-accent px-4 py-3"
                : "flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
            }
          >
            <div>
              <p className="text-sm font-semibold text-foreground">
                {tier.name}
              </p>
              <p className="text-xs text-muted-foreground">{tier.hint}</p>
            </div>
            <div className="text-right">
              <p
                className={
                  tier.highlight
                    ? "font-mono text-sm font-bold text-primary"
                    : "font-mono text-sm font-semibold text-foreground"
                }
              >
                {tier.price}
              </p>
              {tier.highlight ? (
                <p className="text-[10px] font-semibold uppercase tracking-wide text-primary">
                  Rekomendasi
                </p>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BundlingIllustration() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Gift className="size-4 text-primary" />
        <p className="text-sm font-semibold text-foreground">Paket bundling</p>
      </div>
      <div className="mt-4 rounded-xl border border-border px-4 py-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Paket Hemat
        </p>
        <p className="mt-1 text-sm font-semibold text-foreground">
          Kopi Susu Aren + Butter Croissant
        </p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="font-mono text-lg font-bold text-primary">Rp 25.000</p>
          <Badge variant="secondary">Hemat Rp 3.000</Badge>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-xl bg-accent px-4 py-3">
        <TrendingUp className="size-4 shrink-0 text-primary" />
        <p className="text-xs text-accent-foreground">
          Estimasi nilai transaksi rata-rata naik 23%
        </p>
      </div>
    </div>
  );
}

function DerivedIllustration() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="rounded-xl border-2 border-primary bg-accent px-4 py-3">
        <p className="text-sm font-semibold text-foreground">1 kg Ayam Fillet</p>
        <p className="text-xs text-muted-foreground">HPP Rp 28.000 / kg</p>
      </div>
      <ArrowDown className="mx-auto my-2 size-4 text-muted-foreground" />
      <div className="space-y-3">
        {DERIVED_PRODUCTS.map((product) => (
          <div
            key={product.name}
            className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
          >
            <p className="text-sm font-semibold text-foreground">
              {product.name}
            </p>
            <p className="shrink-0 font-mono text-xs text-muted-foreground">
              {product.hpp}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HppHighlight() {
  return (
    <section className="bg-muted/40 py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeading
            title="Fitur andalan: Kalkulator HPP + AI."
            subtitle="Fitur yang paling banyak dipakai dan dicari pengguna kami. Hitung HPP unlimited, lalu biarkan AI bantu tentukan harga jual yang bikin cuan."
          />
        </FadeIn>
        <FadeIn delay={0.1}>
          <Tabs defaultValue="mode" className="mt-12">
            <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:flex">
              <TabsTrigger
                value="mode"
                className="h-auto min-h-9 w-full whitespace-normal px-2 py-1.5 text-center text-xs leading-tight sm:w-auto sm:flex-1 sm:text-sm"
              >
                Pilih mode bisnis
              </TabsTrigger>
              <TabsTrigger
                value="ai"
                className="h-auto min-h-9 w-full whitespace-normal px-2 py-1.5 text-center text-xs leading-tight sm:w-auto sm:flex-1 sm:text-sm"
              >
                Rekomendasi harga jual AI
              </TabsTrigger>
              <TabsTrigger
                value="bundling"
                className="h-auto min-h-9 w-full whitespace-normal px-2 py-1.5 text-center text-xs leading-tight sm:w-auto sm:flex-1 sm:text-sm"
              >
                Paket bundling
              </TabsTrigger>
              <TabsTrigger
                value="turunan"
                className="h-auto min-h-9 w-full whitespace-normal px-2 py-1.5 text-center text-xs leading-tight sm:w-auto sm:flex-1 sm:text-sm"
              >
                Produk turunan
              </TabsTrigger>
            </TabsList>

            <TabsContent value="mode" className="mt-8">
              <div className="grid items-center gap-8 md:grid-cols-2">
                <TabCopy id="mode" />
                <ModeIllustration />
              </div>
            </TabsContent>
            <TabsContent value="ai" className="mt-8">
              <div className="grid items-center gap-8 md:grid-cols-2">
                <TabCopy id="ai" />
                <AiIllustration />
              </div>
            </TabsContent>
            <TabsContent value="bundling" className="mt-8">
              <div className="grid items-center gap-8 md:grid-cols-2">
                <TabCopy id="bundling" />
                <BundlingIllustration />
              </div>
            </TabsContent>
            <TabsContent value="turunan" className="mt-8">
              <div className="grid items-center gap-8 md:grid-cols-2">
                <TabCopy id="turunan" />
                <DerivedIllustration />
              </div>
            </TabsContent>
          </Tabs>
        </FadeIn>
      </div>
    </section>
  );
}
