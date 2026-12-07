"use client";

import { useMemo, useState } from "react";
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
import { Label } from "@/components/ui/label";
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
  Banknote,
  Coins,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
  Users,
} from "lucide-react";
import { jfetch } from "@/lib/api";
import type { Customer } from "@/lib/types";
import { formatNumber, formatRupiah } from "@/lib/format";
import { useIsOwner } from "@/lib/auth-client";
import { useToast } from "@/hooks/use-toast";

// 1 poin loyalitas setara Rp 100
const POINT_VALUE = 100;

export function PelangganModule() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const isOwner = useIsOwner();

  const { data, isLoading, isError, error } = useQuery<Customer[]>({
    queryKey: ["customers"],
    queryFn: () => jfetch<Customer[]>("/api/customers"),
  });

  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const customers = data ?? [];

  // Filter pencarian dilakukan di client (nama atau telepon)
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const summary = useMemo(() => {
    const points = customers.reduce((acc, c) => acc + c.points, 0);
    return { total: customers.length, points, value: points * POINT_VALUE };
  }, [customers]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setPhone("");
    setOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setName(c.name);
    setPhone(c.phone);
    setOpen(true);
  };

  // Simpan (create atau update) — pesan error duplikat telepon muncul lewat toast
  const save = useMutation({
    mutationFn: (input: { id?: string; name: string; phone: string }) =>
      input.id
        ? jfetch<{ customer: Customer }>(`/api/customers/${input.id}`, {
            method: "PATCH",
            body: JSON.stringify({ name: input.name, phone: input.phone }),
          })
        : jfetch<{ customer: Customer }>("/api/customers", {
            method: "POST",
            body: JSON.stringify({ name: input.name, phone: input.phone }),
          }),
    onSuccess: (res, vars) => {
      qc.invalidateQueries();
      setOpen(false);
      toast({
        title: vars.id ? "Pelanggan diperbarui" : "Pelanggan terdaftar",
        description: `${res.customer.name} · ${res.customer.phone}`,
      });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menyimpan", description: e.message, variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      jfetch<{ ok: boolean }>(`/api/customers/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries();
      toast({ title: "Pelanggan dihapus" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menghapus", description: e.message, variant: "destructive" }),
  });

  const submit = () => {
    const n = name.trim();
    const p = phone.trim();
    if (!n) {
      toast({ title: "Nama wajib diisi", variant: "destructive" });
      return;
    }
    if (p.replace(/[^\d]/g, "").length < 6) {
      toast({
        title: "Nomor telepon tidak valid",
        description: "Masukkan minimal 6 digit angka.",
        variant: "destructive",
      });
      return;
    }
    save.mutate({ id: editing?.id, name: n, phone: p });
  };

  const actionButtons = (c: Customer) => (
    <div className="flex shrink-0 gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={() => openEdit(c)}
        aria-label={`Edit pelanggan ${c.name}`}
      >
        <Pencil className="h-3.5 w-3.5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 text-destructive hover:text-destructive"
        onClick={() => setDeleteTarget(c)}
        aria-label={`Hapus pelanggan ${c.name}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Pencarian + tombol tambah */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau telepon..."
            className="pl-9"
            aria-label="Cari pelanggan"
          />
        </div>
        <Button onClick={openCreate} className="flex-1 sm:flex-none">
          <Plus className="h-4 w-4" /> Tambah Pelanggan
        </Button>
      </div>

      {/* Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Total Pelanggan</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Users className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <p className="text-xl font-bold md:text-2xl">{formatNumber(summary.total)}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Terdaftar di program loyalitas</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Total Poin Beredar</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-chart-2/10 text-chart-2">
              <Coins className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-20" />
            ) : (
              <p className="text-xl font-bold md:text-2xl">{formatNumber(summary.points)}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Jumlah poin semua pelanggan</p>
          </CardContent>
        </Card>
        <Card className="card-hover border-primary/40">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Setara Rupiah</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-chart-1/10 text-chart-1">
              <Banknote className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <p className="text-xl font-bold text-chart-1 md:text-2xl">
                {formatRupiah(summary.value)}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">1 poin = potongan Rp 100</p>
          </CardContent>
        </Card>
      </div>

      {/* Daftar pelanggan */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Daftar Pelanggan</CardTitle>
          <CardDescription>
            {isError ? "" : `${formatNumber(filtered.length)} pelanggan ditampilkan`}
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
                        <Skeleton className="h-5 w-16" />
                      </div>
                      <Skeleton className="mt-2 h-3 w-2/3" />
                    </div>
                  ))}
                {!isLoading &&
                  filtered.map((c) => (
                    <div key={c.id} className="rounded-lg border p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium">{c.name}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            <Phone className="h-3 w-3" /> {c.phone}
                          </p>
                        </div>
                        {isOwner && actionButtons(c)}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="text-[10px]">
                          {formatNumber(c.points)} poin
                        </Badge>
                        <span className="text-sm font-semibold text-chart-1">
                          {formatRupiah(c.points * POINT_VALUE)}
                        </span>
                      </div>
                    </div>
                  ))}
                {!isLoading && customers.length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Belum ada pelanggan. Daftarkan lewat tombol Tambah atau langsung dari Kasir.
                  </p>
                )}
                {!isLoading && customers.length > 0 && filtered.length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Tidak ada pelanggan yang cocok dengan pencarian.
                  </p>
                )}
              </div>

              {/* Desktop: tabel */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama</TableHead>
                      <TableHead>Telepon</TableHead>
                      <TableHead>Poin</TableHead>
                      <TableHead>Nilai Poin</TableHead>
                      {isOwner && <TableHead className="w-24 text-right">Aksi</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading &&
                      [...Array(5)].map((_, i) => (
                        <TableRow key={i}>
                          <TableCell colSpan={isOwner ? 5 : 4}>
                            <Skeleton className="h-5 w-full" />
                          </TableCell>
                        </TableRow>
                      ))}
                    {!isLoading &&
                      filtered.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-medium">{c.name}</TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {c.phone}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[10px]">
                              {formatNumber(c.points)} poin
                            </Badge>
                          </TableCell>
                          <TableCell className="whitespace-nowrap font-semibold text-chart-1">
                            {formatRupiah(c.points * POINT_VALUE)}
                          </TableCell>
                          {isOwner && (
                            <TableCell>
                              <div className="flex justify-end">{actionButtons(c)}</div>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    {!isLoading && customers.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={isOwner ? 5 : 4}
                          className="py-6 text-center text-muted-foreground"
                        >
                          Belum ada pelanggan. Daftarkan lewat tombol Tambah atau langsung dari
                          Kasir.
                        </TableCell>
                      </TableRow>
                    )}
                    {!isLoading && customers.length > 0 && filtered.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={isOwner ? 5 : 4}
                          className="py-6 text-center text-muted-foreground"
                        >
                          Tidak ada pelanggan yang cocok dengan pencarian.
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

      {/* Dialog tambah / edit pelanggan */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Pelanggan" : "Tambah Pelanggan"}</DialogTitle>
            <DialogDescription>
              Pelanggan terdaftar bisa mengumpulkan poin loyalitas saat bertransaksi.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="customer-name">Nama</Label>
              <Input
                id="customer-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama pelanggan"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="customer-phone">Nomor Telepon</Label>
              <Input
                id="customer-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081234567890"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button onClick={submit} disabled={save.isPending}>
              {save.isPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Konfirmasi hapus pelanggan */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus pelanggan {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Poin yang tersimpan pada pelanggan ini akan hilang. Riwayat transaksi yang sudah ada
              tetap tersimpan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget) remove.mutate(deleteTarget.id);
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
