"use client";

import type { MouseEvent } from "react";
import { scrollToSection } from "@/components/landing/scroll";

const PRODUCT_LINKS = [
  { label: "Fitur", id: "fitur" },
  { label: "Harga", id: "harga" },
  { label: "FAQ", id: "faq" },
] as const;

const COMPANY_LINKS = [
  { label: "Tentang", href: "#" },
  { label: "Blog", href: "#" },
  { label: "Kontak", href: "#" },
] as const;

export function SiteFooter() {
  const handleAnchorClick = (
    event: MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    event.preventDefault();
    scrollToSection(id);
  };

  return (
    <footer className="mt-auto border-t border-border bg-muted/40">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1fr_auto_auto] md:gap-16">
          <div>
            <div className="flex items-center gap-2">
              <img src="/logo.svg" alt="Logo ScaleUP" className="w-8 h-8" />
              <span className="text-lg font-bold tracking-tight text-foreground">
                ScaleUP
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-primary">
              Hitung cuan, kelola bisnis, scale up!
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Aplikasi bisnis all-in-one untuk UMKM Indonesia: hitung HPP,
              jualan pakai kasir, kelola stok, catat cashflow, sampai laporan
              keuangan dalam satu akun.
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-foreground">Produk</p>
            <ul className="mt-4 space-y-2.5">
              {PRODUCT_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    onClick={(event) => handleAnchorClick(event, link.id)}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-foreground">Perusahaan</p>
            <ul className="mt-4 space-y-2.5">
              {COMPANY_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-border bg-background/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
            Disclaimer
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            ScaleUP adalah aplikasi untuk membantu mempermudah dan
            mengautomasi rekap, pengelolaan, serta analisa data bisnis. Hasil
            akhir seperti profitabilitas dan keberhasilan scaling tetap
            bergantung penuh pada strategi dan eksekusi bisnis Anda.
          </p>
        </div>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          © 2025 ScaleUP. Dibuat untuk UMKM Indonesia.
        </p>
      </div>
    </footer>
  );
}
