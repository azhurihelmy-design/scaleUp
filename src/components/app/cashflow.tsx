"use client";

import { useMemo, useState } from "react";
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
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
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
  Plus,
  Pencil,
  Wallet,
  ArrowDownCircle,
  ArrowUpCircle,
  Trash2,
  TriangleAlert,
  CalendarDays,
} from "lucide-react";
import { useCashflow, useCreateCashflow, useUpdateCashflow, useDeleteCashflow } from "@/lib/api";
import type { Cashflow } from "@/lib/types";
import { formatRupiah, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const PERIODS = [
  { days: 7, label: "7 hari" },
  { days: 30, label: "30 hari" },
  { days: 90, label: "90 hari" },
  { days: 0, label: "Semua" },
];

const INCOME_CATEGORIES = ["Penjualan", "Penjualan Lain", "Modal", "Refund Masuk", "Pendapatan Jasa"];
const EXPENSE_CATEGORIES = [
  "Bahan Baku",
  "Gaji Karyawan",
  "Sewa Tempat",
  "Listrik & Air",
  "Promosi & Iklan",
  "Peralatan",
  "Transportasi",
  "Kemasan",
  "Lainnya",
];

export function CashflowModule() {
  const [days, setDays] = useState(30);
  const { data, isLoading, isError, error } = useCashflow(days || undefined);
  const createCf = useCreateCashflow();
  const updateCf = useUpdateCashflow();
  const deleteCf = useDeleteCashflow();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Cashflow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Cashflow | null>(null);
  const [type, setType] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState("Bahan Baku");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");

  const summary = useMemo(() => {
    const income = (data ?? []).filter((c) => c.type === "income").reduce((s, c) => s + c.amount, 0);
    const expense = (data ?? []).filter((c) => c.type === "expense").reduce((s, c) => s + c.amount, 0);
    return { income, expense, net: income - expense };
  }, [data]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    (data ?? [])
      .filter((c) => c.type === "expense")
      .forEach((c) => map.set(c.category, (map.get(c.category) ?? 0) + c.amount));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [data]);

  const maxCat = Math.max(1, ...byCategory.map(([, v]) => v));

  const toDateInput = (iso: string) => {
    const d = new Date(iso);
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  };

  const openCreate = (t: "income" | "expense") => {
    setEditing(null);
    setType(t);
    setCategory(t === "income" ? "Penjualan Lain" : "Bahan Baku");
    setAmount("");
    setNote("");
    setDate("");
    setOpen(true);
  };

  const openEdit = (c: Cashflow) => {
    setEditing(c);
    setType(c.type);
    setCategory(c.category);
    setAmount(String(c.amount));
    setNote(c.note ?? "");
    setDate(toDateInput(c.date));
    setOpen(true);
  };

  const switchType = (t: "income" | "expense") => {
    setType(t);
    setCategory(t === "income" ? "Penjualan Lain" : "Bahan Baku");
  };

  const submit = () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      toast({ title: "Nominal harus lebih dari 0", variant: "destructive" });
      return;
    }
    const payload = {
      type,
      category,
      amount: amt,
      note: note.trim() || undefined,
      date: date ? new Date(date + "T12:00:00").toISOString() : undefined,
    };

    const onSuccess = () => {
      setOpen(false);
      toast({
        title: editing ? "Catatan diperbarui" : type === "income" ? "Pemasukan dicatat" : "Pengeluaran dicatat",
        description: `${category} — ${formatRupiah(amt)}`,
      });
    };
    const onError = (e: Error) =>
      toast({ title: "Gagal menyimpan", description: e.message, variant: "destructive" });

    if (editing) {
      updateCf.mutate({ id: editing.id, ...payload }, { onSuccess, onError });
    } else {
      createCf.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <div className="space-y-4">
      {/* Period + actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 thin-scroll">
          {PERIODS.map((p) => (
            <Button
              key={p.days}
              variant={days === p.days ? "default" : "outline"}
              size="sm"
              className="shrink-0"
              onClick={() => setDays(p.days)}
            >
              <CalendarDays className="h-3.5 w-3.5" /> {p.label}
            </Button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => openCreate("income")} className="flex-1 sm:flex-none">
            <ArrowDownCircle className="h-4 w-4 text-chart-1" /> Uang Masuk
          </Button>
          <Button variant="outline" onClick={() => openCreate("expense")} className="flex-1 sm:flex-none">
            <ArrowUpCircle className="h-4 w-4 text-destructive" /> Uang Keluar
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Uang Masuk</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-chart-1/10 text-chart-1">
              <ArrowDownCircle className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <p className="text-xl font-bold text-chart-1 md:text-2xl">
                {formatRupiah(summary.income)}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Termasuk penjualan kasir</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Uang Keluar</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <ArrowUpCircle className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <p className="text-xl font-bold text-destructive md:text-2xl">
                {formatRupiah(summary.expense)}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Biaya operasional & belanja</p>
          </CardContent>
        </Card>
        <Card className="card-hover border-primary/40">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Arus Kas Bersih</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Wallet className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <p
                className={cn(
                  "text-xl font-bold md:text-2xl",
                  summary.net >= 0 ? "text-primary" : "text-destructive"
                )}
              >
                {formatRupiah(summary.net)}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {days === 0 ? "Sepanjang waktu" : `${days} hari terakhir`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Expense by category */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Pengeluaran Terbesar</CardTitle>
          <CardDescription>6 kategori pengeluaran teratas pada periode ini</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : byCategory.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada pengeluaran tercatat.</p>
          ) : (
            byCategory.map(([cat, val]) => (
              <div key={cat} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{cat}</span>
                  <span className="text-muted-foreground">{formatRupiah(val)}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-destructive/60"
                    style={{ width: `${Math.round((val / maxCat) * 100)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Riwayat Arus Kas</CardTitle>
          <CardDescription>Semua catatan uang masuk dan keluar</CardDescription>
        </CardHeader>
        <CardContent>
          {isError ? (
            <Alert variant="destructive">
              <TriangleAlert className="h-4 w-4" />
              <AlertTitle>Gagal memuat</AlertTitle>
              <AlertDescription>{error?.message}</AlertDescription>
            </Alert>
          ) : (
            <>
              {/* Mobile: compact list */}
              <div className="md:hidden">
                {isLoading &&
                  [...Array(4)].map((_, i) => (
                    <div key={i} className="border-b py-2.5 last:border-b-0">
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ))}
                {!isLoading &&
                  (data ?? []).map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-3 border-b py-2.5 last:border-b-0">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="secondary"
                            className={cn(
                              "text-[10px]",
                              c.type === "income"
                                ? "bg-chart-1/10 text-chart-1"
                                : "bg-destructive/10 text-destructive"
                            )}
                          >
                            {c.type === "income" ? "Masuk" : "Keluar"}
                          </Badge>
                          <span className="truncate text-sm">{c.category}</span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {formatDate(c.date)}{c.note ? ` · ${c.note}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <p
                          className={cn(
                            "whitespace-nowrap text-sm font-semibold",
                            c.type === "income" ? "text-chart-1" : "text-destructive"
                          )}
                        >
                          {c.type === "income" ? "+" : "-"}
                          {formatRupiah(c.amount)}
                        </p>
                        {c.category !== "Penjualan" && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => openEdit(c)}
                              aria-label="Edit catatan"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive"
                              onClick={() => setDeleteTarget(c)}
                              aria-label="Hapus catatan"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                {!isLoading && (data ?? []).length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Belum ada catatan arus kas pada periode ini.
                  </p>
                )}
              </div>
              {/* Desktop: table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Kategori</TableHead>
                      <TableHead className="hidden md:table-cell">Catatan</TableHead>
                      <TableHead className="text-right">Nominal</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading &&
                      [...Array(5)].map((_, i) => (
                        <TableRow key={i}>
                          <TableCell colSpan={5}>
                            <Skeleton className="h-5 w-full" />
                          </TableCell>
                        </TableRow>
                      ))}
                    {!isLoading &&
                      (data ?? []).map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {formatDate(c.date)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="secondary"
                                className={cn(
                                  "text-[10px]",
                                  c.type === "income"
                                    ? "bg-chart-1/10 text-chart-1"
                                    : "bg-destructive/10 text-destructive"
                                )}
                              >
                                {c.type === "income" ? "Masuk" : "Keluar"}
                              </Badge>
                              <span className="text-sm">{c.category}</span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden max-w-52 truncate text-muted-foreground md:table-cell">
                            {c.note ?? "-"}
                          </TableCell>
                          <TableCell
                            className={cn(
                              "whitespace-nowrap text-right font-semibold",
                              c.type === "income" ? "text-chart-1" : "text-destructive"
                            )}
                          >
                            {c.type === "income" ? "+" : "-"}
                            {formatRupiah(c.amount)}
                          </TableCell>
                          <TableCell className="w-20">
                            {c.category !== "Penjualan" && (
                              <div className="flex justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => openEdit(c)}
                                  aria-label="Edit catatan"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-destructive hover:text-destructive"
                                  onClick={() => setDeleteTarget(c)}
                                  aria-label="Hapus catatan"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    {!isLoading && (data ?? []).length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground">
                          Belum ada catatan arus kas pada periode ini.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Create / edit dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Catatan" : type === "income" ? "Catat Uang Masuk" : "Catat Uang Keluar"}</DialogTitle>
            <DialogDescription>
              Penjualan lewat kasir otomatis tercatat. Fitur ini untuk catatan di luar kasir.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Jenis catatan</Label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "income", label: "Uang Masuk", icon: ArrowDownCircle },
                    { id: "expense", label: "Uang Keluar", icon: ArrowUpCircle },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => switchType(t.id)}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg border p-2.5 text-xs font-medium transition-colors",
                        type === t.id
                          ? t.id === "income"
                            ? "border-chart-1 bg-chart-1/10 text-chart-1"
                            : "border-destructive bg-destructive/10 text-destructive"
                          : "text-muted-foreground hover:bg-accent"
                      )}
                      aria-pressed={type === t.id}
                    >
                      <Icon className="h-4 w-4" /> {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <div className="flex flex-wrap gap-2">
                {(type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      category === c
                        ? "border-primary bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent"
                    )}
                    aria-pressed={category === c}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cf-amount">Nominal (Rp)</Label>
              <Input
                id="cf-amount"
                type="number"
                inputMode="numeric"
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="150000"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cf-date">Tanggal</Label>
              <Input
                id="cf-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cf-note">Catatan</Label>
              <Input
                id="cf-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Keterangan singkat"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button onClick={submit} disabled={createCf.isPending || updateCf.isPending}>
              {createCf.isPending || updateCf.isPending
                ? "Menyimpan..."
                : editing
                  ? "Simpan Perubahan"
                  : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus catatan arus kas?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.category} — {formatRupiah(deleteTarget?.amount ?? 0)} akan dihapus permanen
              dan ringkasan laba rugi ikut menyesuaikan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget) {
                  deleteCf.mutate(deleteTarget.id, {
                    onSuccess: () => toast({ title: "Catatan dihapus", description: deleteTarget.category }),
                    onError: (e) =>
                      toast({
                        title: "Gagal hapus",
                        description: e.message,
                        variant: "destructive",
                      }),
                  });
                }
                setDeleteTarget(null);
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
