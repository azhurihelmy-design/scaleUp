"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Store,
  Package,
  Calculator,
  Boxes,
  Wallet,
  FileBarChart2,
  Leaf,
  ArrowLeft,
  LayoutGrid,
  Download,
  History,
  Users,
  Armchair,
  ShoppingCart,
  Settings,
  Bell,
  Moon,
  Sun,
  LogOut,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useAppStore, type AppModule } from "@/lib/store";
import { useInstallApp } from "@/components/pwa/use-install";
import { IosInstallDialog, InstallAppButton } from "@/components/pwa/install-button";
import { useCurrentUser } from "@/lib/auth-client";
import { useDashboard } from "@/lib/api";
import { DashboardModule } from "@/components/app/dashboard";
import { KasirModule } from "@/components/app/kasir";
import { ProdukModule } from "@/components/app/produk";
import { HppModule } from "@/components/app/hpp-calculator";
import { StokModule } from "@/components/app/stok";
import { CashflowModule } from "@/components/app/cashflow";
import { LaporanModule } from "@/components/app/laporan";
import { RiwayatModule } from "@/components/app/riwayat";
import { PelangganModule } from "@/components/app/pelanggan";
import { MejaModule } from "@/components/app/meja";
import { PembelianModule } from "@/components/app/pembelian";
import { PengaturanModule } from "@/components/app/pengaturan";

const NAV_ITEMS: {
  id: AppModule;
  label: string;
  short: string;
  icon: React.ElementType;
  desc: string;
}[] = [
  { id: "dashboard", label: "Dashboard", short: "Beranda", icon: LayoutDashboard, desc: "Ringkasan bisnis hari ini" },
  { id: "kasir", label: "Kasir (POS)", short: "Kasir", icon: Store, desc: "Transaksi & cetak struk" },
  { id: "stok", label: "Stok Bahan", short: "Stok", icon: Boxes, desc: "Bahan baku & pergerakan stok" },
  { id: "cashflow", label: "Cashflow", short: "Kas", icon: Wallet, desc: "Uang masuk & keluar" },
];

const MORE_ITEMS: { id: AppModule; label: string; desc: string; icon: React.ElementType }[] = [
  { id: "riwayat", label: "Riwayat Transaksi", desc: "Cari & filter semua transaksi", icon: History },
  { id: "pelanggan", label: "Pelanggan", desc: "Database pelanggan & poin loyalitas", icon: Users },
  { id: "meja", label: "Meja", desc: "Manajemen meja dine-in", icon: Armchair },
  { id: "produk", label: "Produk & Resep", desc: "Kelola produk dan komposisi HPP", icon: Package },
  { id: "hpp", label: "Kalkulator HPP", desc: "Hitung HPP + saran harga jual AI", icon: Calculator },
  { id: "laporan", label: "Laba Rugi", desc: "Laporan keuangan bisnis", icon: FileBarChart2 },
  { id: "pembelian", label: "Pembelian", desc: "Supplier & pembelian bahan", icon: ShoppingCart },
  { id: "pengaturan", label: "Pengaturan", desc: "Pajak, pengguna, voucher, backup", icon: Settings },
];

function NavList({ current, onSelect }: { current: AppModule; onSelect: (m: AppModule) => void }) {
  return (
    <nav
      className="flex max-h-[calc(100vh-11rem)] flex-col gap-1 overflow-y-auto px-3 pb-2 thin-scroll"
      aria-label="Navigasi modul aplikasi"
    >
      {[...NAV_ITEMS, ...MORE_ITEMS].map((item) => {
        const Icon = item.icon;
        const active = current === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-left",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function BrandHeader({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex items-center gap-2.5 px-5 py-5">
      <img src="/logo.svg" alt="Logo ScaleUP" className="h-9 w-9 rounded-lg" />
      <div className="min-w-0">
        <p className="truncate text-sm font-bold leading-tight">ScaleUP</p>
        <p className="truncate text-xs text-muted-foreground">Hitung cuan, scale up!</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="ml-auto h-8 w-8 text-muted-foreground"
        onClick={onBack}
        aria-label="Kembali ke halaman utama"
        title="Kembali ke halaman utama"
      >
        <ArrowLeft className="h-4 w-4" />
      </Button>
    </div>
  );
}

/** Toggle tema gelap/terang. */
function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 text-muted-foreground"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
      title={isDark ? "Mode terang" : "Mode gelap"}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

/** Lonceng notifikasi stok menipis. */
function LowStockBell({ onOpenStok }: { onOpenStok: () => void }) {
  const { data } = useDashboard();
  const [open, setOpen] = useState(false);
  const lowItems = data?.lowStockItems ?? [];
  const count = lowItems.length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-8 w-8 text-muted-foreground"
          aria-label={`Notifikasi stok menipis${count > 0 ? `, ${count} bahan` : ""}`}
          title="Stok menipis"
        >
          <Bell className="h-4 w-4" />
          {count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <div className="border-b px-3 py-2 text-sm font-semibold">
          Stok Menipis
          {count > 0 && (
            <Badge variant="destructive" className="ml-2 text-[10px]">
              {count}
            </Badge>
          )}
        </div>
        {count === 0 ? (
          <p className="px-3 py-4 text-sm text-muted-foreground">
            Semua bahan baku aman di atas stok minimum.
          </p>
        ) : (
          <div className="max-h-56 overflow-y-auto thin-scroll px-3 py-1">
            {lowItems.slice(0, 6).map((i) => (
              <div key={i.id} className="flex items-center justify-between gap-2 border-b py-2 last:border-b-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{i.name}</p>
                  <p className="text-xs text-muted-foreground">min {i.minStock} {i.unit}</p>
                </div>
                <Badge variant="destructive" className="shrink-0 text-[10px]">
                  {i.stock} {i.unit}
                </Badge>
              </div>
            ))}
          </div>
        )}
        {count > 0 && (
          <div className="border-t p-2">
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => {
                setOpen(false);
                onOpenStok();
              }}
            >
              Buka Stok Bahan
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Menu pengguna: identitas + keluar. */
function UserMenu() {
  const user = useCurrentUser();
  if (!user) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex max-w-44 items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-accent"
          aria-label="Menu pengguna"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 text-left">
            <span className="block truncate text-sm font-medium leading-tight">{user.name}</span>
            <span className="block text-[10px] uppercase tracking-wide text-muted-foreground">
              {user.role === "owner" ? "Pemilik" : "Kasir"}
            </span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          @{user.username}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => signOut({ redirect: false })}
          className="cursor-pointer"
        >
          <LogOut className="h-4 w-4" /> Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Bottom tab bar — navigasi utama gaya aplikasi ponsel */
function BottomNav({
  current,
  onSelect,
  onOpenMore,
  hasMoreActive,
}: {
  current: AppModule;
  onSelect: (m: AppModule) => void;
  onOpenMore: () => void;
  hasMoreActive: boolean;
}) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/90 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Navigasi utama ponsel"
    >
      <div className="grid h-16 grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = current === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground active:text-foreground"
              )}
              aria-current={active ? "page" : undefined}
            >
              <span
                className={cn(
                  "flex h-7 w-14 items-center justify-center rounded-full transition-colors",
                  active && "bg-primary/10"
                )}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
              </span>
              {item.short}
            </button>
          );
        })}
        <button
          onClick={onOpenMore}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
            hasMoreActive ? "text-primary" : "text-muted-foreground active:text-foreground"
          )}
          aria-haspopup="dialog"
        >
          <span
            className={cn(
              "flex h-7 w-14 items-center justify-center rounded-full transition-colors",
              hasMoreActive && "bg-primary/10"
            )}
          >
            <LayoutGrid className="h-5 w-5" strokeWidth={hasMoreActive ? 2.4 : 2} />
          </span>
          Lainnya
        </button>
      </div>
    </nav>
  );
}

export function AppShell() {
  const activeModule = useAppStore((s) => s.module);
  const setModule = useAppStore((s) => s.setModule);
  const setView = useAppStore((s) => s.setView);
  const [moreOpen, setMoreOpen] = useState(false);
  const [iosOpen, setIosOpen] = useState(false);
  const { canInstall, install, installed, isIos } = useInstallApp();
  const user = useCurrentUser();
  const [loggingOut, setLoggingOut] = useState(false);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: false },
        },
      })
  );

  const allItems = [...NAV_ITEMS, ...MORE_ITEMS];
  const current = allItems.find((n) => n.id === activeModule) ?? allItems[0];
  const hasMoreActive = MORE_ITEMS.some((m) => m.id === activeModule);

  const selectModule = (m: AppModule) => {
    setModule(m);
    setMoreOpen(false);
    window.scrollTo({ top: 0 });
  };

  const backToLanding = () => {
    setView("landing");
    setMoreOpen(false);
    window.scrollTo({ top: 0 });
  };

  const handleInstall = async () => {
    const outcome = await install();
    if (outcome === "unavailable" && isIos) setIosOpen(true);
  };

  const handleLogout = () => {
    setLoggingOut(true);
    signOut({ redirect: false }).finally(() => setLoggingOut(false));
  };

  const renderModule = () => {
    switch (activeModule) {
      case "dashboard":
        return <DashboardModule />;
      case "kasir":
        return <KasirModule />;
      case "produk":
        return <ProdukModule />;
      case "hpp":
        return <HppModule />;
      case "stok":
        return <StokModule />;
      case "cashflow":
        return <CashflowModule />;
      case "laporan":
        return <LaporanModule />;
      case "riwayat":
        return <RiwayatModule />;
      case "pelanggan":
        return <PelangganModule />;
      case "meja":
        return <MejaModule />;
      case "pembelian":
        return <PembelianModule />;
      case "pengaturan":
        return <PengaturanModule />;
      default:
        return <DashboardModule />;
    }
  };

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen w-full">
        {/* Sidebar desktop */}
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-sidebar md:flex">
          <BrandHeader onBack={() => setView("landing")} />
          <NavList current={activeModule} onSelect={selectModule} />
          <div className="mt-auto p-4">
            <div className="rounded-xl bg-accent p-3 text-xs text-accent-foreground">
              <p className="flex items-center gap-1.5 font-semibold">
                <Leaf className="h-3.5 w-3.5" /> Mode ScaleUP
              </p>
              <p className="mt-1 leading-relaxed opacity-80">
                Semua angka sinkron otomatis. Fokus jualan, laporan urusan aplikasi.
              </p>
            </div>
          </div>
        </aside>

        {/* Content area */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
          {/* Topbar mobile */}
          <header className="sticky top-0 z-40 flex items-center gap-2 border-b bg-background/95 px-4 py-3 backdrop-blur supports-backdrop-filter:bg-background/80 md:hidden">
            <img src="/logo.svg" alt="Logo ScaleUP" className="h-8 w-8 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold leading-tight">{current.label}</p>
              <p className="truncate text-xs text-muted-foreground">{current.desc}</p>
            </div>
            <LowStockBell onOpenStok={() => selectModule("stok")} />
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 text-muted-foreground"
              onClick={backToLanding}
              aria-label="Kembali ke halaman utama"
              title="Kembali ke halaman utama"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </header>

          {/* Header desktop */}
          <div className="hidden items-center justify-between border-b px-6 py-4 md:flex">
            <div>
              <h1 className="text-lg font-bold">{current.label}</h1>
              <p className="text-sm text-muted-foreground">{current.desc}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                Data real-time
              </div>
              <Separator orientation="vertical" className="h-6" />
              <LowStockBell onOpenStok={() => selectModule("stok")} />
              <ThemeToggle />
              <InstallAppButton
                variant="outline"
                size="sm"
                label="Install"
                className="hidden lg:inline-flex"
              />
              <UserMenu />
            </div>
          </div>

          <main className="flex-1 p-3 sm:p-4 md:p-6">{renderModule()}</main>

          <footer className="mt-auto border-t px-4 py-3 text-center text-xs text-muted-foreground md:px-6">
            ScaleUP — Hitung cuan, kelola bisnis, scale up.
          </footer>
        </div>

        {/* Bottom nav mobile */}
        <BottomNav
          current={activeModule}
          onSelect={selectModule}
          onOpenMore={() => setMoreOpen(true)}
          hasMoreActive={hasMoreActive}
        />

        {/* Sheet "Lainnya" mobile */}
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetContent side="bottom" className="rounded-t-2xl px-4 pb-6">
            <SheetTitle className="sr-only">Menu lainnya</SheetTitle>
            <SheetDescription className="sr-only">
              Pilih modul lain: riwayat, pelanggan, meja, produk, kalkulator HPP, laporan, pembelian, atau pengaturan
            </SheetDescription>
            <div className="mx-auto mt-1 mb-4 h-1 w-10 rounded-full bg-muted-foreground/30" aria-hidden />
            <div className="grid grid-cols-3 gap-3" role="menu" aria-label="Modul lainnya">
              {MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = current.id === item.id;
                return (
                  <button
                    key={item.id}
                    role="menuitem"
                    onClick={() => selectModule(item.id)}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition-colors active:scale-[0.98]",
                      active ? "border-primary bg-primary/5" : "hover:bg-accent"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-full",
                        active ? "bg-primary/10 text-primary" : "bg-accent text-accent-foreground"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-medium leading-tight">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <Separator className="my-4" />
            {canInstall && !installed && (
              <button
                onClick={handleInstall}
                className="flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-accent"
                role="menuitem"
              >
                <Download className="h-4 w-4" /> Install ke Ponsel
              </button>
            )}
            {user && (
              <div className="flex items-center justify-between rounded-xl bg-accent px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{user.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {user.role === "owner" ? "Pemilik" : "Kasir"} · @{user.username}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
                  role="menuitem"
                  aria-label="Keluar dari akun"
                >
                  {loggingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogOut className="h-4 w-4" />
                  )}
                  Keluar
                </button>
              </div>
            )}
            <button
              onClick={backToLanding}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              role="menuitem"
            >
              <ArrowLeft className="h-4 w-4" /> Kembali ke Halaman Utama
            </button>
          </SheetContent>
        </Sheet>

        <IosInstallDialog open={iosOpen} onOpenChange={setIosOpen} />
      </div>
    </QueryClientProvider>
  );
}
