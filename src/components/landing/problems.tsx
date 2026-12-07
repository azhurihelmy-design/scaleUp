"use client";

import { Calculator, FileWarning, PackageX, Tags } from "lucide-react";
import { FadeIn } from "@/components/landing/fade-in";
import { SectionHeading } from "@/components/landing/section-heading";
import { Card, CardContent } from "@/components/ui/card";

const PROBLEMS = [
  {
    icon: Calculator,
    title: "Salah hitung HPP",
    desc: "Biaya kecil seperti kemasan, stiker, dan listrik terlewat, lalu diam-diam menggerogoti profit.",
  },
  {
    icon: Tags,
    title: "Bingung harga jual",
    desc: "Kemahalan takut nggak laku, kemurahan malah rugi. Akhirnya cuma ikut-ikutan kompetitor.",
  },
  {
    icon: PackageX,
    title: "Stok cuma diingat-ingat",
    desc: "Stok baru ketahuan habis saat pembeli nanya. Modal nyangkut di barang yang nggak laku.",
  },
  {
    icon: FileWarning,
    title: "Laporan kacau",
    desc: "Catatan tercecer di Excel, buku, dan chat. Untung-rugi baru jelas akhir bulan, itu pun kalau sempat dihitung.",
  },
] as const;

export function Problems() {
  return (
    <section className="bg-muted/40 py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeading
            title="Kenapa untung sering menguap?"
            subtitle="Jualan ramai, tapi nggak tahu untungnya. Masalah ini sering baru disadari pebisnis produk fisik saat sudah terlambat."
          />
        </FadeIn>
        <FadeIn delay={0.1}>
          <div className="mx-auto mt-12 grid max-w-4xl gap-6 sm:grid-cols-2">
            {PROBLEMS.map((problem) => (
              <Card key={problem.title} className="card-hover">
                <CardContent className="px-6">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-accent">
                    <problem.icon className="size-5 text-primary" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-foreground">
                    {problem.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {problem.desc}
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
