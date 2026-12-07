"use client";

import {
  BarChart3,
  Calculator,
  ClipboardList,
  Clock,
  FileText,
  Layers,
  Megaphone,
  PiggyBank,
  ReceiptText,
  Settings2,
  ShoppingCart,
  Store,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import { FadeIn } from "@/components/landing/fade-in";
import { SectionHeading } from "@/components/landing/section-heading";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const TOOL_GROUPS = [
  {
    icon: PiggyBank,
    title: "Hitung untung",
    tools: [
      {
        icon: Calculator,
        name: "Kalkulator HPP AI",
        desc: "HPP otomatis & saran harga jual cerdas.",
      },
      {
        icon: BarChart3,
        name: "Rekap Penjualan",
        desc: "Analisa omzet, profit, & margin otomatis.",
      },
      {
        icon: FileText,
        name: "Laporan Keuangan",
        desc: "Laba rugi & neraca dalam sekali klik.",
      },
      {
        icon: Megaphone,
        name: "Marketing Insight",
        desc: "Analisa performa iklan & ROAS produk.",
      },
    ],
  },
  {
    icon: ShoppingCart,
    title: "Jualan & transaksi",
    tools: [
      {
        icon: Store,
        name: "Aplikasi Kasir (POS)",
        desc: "Kelola transaksi & cetak struk.",
      },
      {
        icon: ReceiptText,
        name: "Invoice Generator",
        desc: "Invoice rapi tanpa aplikasi tambahan.",
      },
      {
        icon: Clock,
        name: "Laporan Shift",
        desc: "Rekap penjualan per shift kasir.",
      },
      {
        icon: Users,
        name: "Mitra & Pelanggan",
        desc: "Data pelanggan & mitra di satu tempat.",
      },
    ],
  },
  {
    icon: Settings2,
    title: "Kelola operasional",
    tools: [
      {
        icon: ClipboardList,
        name: "Manajemen Stok & Resep",
        desc: "Stok bahan baku & produk realtime.",
      },
      {
        icon: Wallet,
        name: "Cashflow Bisnis",
        desc: "Pemasukan & pengeluaran terstruktur.",
      },
      {
        icon: UserCog,
        name: "Tim & Akun Kasir",
        desc: "Tambah karyawan dengan permission.",
      },
      {
        icon: Layers,
        name: "Multi Worksheet",
        desc: "Pisahkan data per cabang, klien, atau brand.",
      },
    ],
  },
] as const;

export function ToolsGrid() {
  return (
    <section id="fitur" className="scroll-mt-24 py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeading
            title="12+ tools bisnis, cukup satu akun."
            subtitle="Daripada bayar 5-6 aplikasi terpisah tiap bulan, pakai satu platform gratis yang mencakup semua kebutuhan bisnis Anda."
          />
        </FadeIn>
        <FadeIn delay={0.1}>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {TOOL_GROUPS.map((group) => (
              <Card key={group.title} className="card-hover">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                      <group.icon className="size-5 text-primary" />
                    </span>
                    <CardTitle className="text-base">{group.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-4">
                    {group.tools.map((tool) => (
                      <li key={tool.name} className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60">
                          <tool.icon className="size-4 text-primary" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {tool.name}
                          </p>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {tool.desc}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
