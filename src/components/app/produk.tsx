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
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  TriangleAlert,
  ChefHat,
  Percent,
} from "lucide-react";
import {
  useProducts,
  useIngredients,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
} from "@/lib/api";
import type { Product } from "@/lib/types";
import { formatRupiah, formatNumber, formatPercent } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

interface RecipeDraft {
  ingredientId: string;
  quantity: string;
}

interface ProductForm {
  name: string;
  category: string;
  emoji: string;
  sellingPrice: string;
  isActive: boolean;
  recipe: RecipeDraft[];
}

const CATEGORIES = ["Minuman", "Makanan", "Retail", "Jasa", "Umum"];
const EMOJI_CHOICES = ["📦", "☕", "🍵", "🥤", "🧋", "🥐", "🍞", "🍰", "🍚", "🍜", "👕", "💄", "🧴", "🧦", "🚚", "🎁"];

function emptyForm(): ProductForm {
  return {
    name: "",
    category: "Minuman",
    emoji: "📦",
    sellingPrice: "",
    isActive: true,
    recipe: [{ ingredientId: "", quantity: "" }],
  };
}

export function ProdukModule() {
  const { data: products, isLoading } = useProducts();
  const { data: ingredients } = useIngredients();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm());
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [search, setSearch] = useState("");

  const ingMap = useMemo(() => {
    const m = new Map<string, { costPerUnit: number; name: string; unit: string }>();
    ingredients?.forEach((i) =>
      m.set(i.id, { costPerUnit: i.costPerUnit, name: i.name, unit: i.unit })
    );
    return m;
  }, [ingredients]);

  const computeHpp = (recipe: RecipeDraft[]): number =>
    recipe.reduce((sum, r) => {
      const ing = ingMap.get(r.ingredientId);
      const qty = Number(r.quantity) || 0;
      return ing ? sum + ing.costPerUnit * qty : sum;
    }, 0);

  const filtered = useMemo(
    () => (products ?? []).filter((p) => p.name.toLowerCase().includes(search.toLowerCase())),
    [products, search]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      category: p.category,
      emoji: p.emoji,
      sellingPrice: String(p.sellingPrice),
      isActive: p.isActive,
      recipe:
        p.recipeItems && p.recipeItems.length > 0
          ? p.recipeItems.map((ri) => ({
              ingredientId: ri.ingredientId,
              quantity: String(ri.quantity),
            }))
          : [{ ingredientId: "", quantity: "" }],
    });
    setOpen(true);
  };

  const setRecipe = (idx: number, patch: Partial<RecipeDraft>) => {
    setForm((f) => ({
      ...f,
      recipe: f.recipe.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    }));
  };

  const submit = () => {
    if (!form.name.trim()) {
      toast({ title: "Nama produk wajib diisi", variant: "destructive" });
      return;
    }
    const recipeItems = form.recipe
      .filter((r) => r.ingredientId && Number(r.quantity) > 0)
      .map((r) => ({ ingredientId: r.ingredientId, quantity: Number(r.quantity) }));

    const payload = {
      name: form.name.trim(),
      category: form.category,
      emoji: form.emoji,
      sellingPrice: Number(form.sellingPrice) || 0,
      isActive: form.isActive,
      recipeItems,
    };

    if (editing) {
      updateProduct.mutate(
        { id: editing.id, ...payload },
        {
          onSuccess: () => {
            setOpen(false);
            toast({ title: "Produk diperbarui", description: payload.name });
          },
          onError: (e) => toast({ title: "Gagal update", description: e.message, variant: "destructive" }),
        }
      );
    } else {
      createProduct.mutate(payload, {
        onSuccess: () => {
          setOpen(false);
          toast({ title: "Produk ditambahkan", description: payload.name });
        },
        onError: (e) => toast({ title: "Gagal menambah", description: e.message, variant: "destructive" }),
      });
    }
  };

  const hppOf = (p: Product) => computeHpp((p.recipeItems ?? []).map((ri) => ({ ingredientId: ri.ingredientId, quantity: String(ri.quantity) })));
  const marginOf = (p: Product) => {
    const price = p.sellingPrice;
    return price > 0 ? ((price - hppOf(p)) / price) * 100 : 0;
  };

  const busy = createProduct.isPending || updateProduct.isPending;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Input
            placeholder="Cari produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Cari produk"
          />
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Tambah Produk
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Package className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Belum ada produk. Klik &quot;Tambah Produk&quot; untuk mulai jualan.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const hpp = hppOf(p);
            const margin = marginOf(p);
            const profit = p.sellingPrice - hpp;
            const hasRecipe = (p.recipeItems ?? []).length > 0;
            return (
              <Card key={p.id} className="card-hover flex flex-col">
                <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl" aria-hidden>
                      {p.emoji}
                    </span>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">{p.name}</CardTitle>
                      <CardDescription className="mt-0.5 flex items-center gap-1.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {p.category}
                        </Badge>
                        {!p.isActive && (
                          <Badge variant="outline" className="text-[10px]">
                            Nonaktif
                          </Badge>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEdit(p)}
                      aria-label={`Edit ${p.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Hapus ${p.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="mt-auto space-y-3">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Harga jual</p>
                      <p className="text-lg font-bold text-primary">{formatRupiah(p.sellingPrice)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Profit / porsi</p>
                      <p className="font-semibold text-chart-1">{formatRupiah(profit)}</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <ChefHat className="h-3.5 w-3.5" /> HPP{" "}
                      {hasRecipe ? formatRupiah(hpp) : "belum diatur"}
                    </span>
                    <span
                      className={
                        "flex items-center gap-1 font-semibold " +
                        (margin >= 30 ? "text-chart-1" : margin > 0 ? "text-chart-2" : "text-destructive")
                      }
                    >
                      <Percent className="h-3.5 w-3.5" /> {hasRecipe ? formatPercent(margin) : "-"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Form dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Produk" : "Tambah Produk Baru"}</DialogTitle>
            <DialogDescription>
              Atur informasi produk dan resep HPP-nya. Stok bahan baku otomatis berkurang saat jualan.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-3 space-y-1.5">
                <Label htmlFor="prod-name">Nama produk</Label>
                <Input
                  id="prod-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Kopi Susu Aren"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prod-emoji">Ikon</Label>
                <Select value={form.emoji} onValueChange={(v) => setForm((f) => ({ ...f, emoji: v }))}>
                  <SelectTrigger id="prod-emoji" aria-label="Pilih ikon produk">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EMOJI_CHOICES.map((e) => (
                      <SelectItem key={e} value={e}>
                        {e}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Kategori</Label>
                <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                  <SelectTrigger aria-label="Pilih kategori">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prod-price">Harga jual (Rp)</Label>
                <Input
                  id="prod-price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.sellingPrice}
                  onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))}
                  placeholder="18000"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="prod-active" className="text-sm">
                  Produk aktif
                </Label>
                <p className="text-xs text-muted-foreground">Muncul di kasir kalau aktif</p>
              </div>
              <Switch
                id="prod-active"
                checked={form.isActive}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-1.5">
                  <ChefHat className="h-4 w-4" /> Resep / Komposisi HPP
                </Label>
                <span className="text-sm font-bold text-primary">
                  HPP: {formatRupiah(computeHpp(form.recipe))}
                </span>
              </div>
              {form.recipe.map((r, idx) => {
                const ing = ingMap.get(r.ingredientId);
                return (
                  <div key={idx} className="flex gap-2">
                    <div className="min-w-0 flex-[3]">
                      <Select
                        value={r.ingredientId}
                        onValueChange={(v) => setRecipe(idx, { ingredientId: v })}
                      >
                        <SelectTrigger className="w-full" aria-label="Pilih bahan baku">
                          <SelectValue placeholder="Pilih bahan baku" />
                        </SelectTrigger>
                        <SelectContent>
                          {(ingredients ?? []).map((i) => (
                            <SelectItem key={i.id} value={i.id}>
                              {i.name} ({i.unit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Input
                      className="flex-1"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      placeholder="Qty"
                      value={r.quantity}
                      onChange={(e) => setRecipe(idx, { quantity: e.target.value })}
                      aria-label={`Jumlah bahan ${ing?.name ?? ""}`}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 text-destructive hover:text-destructive"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          recipe: f.recipe.filter((_, i) => i !== idx),
                        }))
                      }
                      disabled={form.recipe.length === 1}
                      aria-label="Hapus baris bahan"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setForm((f) => ({ ...f, recipe: [...f.recipe, { ingredientId: "", quantity: "" }] }))}
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Bahan
                </Button>
                {ingMap.size === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Tambahkan bahan baku dulu di menu Stok Bahan.
                  </p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button onClick={submit} disabled={busy}>
              {busy ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah Produk"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus produk ini?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.name} akan dihapus dari daftar produk. Riwayat transaksi tetap aman.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget) {
                  deleteProduct.mutate(deleteTarget.id, {
                    onSuccess: () =>
                      toast({ title: "Produk dihapus", description: deleteTarget.name }),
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

      {deleteProduct.isError && (
        <Alert variant="destructive">
          <TriangleAlert className="h-4 w-4" />
          <AlertTitle>Ada yang salah</AlertTitle>
          <AlertDescription>{deleteProduct.error.message}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
