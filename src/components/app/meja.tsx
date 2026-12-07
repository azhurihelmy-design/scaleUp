"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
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
  Armchair,
  Check,
  CircleCheck,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
  Users,
} from "lucide-react";
import { jfetch } from "@/lib/api";
import type { CafeTable } from "@/lib/types";
import { formatNumber } from "@/lib/format";
import { useIsOwner } from "@/lib/auth-client";
import { useToast } from "@/hooks/use-toast";

export function MejaModule() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const isOwner = useIsOwner();

  const { data, isLoading, isError, error } = useQuery<CafeTable[]>({
    queryKey: ["tables"],
    queryFn: () => jfetch<CafeTable[]>("/api/tables"),
  });

  // Normalisasi status menjadi "kosong" | "terisi"
  const tables = useMemo<CafeTable[]>(
    () =>
      (data ?? []).map((t) => ({
        ...t,
        status: t.status === "terisi" ? "terisi" : "kosong",
      })),
    [data]
  );

  const summary = useMemo(() => {
    const total = tables.length;
    const terisi = tables.filter((t) => t.status === "terisi").length;
    return { total, terisi, kosong: total - terisi };
  }, [tables]);

  // Form tambah / edit meja
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CafeTable | null>(null);
  const [name, setName] = useState("");
  const [seats, setSeats] = useState("4");
  const [deleteTarget, setDeleteTarget] = useState<CafeTable | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setSeats("4");
    setOpen(true);
  };

  const openEdit = (t: CafeTable) => {
    setEditing(t);
    setName(t.name);
    setSeats(String(t.seats));
    setOpen(true);
  };

  // Tandai meja selesai (semua pengguna boleh)
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "kosong" | "terisi" }) =>
      jfetch<{ table: CafeTable }>(`/api/tables/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries();
      toast({ title: `${res.table.name} dikosongkan`, description: "Meja siap menerima tamu baru." });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal memperbarui meja", description: e.message, variant: "destructive" }),
  });

  const save = useMutation({
    mutationFn: (input: { id?: string; name: string; seats: number }) =>
      input.id
        ? jfetch<{ table: CafeTable }>(`/api/tables/${input.id}`, {
            method: "PATCH",
            body: JSON.stringify({ name: input.name, seats: input.seats }),
          })
        : jfetch<{ table: CafeTable }>("/api/tables", {
            method: "POST",
            body: JSON.stringify({ name: input.name, seats: input.seats }),
          }),
    onSuccess: (res, vars) => {
      qc.invalidateQueries();
      setOpen(false);
      toast({
        title: vars.id ? "Meja diperbarui" : "Meja ditambahkan",
        description: `${res.table.name} · ${res.table.seats} kursi`,
      });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menyimpan", description: e.message, variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      jfetch<{ ok: boolean }>(`/api/tables/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries();
      toast({ title: "Meja dihapus" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menghapus", description: e.message, variant: "destructive" }),
  });

  const submit = () => {
    const n = name.trim();
    const s = Number(seats);
    if (!n) {
      toast({ title: "Nama meja wajib diisi", variant: "destructive" });
      return;
    }
    if (!Number.isInteger(s) || s < 1) {
      toast({
        title: "Jumlah kursi tidak valid",
        description: "Masukkan bilangan bulat minimal 1.",
        variant: "destructive",
      });
      return;
    }
    save.mutate({ id: editing?.id, name: n, seats: s });
  };

  return (
    <div className="space-y-4">
      {/* Tombol tambah (khusus pemilik) */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Status meja otomatis berubah saat dipakai transaksi dine-in di kasir.
        </p>
        {isOwner && (
          <Button onClick={openCreate} className="shrink-0">
            <Plus className="h-4 w-4" /> Tambah Meja
          </Button>
        )}
      </div>

      {/* Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Total Meja</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Armchair className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <p className="text-xl font-bold md:text-2xl">{formatNumber(summary.total)}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Seluruh meja dine-in</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Terisi</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-chart-2/10 text-chart-2">
              <Users className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <p className="text-xl font-bold text-chart-2 md:text-2xl">
                {formatNumber(summary.terisi)}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Sedang dipakai tamu</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-xs font-medium">Kosong</CardDescription>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-chart-1/10 text-chart-1">
              <CircleCheck className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <p className="text-xl font-bold text-chart-1 md:text-2xl">
                {formatNumber(summary.kosong)}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Siap menerima tamu</p>
          </CardContent>
        </Card>
      </div>

      {/* Daftar meja */}
      {isError ? (
        <Alert variant="destructive">
          <TriangleAlert className="h-4 w-4" />
          <AlertTitle>Gagal memuat</AlertTitle>
          <AlertDescription>{error?.message}</AlertDescription>
        </Alert>
      ) : isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="space-y-3 p-4">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-8 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : tables.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-center text-sm text-muted-foreground">
            Belum ada meja. Tambahkan meja untuk mode dine-in.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {tables.map((t) => (
            <Card key={t.id} className="card-hover">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{t.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <Users className="h-3.5 w-3.5" /> {t.seats} kursi
                    </p>
                  </div>
                  <Badge
                    variant={t.status === "terisi" ? "default" : "secondary"}
                    className="shrink-0 text-[10px]"
                  >
                    {t.status === "terisi" ? "Terisi" : "Kosong"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-2">
                  {t.status === "terisi" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 text-xs"
                      onClick={() => setStatus.mutate({ id: t.id, status: "kosong" })}
                      disabled={setStatus.isPending}
                    >
                      <Check className="h-3.5 w-3.5" /> Selesai
                    </Button>
                  ) : (
                    <span />
                  )}
                  {isOwner && (
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => openEdit(t)}
                        aria-label={`Edit ${t.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(t)}
                        aria-label={`Hapus ${t.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog tambah / edit meja */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Meja" : "Tambah Meja"}</DialogTitle>
            <DialogDescription>
              Meja dipakai kasir untuk transaksi dine-in dan pemantauan okupansi.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="table-name">Nama Meja</Label>
              <Input
                id="table-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Meja 1"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="table-seats">Jumlah Kursi</Label>
              <Input
                id="table-seats"
                type="number"
                min={1}
                inputMode="numeric"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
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

      {/* Konfirmasi hapus meja */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus meja {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Meja akan dihapus dari daftar dine-in. Riwayat transaksi yang pernah terhubung dengan
              meja ini tetap tersimpan.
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
