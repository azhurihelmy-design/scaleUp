"use client";

import type { MouseEvent } from "react";
import { useAppStore } from "@/lib/store";
import { scrollToSection } from "@/components/landing/scroll";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { label: "Fitur", id: "fitur" },
  { label: "Harga", id: "harga" },
  { label: "FAQ", id: "faq" },
] as const;

export function SiteHeader() {
  const setView = useAppStore((s) => s.setView);

  const handleAnchorClick = (
    event: MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    event.preventDefault();
    scrollToSection(id);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          onClick={(event) => handleAnchorClick(event, "top")}
          className="flex shrink-0 items-center gap-2"
        >
          <img src="/logo.svg" alt="Logo ScaleUP" className="w-8 h-8" />
          <span className="text-lg font-bold tracking-tight text-foreground">
            ScaleUP
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(event) => handleAnchorClick(event, item.id)}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <Button size="sm" onClick={() => setView("app")}>
          Masuk aplikasi
        </Button>
      </div>
    </header>
  );
}
