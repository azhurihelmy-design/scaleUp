"use client";

import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { jfetch, useIngredients } from "@/lib/api";
import type { Purchase, Supplier } from "@/lib/types";
import { formatRupiah, formatNumber, formatDateTime } from "@/lib/format";
import { useIsOwner } from "@/lib/auth-client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Trash2,
  Pencil,
  ShoppingCart,
  Store,
  Phone,
  StickyNote,
  PackagePlus,
} from "lucide-react";

interface DraftItem {
  ingredientId: string;
  name: string;
  qty: number;
  unitCost: number;
}

interface PurchasePayload {
  supplierId?: string;
  supplierName?: string;
  note?: string;
  items: { ingredientId: string; qty: number; unitCost: number }[];
}

function emptySupplierForm() {
  return { name: "", phone: "", note: "" };
}

export function PembelianModule() {
  const qc = useQueryClient();
  const isOwner = useIsOwner();
  const { toast } = useToast();

  // ===== Data =====
  const { data: purchases, isLoading: purchasesLoading } = useQuery<Purchase[]>({
    queryKey: ["purchases"],
    queryFn: () => jfetch<Purchase[]>("/api/purchases"),
  });
  const { data: suppliers } = useQuery<Supplier[]>({
    queryKey: ["suppliers"],
    queryFn: () => jfetch<Supplier[]>("/api/suppliers"),
  });
  const { data: ingredients } = useIngredients();

  // ===== Ringkasan 30 hari =====
  const cutoff = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);
  const recent = useMemo(
    () => (purchases ?? []).filter((p) => new Date(p.createdAt).getTime() >= cutoff),
    [purchases, cutoff]
  );
  const total30 = useMemo(() => recent.reduce((sum, p) => sum + p.total, 0), [recent]);
  const count30 = recent.length;

  // ===== Dialog catat pembelian =====
  const [open, setOpen] = useState(false);
  const [supplierChoice, setSupplierChoice] = useState("none");
  const [supplierName, setSupplierName] = useState("");
  const [note, setNote] = useState("");
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);
  const [curIngredientId, setCurIngredientId] = useState("");
  const [curQty, setCurQty] = useState("");
  const [curCost, setCurCost] = useState("");

  // ===== Hapus pembelian =====
  const [deleteTarget, setDeleteTarget] = useState<Purchase | null>(null);

  // ===== Supplier form =====
  const [supplierOpen, setSupplierOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [supplierForm, setSupplierForm] = useState(emptySupplierForm());
  const [supplierDeleteTarget, setSupplierDeleteTarget] = useState<Supplier | null>(null);

  // ===== Mutasi =====
  const createPurchase = useMutation({
    mutationFn: (data: PurchasePayload) =>
      jfetch<{ purchase: Purchase }>("/api/purchases", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries();
      setOpen(false);
      resetPurchaseForm();
      toast({ title: "Pembelian dicatat — stok bertambah & kas tercatat" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal mencatat pembelian", description: e.message, variant: "destructive" }),
  });

  const deletePurchase = useMutation({
    mutationFn: (id: string) =>
      jfetch<{ ok: boolean }>(`/api/purchases/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries();
      toast({ title: "Pembelian dihapus", description: "Stok & catatan kas dikembalikan" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menghapus pembelian", description: e.message, variant: "destructive" }),
  });

  const createSupplier = useMutation({
    mutationFn: (data: { name: string; phone?: string; note?: string }) =>
      jfetch<{ supplier: Supplier }>("/api/suppliers", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["suppliers"] });
      setSupplierOpen(false);
      toast({ title: "Supplier ditambahkan", description: supplierForm.name });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menambah supplier", description: e.message, variant: "destructive" }),
  });

  const updateSupplier = useMutation({
    mutationFn: ({ id, ...data }: { id: string; name: string; phone?: string; note?: string }) =>
      jfetch<{ supplier: Supplier }>(`/api/suppliers/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["suppliers"] });
      setSupplierOpen(false);
      toast({ title: "Supplier diperbarui" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal memperbarui supplier", description: e.message, variant: "destructive" }),
  });

  const deleteSupplier = useMutation({
    mutationFn: (id: string) => jfetch<{ ok: boolean }>(`/api/suppliers/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["suppliers"] });
      toast({ title: "Supplier dihapus" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menghapus supplier", description: e.message, variant: "destructive" }),
  });

  // ===== Helper =====
  function resetPurchaseForm() {
    setSupplierChoice("none");
    setSupplierName("");
    setNote("");
    setDraftItems([]);
    setCurIngredientId("");
    setCurQty("");
    setCurCost("");
  }

  const draftTotal = useMemo(
    () => draftItems.reduce((sum, i) => sum + i.qty * i.unitCost, 0),
    [draftItems]
  );

  const addDraftItem = () => {
    const qty = Number(curQty);
    const unitCost = Number(curCost);
    if (!curIngredientId) {
      toast({ title: "Pilih bahan baku dulu", variant: "destructive" });
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      toast({ title: "Jumlah harus lebih dari 0", variant: "destructive" });
      return;
    }
    if (!Number.isFinite(unitCost) || unitCost < 0) {
      toast({ title: "Harga per satuan tidak valid", variant: "destructive" });
      return;
    }
    const name =
      (ingredients ?? []).find((i) => i.id === curIngredientId)?.name ?? curIngredientId;
    setDraftItems((prev) => [...prev, { ingredientId: curIngredientId, name, qty, unitCost }]);
    setCurIngredientId("");
    setCurQty("");
    setCurCost("");
  };

  const submitPurchase = () => {
    if (draftItems.length === 0) {
      toast({ title: "Tambahkan minimal satu item bahan", variant: "destructive" });
      return;
    }
    if (supplierChoice === "none" && !supplierName.trim()) {
      toast({
        title: "Nama supplier wajib diisi",
        description: "Pilih dari daftar atau tulis langsung namanya.",
        variant: "destructive",
      });
      return;
    }
    createPurchase.mutate({
      supplierId: supplierChoice === "none" ? undefined : supplierChoice,
      supplierName: supplierChoice === "none" ? supplierName.trim() : undefined,
      note: note.trim() || undefined,
      items: draftItems.map(({ ingredientId, qty, unitCost }) => ({ ingredientId, qty, unitCost })),
    });
  };

  const itemsSummary = (p: Purchase) =>
    p.items.map((i) => `${i.ingredientName} x${formatNumber(i.qty)}`).join(", ");

  const openSupplierCreate = () => {
    setEditingSupplier(null);
    setSupplierForm(emptySupplierForm());
    setSupplierOpen(true);
  };

  const openSupplierEdit = (s: Supplier) => {
    setEditingSupplier(s);
    setSupplierForm({ name: s.name, phone: s.phone ?? "", note: s.note ?? "" });
    setSupplierOpen(true);
  };

  const submitSupplier = () => {
    if (!supplierForm.name.trim()) {
      toast({ title: "Nama supplier wajib diisi", variant: "destructive" });
      return;
    }
    const payload = {
      name: supplierForm.name.trim(),
      phone: supplierForm.phone.trim() || undefined,
      note: supplierForm.note.trim() || undefined,
    };
    if (editingSupplier) {
      updateSupplier.mutate({ id: editingSupplier.id, ...payload });
    } else {
      createSupplier.mutate(payload);
    }
  };

  const supplierPending = createSupplier.isPending || updateSupplier.isPending;

  return (
    <div className="space-y-4">
      {/* Ringkasan + aksi */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3 text-sm">
          <div className="rounded-lg border bg-card px-3 py-2">
            <p className="text-xs text-muted-foreground">Total Pembelian 30 Hari</p>
            <p className="font-bold">{formatRupiah(total30)}</p>
          </div>
          <div className="rounded-lg border bg-card px-3 py-2">
            <p className="text-xs text-muted-foreground">Jumlah Transaksi (30 Hari)</p>
            <p className="font-bold">{count30} pembelian</p>
          </div>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Catat Pembelian
        </Button>
      </div>

      <Tabs defaultValue="pembelian">
        <TabsList>
          <TabsTrigger value="pembelian" className="gap-1.5">
            <ShoppingCart className="h-3.5 w-3.5" /> Pembelian
          </TabsTrigger>
          <TabsTrigger value="supplier" className="gap-1.5">
            <Store className="h-3.5 w-3.5" /> Supplier
          </TabsTrigger>
        </TabsList>

        {/* ===== Tab Pembelian ===== */}
        <TabsContent value="pembelian" className="mt-4">
          {purchasesLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          ) : (purchases ?? []).length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                <ShoppingCart className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Belum ada pembelian. Catat pembelian bahan di sini — stok &amp; kas otomatis
                  tercatat.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Mobile: kartu */}
              <div className="space-y-3 md:hidden">
                {(purchases ?? []).map((p) => (
                  <Card key={p.id}>
                    <CardContent className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{p.supplierName}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateTime(p.createdAt)}
                          </p>
                        </div>
                        {isOwner && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(p)}
                            aria-label={`Hapus pembelian ${p.supplierName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {itemsSummary(p)}
                      </p>
                      {p.note && (
                        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                          <StickyNote className="mt-0.5 h-3 w-3 shrink-0" />
                          <span className="line-clamp-2">{p.note}</span>
                        </p>
                      )}
                      <p className="text-right text-base font-bold">{formatRupiah(p.total)}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Desktop: tabel */}
              <Card className="hidden md:block">
                <CardContent className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tanggal</TableHead>
                        <TableHead>Supplier</TableHead>
                        <TableHead>Item</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead>Catatan</TableHead>
                        {isOwner && <TableHead className="w-12" aria-label="Aksi" />}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(purchases ?? []).map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {formatDateTime(p.createdAt)}
                          </TableCell>
                          <TableCell className="font-medium">{p.supplierName}</TableCell>
                          <TableCell className="max-w-72">
                            <span className="line-clamp-2 text-xs text-muted-foreground">
                              {itemsSummary(p)}
                            </span>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-right font-semibold">
                            {formatRupiah(p.total)}
                          </TableCell>
                          <TableCell className="max-w-48">
                            <span className="line-clamp-2 text-xs text-muted-foreground">
                              {p.note ?? "-"}
                            </span>
                          </TableCell>
                          {isOwner && (
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => setDeleteTarget(p)}
                                aria-label={`Hapus pembelian ${p.supplierName}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* ===== Tab Supplier ===== */}
        <TabsContent value="supplier" className="mt-4">
          <div className="mb-3 flex justify-end">
            {isOwner && (
              <Button variant="outline" onClick={openSupplierCreate}>
                <Plus className="h-4 w-4" /> Tambah Supplier
              </Button>
            )}
          </div>

          {(suppliers ?? []).length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                <Store className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Belum ada supplier. Tambahkan supplier langganan agar pencatatan pembelian lebih
                  cepat.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Mobile: kartu */}
              <div className="space-y-3 md:hidden">
                {(suppliers ?? []).map((s) => (
                  <Card key={s.id}>
                    <CardContent className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-sm font-semibold">{s.name}</p>
                        {isOwner && (
                          <div className="flex shrink-0 gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openSupplierEdit(s)}
                              aria-label={`Edit ${s.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => setSupplierDeleteTarget(s)}
                              aria-label={`Hapus ${s.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                      {s.phone && (
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Phone className="h-3 w-3 shrink-0" /> {s.phone}
                        </p>
                      )}
                      {s.note && (
                        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                          <StickyNote className="mt-0.5 h-3 w-3 shrink-0" />
                          <span className="line-clamp-2">{s.note}</span>
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Desktop: tabel */}
              <Card className="hidden md:block">
                <CardContent className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nama</TableHead>
                        <TableHead>Telepon</TableHead>
                        <TableHead>Catatan</TableHead>
                        {isOwner && <TableHead className="w-24" aria-label="Aksi" />}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(suppliers ?? []).map((s) => (
                        <TableRow key={s.id}>
                          <TableCell className="font-medium">{s.name}</TableCell>
                          <TableCell className="text-muted-foreground">{s.phone ?? "-"}</TableCell>
                          <TableCell className="max-w-72 truncate text-muted-foreground">
                            {s.note ?? "-"}
                          </TableCell>
                          {isOwner && (
                            <TableCell>
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => openSupplierEdit(s)}
                                  aria-label={`Edit ${s.name}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-destructive hover:text-destructive"
                                  onClick={() => setSupplierDeleteTarget(s)}
                                  aria-label={`Hapus ${s.name}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* ===== Dialog catat pembelian ===== */}
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) resetPurchaseForm();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Catat Pembelian Bahan</DialogTitle>
            <DialogDescription>
              Stok bahan bertambah otomatis dan kas tercatat sebagai pengeluaran kategori Bahan
              Baku.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-96 space-y-3 overflow-y-auto thin-scroll pr-1">
            <div className="space-y-1.5">
              <Label>Supplier</Label>
              <Select
                value={supplierChoice}
                onValueChange={(v) => {
                  setSupplierChoice(v);
                  if (v !== "none") setSupplierName("");
                }}
              >
                <SelectTrigger className="w-full" aria-label="Pilih supplier">
                  <SelectValue placeholder="Pilih supplier" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  <SelectItem value="none">Tanpa supplier / langsung tulis nama</SelectItem>
                  {(suppliers ?? []).map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {supplierChoice === "none" && (
              <div className="space-y-1.5">
                <Label htmlFor="purchase-supplier-name">Nama supplier</Label>
                <Input
                  id="purchase-supplier-name"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="cth: Pasar Induk / Toko Aneka"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="purchase-note">Catatan (opsional)</Label>
              <Input
                id="purchase-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="cth: belanja mingguan"
              />
            </div>

            {/* Builder item */}
            <div className="space-y-3 rounded-lg border p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <PackagePlus className="h-3.5 w-3.5" /> Tambah item bahan
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="purchase-ingredient">Bahan baku</Label>
                <Select value={curIngredientId} onValueChange={setCurIngredientId}>
                  <SelectTrigger className="w-full" aria-label="Pilih bahan baku">
                    <SelectValue placeholder="Pilih bahan baku" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {(ingredients ?? []).length === 0 ? (
                      <div className="px-3 py-2 text-sm text-muted-foreground">
                        Belum ada bahan baku. Tambahkan dulu di menu Stok.
                      </div>
                    ) : (
                      (ingredients ?? []).map((i) => (
                        <SelectItem key={i.id} value={i.id}>
                          {i.name} ({i.unit})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="purchase-qty">Jumlah</Label>
                  <Input
                    id="purchase-qty"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={curQty}
                    onChange={(e) => setCurQty(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="purchase-cost">Harga per satuan (Rp)</Label>
                  <Input
                    id="purchase-cost"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step="any"
                    value={curCost}
                    onChange={(e) => setCurCost(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={addDraftItem}
                disabled={!curIngredientId || !curQty}
              >
                <Plus className="h-4 w-4" /> Tambah Item
              </Button>
            </div>

            {draftItems.length > 0 && (
              <div className="rounded-lg border">
                <div className="max-h-48 divide-y overflow-y-auto thin-scroll">
                  {draftItems.map((item, idx) => (
                    <div
                      key={`${item.ingredientId}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatNumber(item.qty)} × {formatRupiah(item.unitCost)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <p className="text-sm font-semibold">
                          {formatRupiah(item.qty * item.unitCost)}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() =>
                            setDraftItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Hapus item ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between border-t px-3 py-2.5">
                  <p className="text-sm font-medium text-muted-foreground">Total</p>
                  <p className="text-lg font-bold">{formatRupiah(draftTotal)}</p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button onClick={submitPurchase} disabled={createPurchase.isPending}>
              {createPurchase.isPending ? "Menyimpan..." : "Simpan Pembelian"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Dialog supplier ===== */}
      <Dialog
        open={supplierOpen}
        onOpenChange={(o) => {
          setSupplierOpen(o);
          if (!o) setEditingSupplier(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingSupplier ? "Edit Supplier" : "Tambah Supplier"}</DialogTitle>
            <DialogDescription>
              Daftar supplier mempercepat pencatatan pembelian bahan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="supplier-name">Nama supplier</Label>
              <Input
                id="supplier-name"
                value={supplierForm.name}
                onChange={(e) => setSupplierForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="cth: CV Kopi Nusantara"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="supplier-phone">Telepon</Label>
              <Input
                id="supplier-phone"
                inputMode="tel"
                value={supplierForm.phone}
                onChange={(e) => setSupplierForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="cth: 0812xxxxxxx"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="supplier-note">Catatan</Label>
              <Input
                id="supplier-note"
                value={supplierForm.note}
                onChange={(e) => setSupplierForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="cth: kirim tiap Senin"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSupplierOpen(false)}>
              Batal
            </Button>
            <Button onClick={submitSupplier} disabled={supplierPending}>
              {supplierPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Konfirmasi hapus pembelian ===== */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus pembelian?</AlertDialogTitle>
            <AlertDialogDescription>
              Hapus pembelian ini? Stok &amp; catatan kas akan dikembalikan/dihapus.
              {deleteTarget && (
                <span className="mt-2 block font-medium">
                  {deleteTarget.supplierName} · {formatRupiah(deleteTarget.total)} ·{" "}
                  {formatDateTime(deleteTarget.createdAt)}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget) {
                  deletePurchase.mutate(deleteTarget.id);
                }
                setDeleteTarget(null);
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ===== Konfirmasi hapus supplier ===== */}
      <AlertDialog
        open={!!supplierDeleteTarget}
        onOpenChange={(o) => !o && setSupplierDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus supplier?</AlertDialogTitle>
            <AlertDialogDescription>
              {supplierDeleteTarget?.name} akan dihapus dari daftar. Riwayat pembelian yang sudah
              tercatat tetap ada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (supplierDeleteTarget) {
                  deleteSupplier.mutate(supplierDeleteTarget.id);
                }
                setSupplierDeleteTarget(null);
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
