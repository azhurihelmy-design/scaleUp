"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Ban,
  Calculator,
  Landmark,
  ReceiptText,
  Search,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { jfetch } from "@/lib/api";
import type { Sale } from "@/lib/types";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatRupiah,
  formatTime,
} from "@/lib/format";
import { useIsOwner } from "@/lib/auth-client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

// 1 poin setara potongan Rp 100 (sesuai aturan loyalitas kasir)
const POINT_VALUE = 100;

const PERIODS = [
  { id: "today", days: 1, label: "Hari Ini" },
  { id: "7", days: 7, label: "7 Hari" },
  { id: "30", days: 30, label: "30 Hari" },
  { id: "all", days: 0, label: "Semua" },
] as const;

const METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  qris: "QRIS",
  transfer: "Transfer",
};

const CHANNEL_LABELS: Record<string, string> = {
  kasir: "Kasir",
  marketplace: "Marketplace",
};

function Row({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-medium", valueClass)}>{value}</span>
    </div>
  );
}

function itemSummary(sale: Sale): string {
  return sale.items
    .map((it) => `${it.productName} x${formatNumber(it.qty)}`)
    .join(", ");
}

export function RiwayatModule() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const isOwner = useIsOwner();

  // Filter state
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [method, setMethod] = useState("all");
  const [channel, setChannel] = useState("all");
  const [period, setPeriod] = useState<string>("today");

  // Debounce pencarian agar tidak request setiap ketikan
  useEffect(() => {
    const t = setTimeout(() => setQ(searchInput.trim()), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const activePeriod = PERIODS.find((p) => p.id === period) ?? PERIODS[0];
  const days = activePeriod.days > 0 ? activePeriod.days : undefined;

  const queryString = useMemo(() => {
    const sp = new URLSearchParams();
    if (days) sp.set("days", String(days));
    if (q) sp.set("q", q);
    if (method !== "all") sp.set("method", method);
    if (channel !== "all") sp.set("channel", channel);
    return sp.toString();
  }, [days, q, method, channel]);

  const { data, isLoading, isError, error } = useQuery<Sale[]>({
    queryKey: ["sales", { days: days ?? "all", q, method, channel }],
    queryFn: () => jfetch<Sale[]>(`/api/sales${queryString ? `?${queryString}` : ""}`),
  });

  // Ringkasan periode terpilih
  const summary = useMemo(() => {
    const sales = data ?? [];
    const omzet = sales.reduce((acc, s) => acc + s.total, 0);
    const taxService = sales.reduce((acc, s) => acc + (s.tax ?? 0) + (s.serviceCharge ?? 0), 0);
    return {
      count: sales.length,
      omzet,
      avg: sales.length ? omzet / sales.length : 0,
      taxService,
    };
  }, [data]);

  // Dialog detail & pembatalan
  const [selected, setSelected] = useState<Sale | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const detail = useMemo(
    () => (selected ? (data ?? []).find((s) => s.id === selected.id) ?? selected : null),
    [selected, data]
  );

  const cancelSale = useMutation({
    mutationFn: (id: string) =>
      jfetch<{ ok: boolean }>(`/api/sales/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries();
      setConfirmCancel(false);
      setSelected(null);
      toast({
        title: "Transaksi dibatalkan",
        description: "Stok bahan dikembalikan dan catatan kas penjualan dihapus.",
      });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal membatalkan", description: e.message, variant: "destructive" }),
  });

  const subtotal = detail
    ? detail.items.reduce((acc, it) => acc + it.price * it.qty, 0)
    : 0;

  const sales = data ?? [];

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="grid gap-2 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari invoice atau pelanggan..."
                className="pl-9"
                aria-label="Cari transaksi"
              />
            </div>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger aria-label="Filter metode pembayaran">
                <SelectValue placeholder="Metode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Metode</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="qris">QRIS</SelectItem>
                <SelectItem value="transfer">Transfer</SelectItem>
              </SelectContent>
            </Select>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger aria-label="Filter kanal penjualan">
                <SelectValue placeholder="Kanal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kanal</SelectItem>
                <SelectItem value="kasir">Kasir</SelectItem>
                <SelectItem value="marketplace">Marketplace</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 thin-scroll" role="group" aria-label="Pilih periode">
            {PERIODS.map((p) => (
              <Button
                key={p.id}
                variant={period === p.id ? "default" : "outline"}
                size="sm"
                className="shrink-0"
                onClick={() => setPeriod(p.id)}
                aria-pressed={period === p.id}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Jumlah Transaksi</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ReceiptText className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <p className="text-xl font-bold md:text-2xl">{formatNumber(summary.count)}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">{activePeriod.label}</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Total Omzet</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-chart-1/10 text-chart-1">
              <Wallet className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <p className="text-xl font-bold text-chart-1 md:text-2xl">{formatRupiah(summary.omzet)}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Termasuk pajak & layanan</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Rata-rata per Transaksi</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-chart-2/10 text-chart-2">
              <Calculator className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <p className="text-xl font-bold md:text-2xl">{formatRupiah(summary.avg)}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Omzet dibagi jumlah transaksi</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Pajak + Layanan</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-chart-3/10 text-chart-3">
              <Landmark className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <p className="text-xl font-bold md:text-2xl">{formatRupiah(summary.taxService)}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Total pajak & biaya layanan</p>
          </CardContent>
        </Card>
      </div>

      {/* Daftar transaksi */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Daftar Transaksi</CardTitle>
          <CardDescription>
            Ketuk transaksi untuk melihat detail lengkap
            {isError ? "" : ` · ${formatNumber(summary.count)} transaksi ditampilkan`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isError ? (
            <Alert variant="destructive">
              <TriangleAlert className="h-4 w-4" />
              <AlertTitle>Gagal memuat</AlertTitle>
              <AlertDescription>{error?.message}</AlertDescription>
            </Alert>
          ) : (
            <div className="max-h-96 overflow-y-auto thin-scroll">
              {/* Mobile: kartu */}
              <div className="space-y-3 md:hidden">
                {isLoading &&
                  [...Array(4)].map((_, i) => (
                    <div key={i} className="rounded-lg border p-4">
                      <div className="flex items-center justify-between gap-2">
                        <Skeleton className="h-5 w-28" />
                        <Skeleton className="h-5 w-20" />
                      </div>
                      <Skeleton className="mt-2 h-3 w-full" />
                      <Skeleton className="mt-2 h-3 w-2/3" />
                    </div>
                  ))}
                {!isLoading &&
                  sales.map((sale) => (
                    <button
                      key={sale.id}
                      type="button"
                      onClick={() => setSelected(sale)}
                      className="w-full rounded-lg border p-4 text-left transition-colors hover:bg-accent"
                      aria-label={`Detail transaksi ${sale.invoiceNo}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium">{sale.invoiceNo}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(sale.createdAt)} · {formatTime(sale.createdAt)}
                          </p>
                        </div>
                        <p className="whitespace-nowrap text-base font-bold">
                          {formatRupiah(sale.total)}
                        </p>
                      </div>
                      <p className="mt-2 line-clamp-1 text-xs text-muted-foreground">
                        {itemSummary(sale) || "-"}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {METHOD_LABELS[sale.paymentMethod] ?? sale.paymentMethod}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          {CHANNEL_LABELS[sale.channel] ?? sale.channel}
                        </Badge>
                        {sale.tableName && (
                          <Badge variant="secondary" className="text-[10px]">
                            {sale.tableName}
                          </Badge>
                        )}
                      </div>
                    </button>
                  ))}
                {!isLoading && sales.length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Belum ada transaksi pada filter ini.
                  </p>
                )}
              </div>

              {/* Desktop: tabel */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Waktu</TableHead>
                      <TableHead>Invoice</TableHead>
                      <TableHead>Pelanggan</TableHead>
                      <TableHead>Meja</TableHead>
                      <TableHead>Kasir</TableHead>
                      <TableHead>Metode</TableHead>
                      <TableHead>Kanal</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading &&
                      [...Array(5)].map((_, i) => (
                        <TableRow key={i}>
                          <TableCell colSpan={8}>
                            <Skeleton className="h-5 w-full" />
                          </TableCell>
                        </TableRow>
                      ))}
                    {!isLoading &&
                      sales.map((sale) => (
                        <TableRow
                          key={sale.id}
                          className="cursor-pointer"
                          onClick={() => setSelected(sale)}
                        >
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {formatDateTime(sale.createdAt)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap font-medium">
                            {sale.invoiceNo}
                          </TableCell>
                          <TableCell className="max-w-36 truncate">
                            {sale.customerName ?? "-"}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {sale.tableName ?? "-"}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {sale.userName ?? "-"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[10px]">
                              {METHOD_LABELS[sale.paymentMethod] ?? sale.paymentMethod}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px]">
                              {CHANNEL_LABELS[sale.channel] ?? sale.channel}
                            </Badge>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-right font-semibold">
                            {formatRupiah(sale.total)}
                          </TableCell>
                        </TableRow>
                      ))}
                    {!isLoading && sales.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="py-6 text-center text-muted-foreground">
                          Belum ada transaksi pada filter ini.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog detail transaksi */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto thin-scroll sm:max-w-lg">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>Detail Transaksi</DialogTitle>
                <DialogDescription>{detail.invoiceNo}</DialogDescription>
              </DialogHeader>

              {/* Info transaksi */}
              <div className="grid grid-cols-2 gap-3 rounded-lg border p-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Waktu</p>
                  <p className="font-medium">{formatDateTime(detail.createdAt)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Metode</p>
                  <p className="font-medium">
                    {METHOD_LABELS[detail.paymentMethod] ?? detail.paymentMethod}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Kanal</p>
                  <p className="font-medium">{CHANNEL_LABELS[detail.channel] ?? detail.channel}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Pelanggan</p>
                  <p className="font-medium">{detail.customerName ?? "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Meja</p>
                  <p className="font-medium">{detail.tableName ?? "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Kasir</p>
                  <p className="font-medium">{detail.userName ?? "-"}</p>
                </div>
              </div>

              {/* Item transaksi */}
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-center">Qty x Harga</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.items.map((it) => (
                      <TableRow key={it.id}>
                        <TableCell className="text-sm">{it.productName}</TableCell>
                        <TableCell className="whitespace-nowrap text-center text-sm text-muted-foreground">
                          {formatNumber(it.qty)} x {formatRupiah(it.price)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right text-sm font-medium">
                          {formatRupiah(it.price * it.qty)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Rincian pembayaran */}
              <div className="space-y-2 rounded-lg border p-4">
                <Row label="Subtotal" value={formatRupiah(subtotal)} />
                <Row
                  label="Diskon"
                  value={detail.discount ? `- ${formatRupiah(detail.discount)}` : "Rp 0"}
                />
                <Row
                  label={detail.voucherCode ? `Voucher (${detail.voucherCode})` : "Voucher"}
                  value={detail.voucherDiscount ? `- ${formatRupiah(detail.voucherDiscount)}` : "-"}
                />
                <Row
                  label={`Poin ditukar${
                    detail.redeemedPoints ? ` (${formatNumber(detail.redeemedPoints)} poin)` : ""
                  }`}
                  value={detail.redeemedPoints ? `- ${formatRupiah(detail.redeemedPoints * POINT_VALUE)}` : "-"}
                />
                <Row label="Pajak" value={formatRupiah(detail.tax ?? 0)} />
                <Row label="Biaya Layanan" value={formatRupiah(detail.serviceCharge ?? 0)} />
                <div className="flex items-center justify-between gap-4 border-t pt-2">
                  <span className="text-sm font-semibold">Total</span>
                  <span className="text-base font-bold">{formatRupiah(detail.total)}</span>
                </div>
                <Row label="HPP" value={formatRupiah(detail.cost)} />
                <Row
                  label="Laba"
                  value={formatRupiah(detail.profit)}
                  valueClass={detail.profit >= 0 ? "text-chart-1" : "text-destructive"}
                />
              </div>

              <DialogFooter className={cn(isOwner && "sm:justify-between")}>
                {isOwner && (
                  <Button
                    variant="outline"
                    className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setConfirmCancel(true)}
                    disabled={cancelSale.isPending}
                  >
                    <Ban className="h-4 w-4" /> Batalkan Transaksi
                  </Button>
                )}
                <Button variant="outline" onClick={() => setSelected(null)}>
                  Tutup
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Konfirmasi pembatalan transaksi */}
      <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan transaksi ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Stok bahan yang terpakai otomatis dikembalikan dan catatan kas penjualan dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Kembali</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={cancelSale.isPending}
              onClick={() => {
                if (detail) cancelSale.mutate(detail.id);
              }}
            >
              {cancelSale.isPending ? "Membatalkan..." : "Ya, Batalkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
