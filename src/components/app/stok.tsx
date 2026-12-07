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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  Pencil,
  Trash2,
  Boxes,
  PackagePlus,
  PackageMinus,
  History,
  TriangleAlert,
  ArrowDownToLine,
  ArrowUpFromLine,
  SlidersHorizontal,
} from "lucide-react";
import {
  useIngredients,
  useCreateIngredient,
  useUpdateIngredient,
  useDeleteIngredient,
  useRestockIngredient,
  useStockMovements,
} from "@/lib/api";
import type { Ingredient } from "@/lib/types";
import { formatRupiah, formatNumber, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface IngForm {
  name: string;
  unit: string;
  stock: string;
  minStock: string;
  costPerUnit: string;
}

const UNITS = ["gram", "ml", "pcs", "kg", "liter", "bungkus"];

function emptyIng(): IngForm {
  return { name: "", unit: "gram", stock: "0", minStock: "0", costPerUnit: "" };
}

export function StokModule() {
  const { data: ingredients, isLoading } = useIngredients();
  const { data: movements } = useStockMovements();
  const createIng = useCreateIngredient();
  const updateIng = useUpdateIngredient();
  const deleteIng = useDeleteIngredient();
  const restock = useRestockIngredient();
  const { toast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Ingredient | null>(null);
  const [form, setForm] = useState<IngForm>(emptyIng());
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null);

  const [restockOpen, setRestockOpen] = useState(false);
  const [restockTarget, setRestockTarget] = useState<Ingredient | null>(null);
  const [restockType, setRestockType] = useState<"in" | "out" | "adjust">("in");
  const [restockQty, setRestockQty] = useState("");
  const [restockNote, setRestockNote] = useState("");
  const [newCost, setNewCost] = useState("");

  const totalValue = useMemo(
    () => (ingredients ?? []).reduce((s, i) => s + i.stock * i.costPerUnit, 0),
    [ingredients]
  );
  const lowCount = useMemo(
    () => (ingredients ?? []).filter((i) => i.stock <= i.minStock).length,
    [ingredients]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(emptyIng());
    setFormOpen(true);
  };

  const openEdit = (i: Ingredient) => {
    setEditing(i);
    setForm({
      name: i.name,
      unit: i.unit,
      stock: String(i.stock),
      minStock: String(i.minStock),
      costPerUnit: String(i.costPerUnit),
    });
    setFormOpen(true);
  };

  const openRestock = (i: Ingredient) => {
    setRestockTarget(i);
    setRestockType("in");
    setRestockQty("");
    setRestockNote("");
    setNewCost("");
    setRestockOpen(true);
  };

  const submitForm = () => {
    if (!form.name.trim()) {
      toast({ title: "Nama bahan wajib diisi", variant: "destructive" });
      return;
    }
    if (editing) {
      updateIng.mutate(
        {
          id: editing.id,
          name: form.name.trim(),
          unit: form.unit,
          minStock: Number(form.minStock) || 0,
          costPerUnit: Number(form.costPerUnit) || 0,
        },
        {
          onSuccess: () => {
            setFormOpen(false);
            toast({ title: "Bahan baku diperbarui", description: form.name });
          },
          onError: (e) => toast({ title: "Gagal update", description: e.message, variant: "destructive" }),
        }
      );
    } else {
      createIng.mutate(
        {
          name: form.name.trim(),
          unit: form.unit,
          stock: Number(form.stock) || 0,
          minStock: Number(form.minStock) || 0,
          costPerUnit: Number(form.costPerUnit) || 0,
        },
        {
          onSuccess: () => {
            setFormOpen(false);
            toast({ title: "Bahan baku ditambahkan", description: form.name });
          },
          onError: (e) => toast({ title: "Gagal menambah", description: e.message, variant: "destructive" }),
        }
      );
    }
  };

  const submitRestock = () => {
    const qty = Number(restockQty);
    if (!restockTarget || !qty || qty <= 0) {
      toast({ title: "Isi jumlah dengan benar", variant: "destructive" });
      return;
    }
    restock.mutate(
      {
        id: restockTarget.id,
        type: restockType,
        quantity: qty,
        note: restockNote.trim() || undefined,
        newCostPerUnit: newCost ? Number(newCost) : undefined,
      },
      {
        onSuccess: () => {
          setRestockOpen(false);
          toast({ title: "Stok diperbarui", description: restockTarget.name });
        },
        onError: (e) => toast({ title: "Gagal update stok", description: e.message, variant: "destructive" }),
      }
    );
  };

  const stockLevel = (i: Ingredient) => {
    if (i.minStock <= 0) return 100;
    return Math.min(100, (i.stock / (i.minStock * 2)) * 100);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3 text-sm">
          <div className="rounded-lg border bg-card px-3 py-2">
            <p className="text-xs text-muted-foreground">Nilai stok</p>
            <p className="font-bold">{formatRupiah(totalValue)}</p>
          </div>
          <div className="rounded-lg border bg-card px-3 py-2">
            <p className="text-xs text-muted-foreground">Bahan menipis</p>
            <p className={cn("font-bold", lowCount > 0 ? "text-destructive" : "text-chart-1")}>
              {lowCount} bahan
            </p>
          </div>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Tambah Bahan Baku
        </Button>
      </div>

      <Tabs defaultValue="stok">
        <TabsList>
          <TabsTrigger value="stok" className="gap-1.5">
            <Boxes className="h-3.5 w-3.5" /> Daftar Stok
          </TabsTrigger>
          <TabsTrigger value="riwayat" className="gap-1.5">
            <History className="h-3.5 w-3.5" /> Riwayat Pergerakan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stok" className="mt-4">
          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-40 rounded-xl" />
              ))}
            </div>
          ) : (ingredients ?? []).length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                <Boxes className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Belum ada bahan baku. Tambahkan bahan dulu agar bisa hitung HPP.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {ingredients?.map((i) => {
                const low = i.stock <= i.minStock;
                return (
                  <Card key={i.id} className={cn("card-hover", low && "border-destructive/50")}>
                    <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">{i.name}</CardTitle>
                        <CardDescription>
                          {formatRupiah(i.costPerUnit)} / {i.unit}
                        </CardDescription>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1 px-2 text-xs"
                          onClick={() => openRestock(i)}
                          aria-label={`Update stok ${i.name}`}
                        >
                          <PackagePlus className="h-3.5 w-3.5" /> Stok
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openEdit(i)}
                          aria-label={`Edit ${i.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(i)}
                          aria-label={`Hapus ${i.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground">Stok saat ini</p>
                          <p className="text-xl font-bold">
                            {formatNumber(i.stock)}{" "}
                            <span className="text-sm font-normal text-muted-foreground">{i.unit}</span>
                          </p>
                        </div>
                        <Badge variant={low ? "destructive" : "secondary"} className="text-[10px]">
                          {low ? (
                            <span className="flex items-center gap-1">
                              <TriangleAlert className="h-3 w-3" /> Menipis
                            </span>
                          ) : (
                            "Aman"
                          )}
                        </Badge>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            low ? "bg-destructive" : "bg-primary"
                          )}
                          style={{ width: `${stockLevel(i)}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Batas minimum: {formatNumber(i.minStock)} {i.unit} · Nilai:{" "}
                        {formatRupiah(i.stock * i.costPerUnit, { compact: true })}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="riwayat" className="mt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">100 Pergerakan Terakhir</CardTitle>
              <CardDescription>Riwayat stok masuk, keluar, dan penyesuaian</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Mobile: compact list */}
              <div className="md:hidden">
                {(movements ?? []).map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-3 border-b py-2.5 last:border-b-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{m.ingredient?.name ?? "-"}</span>
                        <Badge
                          variant="secondary"
                          className={cn(
                            "gap-1 text-[10px]",
                            m.type === "in" && "bg-chart-1/10 text-chart-1",
                            m.type === "out" && "bg-destructive/10 text-destructive"
                          )}
                        >
                          {m.type === "in" ? (
                            <ArrowDownToLine className="h-3 w-3" />
                          ) : m.type === "out" ? (
                            <ArrowUpFromLine className="h-3 w-3" />
                          ) : (
                            <SlidersHorizontal className="h-3 w-3" />
                          )}
                          {m.type === "in" ? "Masuk" : m.type === "out" ? "Keluar" : "Penyesuaian"}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {formatDateTime(m.createdAt)}{m.note ? ` · ${m.note}` : ""}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold">{formatNumber(m.quantity)}</p>
                  </div>
                ))}
                {(movements ?? []).length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">Belum ada pergerakan stok.</p>
                )}
              </div>
              {/* Desktop: table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Waktu</TableHead>
                      <TableHead>Bahan</TableHead>
                      <TableHead>Jenis</TableHead>
                      <TableHead className="text-right">Jumlah</TableHead>
                      <TableHead className="hidden md:table-cell">Catatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(movements ?? []).map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          {formatDateTime(m.createdAt)}
                        </TableCell>
                        <TableCell className="font-medium">{m.ingredient?.name ?? "-"}</TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={cn(
                              "gap-1 text-[10px]",
                              m.type === "in" && "bg-chart-1/10 text-chart-1",
                              m.type === "out" && "bg-destructive/10 text-destructive"
                            )}
                          >
                            {m.type === "in" ? (
                              <ArrowDownToLine className="h-3 w-3" />
                            ) : m.type === "out" ? (
                              <ArrowUpFromLine className="h-3 w-3" />
                            ) : (
                              <SlidersHorizontal className="h-3 w-3" />
                            )}
                            {m.type === "in" ? "Masuk" : m.type === "out" ? "Keluar" : "Penyesuaian"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatNumber(m.quantity)}
                        </TableCell>
                        <TableCell className="hidden max-w-48 truncate text-muted-foreground md:table-cell">
                          {m.note ?? "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                    {(movements ?? []).length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground">
                          Belum ada pergerakan stok.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Form bahan baku */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Bahan Baku" : "Tambah Bahan Baku"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Nama, satuan, minimum stok, dan harga per satuan bisa diubah."
                : "Bahan baku menjadi dasar perhitungan HPP produk."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ing-name">Nama bahan</Label>
              <Input
                id="ing-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Susu UHT Full Cream"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Satuan</Label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Satuan bahan"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ing-cost">Harga per satuan (Rp)</Label>
                <Input
                  id="ing-cost"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.costPerUnit}
                  onChange={(e) => setForm((f) => ({ ...f, costPerUnit: e.target.value }))}
                  placeholder="16000"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ing-stock">Stok awal</Label>
                <Input
                  id="ing-stock"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                  disabled={!!editing}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ing-min">Batas minimum</Label>
                <Input
                  id="ing-min"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={form.minStock}
                  onChange={(e) => setForm((f) => ({ ...f, minStock: e.target.value }))}
                />
              </div>
            </div>
            {editing && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <PackageMinus className="h-3.5 w-3.5" /> Stok diubah lewat tombol &quot;Stok&quot; supaya
                tercatat di riwayat.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button onClick={submitForm} disabled={createIng.isPending || updateIng.isPending}>
              {createIng.isPending || updateIng.isPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restock dialog */}
      <Dialog open={restockOpen} onOpenChange={setRestockOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Stok — {restockTarget?.name}</DialogTitle>
            <DialogDescription>
              Stok sekarang: {formatNumber(restockTarget?.stock ?? 0)} {restockTarget?.unit}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "in", label: "Stok Masuk", icon: PackagePlus },
                  { id: "out", label: "Stok Keluar", icon: PackageMinus },
                  { id: "adjust", label: "Atur Ulang", icon: SlidersHorizontal },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setRestockType(t.id)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-lg border p-2.5 text-xs font-medium transition-colors",
                      restockType === t.id
                        ? "border-primary bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-accent"
                    )}
                    aria-pressed={restockType === t.id}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="restock-qty">
                {restockType === "adjust" ? "Stok baru menjadi" : "Jumlah"}
              </Label>
              <Input
                id="restock-qty"
                type="number"
                inputMode="decimal"
                min={0}
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
                placeholder={`Dalam ${restockTarget?.unit ?? "unit"}`}
              />
            </div>
            {restockType === "in" && (
              <div className="space-y-1.5">
                <Label htmlFor="restock-cost">Harga baru per satuan (opsional)</Label>
                <Input
                  id="restock-cost"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={newCost}
                  onChange={(e) => setNewCost(e.target.value)}
                  placeholder="Update harga beli terbaru"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="restock-note">Catatan</Label>
              <Input
                id="restock-note"
                value={restockNote}
                onChange={(e) => setRestockNote(e.target.value)}
                placeholder="Belanja ke pasar, gudang, dsb."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestockOpen(false)}>
              Batal
            </Button>
            <Button onClick={submitRestock} disabled={restock.isPending}>
              {restock.isPending ? "Menyimpan..." : "Simpan Pergerakan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus bahan baku?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.name} akan dihapus beserta riwayat stoknya. Resep yang memakai bahan ini juga
              ikut terhapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget) {
                  deleteIng.mutate(deleteTarget.id, {
                    onSuccess: () => toast({ title: "Bahan baku dihapus", description: deleteTarget.name }),
                    onError: (e) =>
                      toast({ title: "Gagal hapus", description: e.message, variant: "destructive" }),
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
