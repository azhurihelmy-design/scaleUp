"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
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
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  FileBarChart2,
  Banknote,
  Layers,
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  TriangleAlert,
  Printer,
  CreditCard,
  RotateCcw,
} from "lucide-react";
import { useProfitLoss, useResetAllData } from "@/lib/api";
import { formatRupiah, formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const PERIODS = [
  { days: 7, label: "7 hari" },
  { days: 30, label: "30 hari" },
  { days: 90, label: "90 hari" },
];

function ReportRow({
  label,
  value,
  strong,
  negative,
  indent,
}: {
  label: string;
  value: string;
  strong?: boolean;
  negative?: boolean;
  indent?: boolean;
}) {
  return (
    <div className={cn("flex items-center justify-between py-1.5", indent && "pl-4")}>
      <span className={cn("text-sm", strong ? "font-bold" : "text-muted-foreground")}>{label}</span>
      <span
        className={cn(
          "font-semibold",
          strong && "text-base",
          negative ? "text-destructive" : strong ? "text-primary" : "text-foreground"
        )}
      >
        {value}
      </span>
    </div>
  );
}

/** Baris kecil perbandingan nilai periode ini vs periode sebelumnya. */
function PeriodDelta({
  current,
  prev,
  invert = false,
  days,
}: {
  current: number;
  prev: number | undefined;
  invert?: boolean;
  days: number;
}) {
  if (prev === undefined) return null;

  if (prev === 0 && current > 0) {
    return (
      <p
        className={cn(
          "mt-1 flex items-center gap-1 text-xs font-medium",
          invert ? "text-destructive" : "text-primary"
        )}
      >
        <TrendingUp className="h-3 w-3" /> Baru muncul periode ini
      </p>
    );
  }

  const pct = prev > 0 ? ((current - prev) / prev) * 100 : 0;
  const rose = pct > 0;
  const fell = pct < 0;
  const good = invert ? fell : rose;
  const tone = pct === 0 ? "text-muted-foreground" : good ? "text-primary" : "text-destructive";
  const Icon = fell ? TrendingDown : TrendingUp;

  return (
    <p className={cn("mt-1 flex items-center gap-1 text-xs font-medium", tone)}>
      <Icon className="h-3 w-3" />
      {formatPercent(Math.abs(pct))} vs {days} hari sebelumnya
    </p>
  );
}

export function LaporanModule() {
  const [period, setPeriod] = useState(30);
  const [resetOpen, setResetOpen] = useState(false);
  const { data, isLoading, isError, error } = useProfitLoss(period);
  const resetData = useResetAllData();
  const { toast } = useToast();

  const handleReset = () => {
    resetData.mutate(undefined, {
      onSuccess: () => {
        setResetOpen(false);
        toast({
          title: "Data dikosongkan",
          description: "Aplikasi kembali seperti baru. Selamat memulai!",
        });
      },
      onError: (e) => {
        toast({
          title: "Gagal mengosongkan data",
          description: e.message,
          variant: "destructive",
        });
      },
    });
  };

  if (isError) {
    return (
      <Alert variant="destructive">
        <TriangleAlert className="h-4 w-4" />
        <AlertTitle>Gagal memuat laporan</AlertTitle>
        <AlertDescription>{error?.message}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      {/* Period + print */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {PERIODS.map((p) => (
            <Button
              key={p.days}
              variant={period === p.days ? "default" : "outline"}
              size="sm"
              onClick={() => setPeriod(p.days)}
            >
              {p.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Cetak Laporan
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setResetOpen(true)}
            disabled={resetData.isPending}
          >
            <RotateCcw className="h-4 w-4" /> Mulai dari Nol
          </Button>
        </div>
      </div>

      {/* Konfirmasi reset semua data */}
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mulai dari nol?</AlertDialogTitle>
            <AlertDialogDescription>
              Seluruh data akan dihapus permanen: transaksi penjualan, catatan arus kas, riwayat
              stok, produk & resep, bahan baku, pelanggan & poin, meja, supplier & pembelian,
              serta voucher. Akun pengguna dan pengaturan pajak tetap dipertahankan. Tindakan ini
              tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetData.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={resetData.isPending}
              onClick={(e) => {
                e.preventDefault();
                handleReset();
              }}
            >
              {resetData.isPending ? "Mengosongkan…" : "Ya, kosongkan semua"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {isLoading || !data ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="card-hover">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription className="text-xs font-medium">Pendapatan</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Banknote className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold md:text-2xl">{formatRupiah(data.revenue)}</p>
                <PeriodDelta current={data.revenue} prev={data.previous?.revenue} days={period} />
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatNumber(data.transactionCount)} transaksi
                </p>
              </CardContent>
            </Card>
            <Card className="card-hover">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription className="text-xs font-medium">Total HPP</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-chart-3/10 text-chart-3">
                  <Layers className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold md:text-2xl">{formatRupiah(data.cogs)}</p>
                <PeriodDelta current={data.cogs} prev={data.previous?.cogs} invert days={period} />
                <p className="mt-1 text-xs text-muted-foreground">Biaya produksi terjual</p>
              </CardContent>
            </Card>
            <Card className="card-hover">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription className="text-xs font-medium">Pengeluaran</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                  <Wallet className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold text-destructive md:text-2xl">
                  {formatRupiah(data.totalExpenses)}
                </p>
                <PeriodDelta
                  current={data.totalExpenses}
                  prev={data.previous?.expenses}
                  invert
                  days={period}
                />
                <p className="mt-1 text-xs text-muted-foreground">Biaya operasional</p>
              </CardContent>
            </Card>
            <Card className={cn("card-hover", data.netProfit >= 0 ? "border-primary/40" : "border-destructive/40")}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription className="text-xs font-medium">Laba Bersih</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-chart-2/10 text-chart-2">
                  <PiggyBank className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p
                  className={cn(
                    "text-xl font-bold md:text-2xl",
                    data.netProfit >= 0 ? "text-primary" : "text-destructive"
                  )}
                >
                  {formatRupiah(data.netProfit)}
                </p>
                <PeriodDelta current={data.netProfit} prev={data.previous?.netProfit} days={period} />
                <p className="mt-1 text-xs text-muted-foreground">
                  Margin bersih {formatPercent(data.revenue > 0 ? (data.netProfit / data.revenue) * 100 : 0)}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {/* Profit/loss statement */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileBarChart2 className="h-4 w-4 text-primary" /> Laporan Laba Rugi
                </CardTitle>
                <CardDescription>{period} hari terakhir</CardDescription>
              </CardHeader>
              <CardContent>
                <ReportRow label="Pendapatan penjualan" value={formatRupiah(data.revenue)} />
                <ReportRow label="Harga pokok penjualan (HPP)" value={`(${formatRupiah(data.cogs)})`} indent negative />
                <Separator className="my-2" />
                <ReportRow
                  label="Laba kotor"
                  value={formatRupiah(data.grossProfit)}
                  strong
                />
                <p className="mb-2 pl-4 text-xs text-muted-foreground">
                  Margin kotor {formatPercent(data.avgMargin)}
                </p>
                {data.expenses.map((e) => (
                  <ReportRow
                    key={e.category}
                    label={e.category}
                    value={`(${formatRupiah(e.amount)})`}
                    indent
                    negative
                  />
                ))}
                <Separator className="my-2" />
                <ReportRow
                  label="Laba bersih"
                  value={formatRupiah(data.netProfit)}
                  strong
                  negative={data.netProfit < 0}
                />
              </CardContent>
            </Card>

            {/* Daily chart */}
            <Card className="lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-4 w-4 text-chart-2" /> Tren Harian
                </CardTitle>
                <CardDescription>Pendapatan, laba, dan pengeluaran per hari</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={data.dailySeries.map((d) => ({
                      date: new Date(d.date + "T00:00:00").toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                      }),
                      revenue: d.revenue,
                      profit: d.profit,
                      expense: d.expense,
                    }))}
                    margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
                  >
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
                        name === "revenue" ? "Pendapatan" : name === "profit" ? "Laba" : "Pengeluaran",
                      ]}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid var(--color-border)",
                        background: "var(--color-popover)",
                        fontSize: 12,
                      }}
                    />
                    <Legend
                      formatter={(v: string) =>
                        v === "revenue" ? "Pendapatan" : v === "profit" ? "Laba" : "Pengeluaran"
                      }
                    />
                    <Line type="monotone" dataKey="revenue" stroke="var(--color-chart-1)" strokeWidth={2} dot={false} name="revenue" />
                    <Line type="monotone" dataKey="profit" stroke="var(--color-chart-2)" strokeWidth={2} dot={false} name="profit" />
                    <Line type="monotone" dataKey="expense" stroke="var(--color-destructive)" strokeWidth={2} strokeDasharray="4 4" dot={false} name="expense" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Product breakdown */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Performa Produk</CardTitle>
                <CardDescription>Kontribusi tiap produk terhadap pendapatan</CardDescription>
              </CardHeader>
              <CardContent className="max-h-96 overflow-y-auto thin-scroll">
                {/* Mobile: compact list */}
                <div className="md:hidden">
                  {data.productBreakdown.map((p) => (
                    <div key={p.name} className="flex items-center justify-between gap-3 border-b py-2.5 last:border-b-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{p.emoji} {p.name}</p>
                        <p className="text-xs text-muted-foreground">{formatNumber(p.qty)}x terjual</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold">{formatRupiah(p.revenue)}</p>
                        <p className="text-xs font-medium text-chart-1">+{formatRupiah(p.profit)}</p>
                      </div>
                    </div>
                  ))}
                  {data.productBreakdown.length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">Belum ada data produk.</p>
                  )}
                </div>
                {/* Desktop: table */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Produk</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                        <TableHead className="text-right">Omzet</TableHead>
                        <TableHead className="text-right">Laba</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.productBreakdown.map((p) => (
                        <TableRow key={p.name}>
                          <TableCell className="max-w-40 truncate font-medium">
                            {p.emoji} {p.name}
                          </TableCell>
                          <TableCell className="text-right">{formatNumber(p.qty)}</TableCell>
                          <TableCell className="text-right">{formatRupiah(p.revenue)}</TableCell>
                          <TableCell className="text-right text-chart-1">{formatRupiah(p.profit)}</TableCell>
                        </TableRow>
                      ))}
                      {data.productBreakdown.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center text-muted-foreground">
                            Belum ada data produk.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* Payment breakdown */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CreditCard className="h-4 w-4 text-muted-foreground" /> Metode Pembayaran
                </CardTitle>
                <CardDescription>Sebaran cara pelanggan membayar</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.paymentBreakdown.map((p) => {
                  const pct = data.revenue > 0 ? (p.amount / data.revenue) * 100 : 0;
                  return (
                    <div key={p.method} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 font-medium capitalize">
                          {p.method}
                          <Badge variant="secondary" className="text-[10px]">
                            {p.count}x
                          </Badge>
                        </span>
                        <span className="text-muted-foreground">
                          {formatRupiah(p.amount)} · {formatPercent(pct, 0)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary/70" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
                {data.paymentBreakdown.length === 0 && (
                  <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

