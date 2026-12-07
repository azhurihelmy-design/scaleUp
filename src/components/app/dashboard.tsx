"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Banknote,
  TrendingUp,
  ReceiptText,
  Wallet,
  TriangleAlert,
  Trophy,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Ban,
  Sparkles,
  Loader2,
  CheckCircle2,
  Info,
} from "lucide-react";
import { useAiInsights, useDashboard, useDeleteSale } from "@/lib/api";
import type { AiInsightsResponse, Sale } from "@/lib/types";
import { useAppStore } from "@/lib/store";
import { formatRupiah, formatNumber, formatPercent, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

function insightVisual(type: "info" | "success" | "warning"): { Icon: React.ElementType; cls: string } {
  if (type === "warning") return { Icon: TriangleAlert, cls: "text-destructive" };
  if (type === "success") return { Icon: CheckCircle2, cls: "text-primary" };
  return { Icon: Info, cls: "text-muted-foreground" };
}

function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  positive,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ElementType;
  positive?: boolean;
}) {
  return (
    <Card className="card-hover">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardDescription className="text-xs font-medium">{title}</CardDescription>
        <div
          className={
            "flex h-8 w-8 items-center justify-center rounded-lg " +
            (positive === false ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary")
          }
        >
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-xl font-bold tracking-tight md:text-2xl">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
      </CardContent>
    </Card>
  );
}

export function DashboardModule() {
  const { data, isLoading, isError, error } = useDashboard();
  const deleteSale = useDeleteSale();
  const aiInsights = useAiInsights();
  const { toast } = useToast();
  const [voidTarget, setVoidTarget] = useState<Sale | null>(null);
  const [aiResult, setAiResult] = useState<AiInsightsResponse | null>(null);
  const setModule = useAppStore((s) => s.setModule);

  const runAiInsights = () => {
    aiInsights.mutate(undefined, {
      onSuccess: (res) => setAiResult(res),
      onError: (e) =>
        toast({
          title: "Gagal menjalankan analisis AI",
          description: e.message,
          variant: "destructive",
        }),
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-28" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-7 w-36" />
                <Skeleton className="mt-2 h-3 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Alert variant="destructive">
        <TriangleAlert className="h-4 w-4" />
        <AlertTitle>Gagal memuat dashboard</AlertTitle>
        <AlertDescription>{error?.message ?? "Coba muat ulang halaman."}</AlertDescription>
      </Alert>
    );
  }

  const chartData = data.dailyChart.map((d) => ({
    date: new Date(d.date + "T00:00:00").toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    }),
    omzet: d.omzet,
    profit: d.profit,
  }));

  const maxTop = Math.max(1, ...data.topProducts.map((p) => p.qty));

  return (
    <div className="space-y-6">
      {/* Banner peringatan stok */}
      {data.lowStockCount > 0 && (
        <Alert className="border-destructive/40 bg-destructive/5">
          <TriangleAlert className="h-4 w-4" />
          <AlertTitle className="text-sm font-semibold">
            {data.lowStockCount} bahan baku perlu restock
          </AlertTitle>
          <AlertDescription className="text-xs">
            <span>
              {data.lowStockItems
                .slice(0, 3)
                .map(
                  (i) =>
                    `${i.name}: ${formatNumber(i.stock)} ${i.unit} (min ${formatNumber(i.minStock)})`
                )
                .join(", ")}
              {data.lowStockItems.length > 3 ? ", dst." : ""}
            </span>
            <Button
              size="sm"
              variant="outline"
              className="h-8 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setModule("stok")}
            >
              Lihat Stok
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          title="Omzet Hari Ini"
          value={formatRupiah(data.todayOmzet)}
          sub="Total penjualan hari ini"
          icon={Banknote}
        />
        <StatCard
          title="Profit Hari Ini"
          value={formatRupiah(data.todayProfit)}
          sub={`Margin rata-rata ${formatPercent(data.avgMargin)}`}
          icon={TrendingUp}
          positive={data.todayProfit >= 0}
        />
        <StatCard
          title="Transaksi Hari Ini"
          value={formatNumber(data.todayTransactions)}
          sub="Jumlah struk terbit"
          icon={ReceiptText}
        />
        <StatCard
          title="Pengeluaran Bulan Ini"
          value={formatRupiah(data.monthExpenses)}
          sub={`Omzet bulan ini ${formatRupiah(data.monthOmzet, { compact: true })}`}
          icon={Wallet}
          positive={false}
        />
      </div>

      {/* Analisis AI + Perlu Restock */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className={cn(data.lowStockCount > 0 ? "lg:col-span-2" : "lg:col-span-3")}>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
            <div className="space-y-1.5">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-primary" /> Analisis AI Bisnis
              </CardTitle>
              <CardDescription>Insight otomatis dari data 30 hari terakhir</CardDescription>
            </div>
            <Button size="sm" onClick={runAiInsights} disabled={aiInsights.isPending}>
              {aiInsights.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Jalankan Analisis
            </Button>
          </CardHeader>
          <CardContent>
            {aiInsights.isPending && (
              <p className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Menganalisis data…
              </p>
            )}
            {!aiInsights.isPending && !aiResult && (
              <p className="py-2 text-sm text-muted-foreground">
                Tekan tombol Jalankan Analisis untuk melihat ringkasan kondisi bisnis, prioritas
                perbaikan, dan rekomendasi tindakan dari data 30 hari terakhir.
              </p>
            )}
            {!aiInsights.isPending && aiResult && (
              <div className="space-y-3">
                {aiResult.insights.slice(0, 5).map((ins, idx) => {
                  const { Icon, cls } = insightVisual(ins.type);
                  return (
                    <div key={idx} className="flex items-start gap-2.5">
                      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", cls)} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{ins.title}</p>
                        <p className="text-sm text-muted-foreground">{ins.message}</p>
                      </div>
                    </div>
                  );
                })}
                <p className="pt-1 text-xs text-muted-foreground">
                  Sumber: {aiResult.source === "fallback" ? "analisis aturan" : "AI"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {data.lowStockCount > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TriangleAlert className="h-4 w-4 text-destructive" /> Perlu Restock
              </CardTitle>
              <CardDescription>{data.lowStockCount} bahan baku di bawah batas minimum</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.lowStockItems.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{item.name}</span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <Badge variant="destructive">
                      {formatNumber(item.stock)} {item.unit}
                    </Badge>
                    <span className="text-xs text-muted-foreground">min {formatNumber(item.minStock)}</span>
                  </span>
                </div>
              ))}
              <Button size="sm" variant="outline" className="w-full" onClick={() => setModule("stok")}>
                Restock di Stok
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Chart + top products */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Tren Omzet & Profit 14 Hari</CardTitle>
            <CardDescription>Ringkasan penjualan harian dua minggu terakhir</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradOmzet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-chart-2)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="var(--color-chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={52}
                  tickFormatter={(v: number) => formatRupiah(v, { compact: true })}
                />
                <Tooltip
                  formatter={(value: number | string, name: string) => [
                    formatRupiah(Number(value)),
                    name === "omzet" ? "Omzet" : "Profit",
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--color-border)",
                    background: "var(--color-popover)",
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="omzet" stroke="var(--color-chart-1)" strokeWidth={2} fill="url(#gradOmzet)" name="omzet" />
                <Area type="monotone" dataKey="profit" stroke="var(--color-chart-2)" strokeWidth={2} fill="url(#gradProfit)" name="profit" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-4 w-4 text-chart-2" /> Produk Terlaris
            </CardTitle>
            <CardDescription>30 hari terakhir, berdasarkan qty terjual</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.topProducts.length === 0 && (
              <p className="text-sm text-muted-foreground">Belum ada penjualan.</p>
            )}
            {data.topProducts.map((p, idx) => (
              <div key={p.name} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium">
                    {idx + 1}. {p.emoji} {p.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatNumber(p.qty)}x
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary/70"
                    style={{ width: `${Math.round((p.qty / maxTop) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent sales */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4 text-muted-foreground" /> Transaksi Terbaru
          </CardTitle>
          <CardDescription>5 transaksi terakhir dari kasir</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Mobile: compact list */}
          <div className="md:hidden">
            {data.recentSales.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 border-b py-2.5 last:border-b-0">
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm font-medium">{s.invoiceNo}</p>
                  <p className="text-xs text-muted-foreground">{formatTime(s.createdAt)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatRupiah(s.total)}</p>
                    <p className={cn("text-xs font-medium", s.profit >= 0 ? "text-chart-1" : "text-destructive")}>
                      {s.profit >= 0 ? "+" : "-"}{formatRupiah(Math.abs(s.profit))}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={() => setVoidTarget(s)}
                    aria-label={`Batalkan transaksi ${s.invoiceNo}`}
                  >
                    <Ban className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
            {data.recentSales.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">Belum ada transaksi hari ini.</p>
            )}
          </div>
          {/* Desktop: table */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead className="hidden sm:table-cell">Waktu</TableHead>
                  <TableHead className="hidden md:table-cell">Metode</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Profit</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentSales.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs">{s.invoiceNo}</TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {formatTime(s.createdAt)}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="secondary" className="capitalize">
                        {s.paymentMethod}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatRupiah(s.total)}
                    </TableCell>
                    <TableCell
                      className={
                        "text-right font-medium " +
                        (s.profit >= 0 ? "text-chart-1" : "text-destructive")
                      }
                    >
                      <span className="inline-flex items-center gap-0.5">
                        {s.profit >= 0 ? (
                          <ArrowUpRight className="h-3 w-3" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3" />
                        )}
                        {formatRupiah(s.profit)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => setVoidTarget(s)}
                        aria-label={`Batalkan transaksi ${s.invoiceNo}`}
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {data.recentSales.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      Belum ada transaksi hari ini.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Void sale confirm */}
      <AlertDialog open={!!voidTarget} onOpenChange={(o) => !o && setVoidTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan transaksi ini?</AlertDialogTitle>
            <AlertDialogDescription>
              {voidTarget?.invoiceNo} ({formatRupiah(voidTarget?.total ?? 0)}) akan dihapus. Catatan kas
              dihapus dan stok bahan yang terpakai otomatis dikembalikan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (voidTarget) {
                  deleteSale.mutate(voidTarget.id, {
                    onSuccess: () =>
                      toast({ title: "Transaksi dibatalkan", description: voidTarget.invoiceNo }),
                    onError: (e) =>
                      toast({ title: "Gagal membatalkan", description: e.message, variant: "destructive" }),
                  });
                }
                setVoidTarget(null);
              }}
            >
              Ya, Batalkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
