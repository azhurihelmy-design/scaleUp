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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Calculator,
  Sparkles,
  Plus,
  Trash2,
  TriangleAlert,
  Gauge,
  Star,
  Crown,
  Loader2,
  Target,
  Lightbulb,
  RotateCcw,
} from "lucide-react";
import {
  useProducts,
  useIngredients,
  useRecommendPrice,
  useUpdateProduct,
} from "@/lib/api";
import type { AiPricingResponse } from "@/lib/types";
import { formatRupiah, formatPercent, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface HppDraftLine {
  ingredientId: string;
  quantity: string;
}

const TIERS = [
  { key: "Kompetitif", icon: Gauge, color: "text-chart-3", bg: "bg-chart-3/10", label: "Cepat laku" },
  { key: "Standar", icon: Star, color: "text-primary", bg: "bg-primary/10", label: "Seimbang" },
  { key: "Premium", icon: Crown, color: "text-chart-2", bg: "bg-chart-2/10", label: "Margin tebal" },
] as const;

function tierMeta(tier: string) {
  return TIERS.find((t) => t.key.toLowerCase() === tier.toLowerCase()) ?? TIERS[1];
}

function round500(n: number) {
  return Math.max(500, Math.round(n / 500) * 500);
}

export function HppModule() {
  const { data: products } = useProducts();
  const { data: ingredients } = useIngredients();
  const recommend = useRecommendPrice();
  const updateProduct = useUpdateProduct();
  const { toast } = useToast();

  const [mode, setMode] = useState<"saved" | "manual">("saved");
  const [productId, setProductId] = useState<string>("");
  const [manualLines, setManualLines] = useState<HppDraftLine[]>([{ ingredientId: "", quantity: "" }]);
  const [overheadPercent, setOverheadPercent] = useState("10");
  const [aiResult, setAiResult] = useState<AiPricingResponse | null>(null);
  const [appliedTier, setAppliedTier] = useState<string | null>(null);

  const ingMap = useMemo(() => {
    const m = new Map<string, { costPerUnit: number; name: string; unit: string }>();
    ingredients?.forEach((i) =>
      m.set(i.id, { costPerUnit: i.costPerUnit, name: i.name, unit: i.unit })
    );
    return m;
  }, [ingredients]);

  const selectedProduct = products?.find((p) => p.id === productId);

  // Baris bahan aktif: dari resep produk tersimpan atau input manual
  const lines: HppDraftLine[] =
    mode === "saved"
      ? (selectedProduct?.recipeItems ?? []).map((ri) => ({
          ingredientId: ri.ingredientId,
          quantity: String(ri.quantity),
        }))
      : manualLines;

  const clearAiState = () => {
    setAiResult(null);
    setAppliedTier(null);
  };

  const switchMode = (v: string) => {
    setMode(v as "saved" | "manual");
    clearAiState();
  };

  const selectProduct = (id: string) => {
    setProductId(id);
    clearAiState();
  };

  const hppLines = useMemo(() => {
    const active: HppDraftLine[] =
      mode === "saved"
        ? (selectedProduct?.recipeItems ?? []).map((ri) => ({
            ingredientId: ri.ingredientId,
            quantity: String(ri.quantity),
          }))
        : manualLines;
    return active
      .map((l) => {
        const ing = ingMap.get(l.ingredientId);
        const qty = Number(l.quantity) || 0;
        if (!ing || qty <= 0) return null;
        return {
          ingredientId: l.ingredientId,
          name: ing.name,
          unit: ing.unit,
          quantity: qty,
          costPerUnit: ing.costPerUnit,
          subtotal: qty * ing.costPerUnit,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [mode, selectedProduct, manualLines, ingMap]);

  const materialCost = hppLines.reduce((s, l) => s + l.subtotal, 0);
  const overhead = (materialCost * (Number(overheadPercent) || 0)) / 100;
  const hpp = materialCost + overhead;

  const suggestions = useMemo(
    () => ({
      competitive: { price: round500(hpp * 1.3), margin: hpp > 0 ? ((hpp * 1.3 - hpp) / (hpp * 1.3)) * 100 : 0, profit: hpp * 1.3 - hpp },
      standard: { price: round500(hpp * 1.6), margin: hpp > 0 ? ((hpp * 1.6 - hpp) / (hpp * 1.6)) * 100 : 0, profit: hpp * 1.6 - hpp },
      premium: { price: round500(hpp * 2.0), margin: hpp > 0 ? ((hpp * 2.0 - hpp) / (hpp * 2.0)) * 100 : 0, profit: hpp * 2.0 - hpp },
    }),
    [hpp]
  );

  const runAi = () => {
    if (hpp <= 0) {
      toast({ title: "Hitung HPP dulu", description: "Tambahkan bahan baku dan jumlahnya.", variant: "destructive" });
      return;
    }
    const productName = mode === "saved" && selectedProduct ? selectedProduct.name : "Produk baru";
    recommend.mutate(
      {
        productName,
        hpp: Math.round(hpp),
        category: mode === "saved" ? selectedProduct?.category : "Umum",
      },
      {
        onSuccess: (res) => {
          setAiResult(res);
          toast({ title: "Saran harga jual AI siap", description: "Cek 3 tingkatan rekomendasi di bawah." });
        },
        onError: (e) =>
          toast({ title: "AI sedang sibuk", description: e.message, variant: "destructive" }),
      }
    );
  };

  const applyPrice = (price: number, tier: string) => {
    if (mode === "saved" && selectedProduct) {
      updateProduct.mutate(
        { id: selectedProduct.id, sellingPrice: price },
        {
          onSuccess: () => {
            setAppliedTier(tier);
            toast({
              title: "Harga jual diterapkan",
              description: `${selectedProduct.name} sekarang ${formatRupiah(price)}`,
            });
          },
          onError: (e) =>
            toast({ title: "Gagal terapkan harga", description: e.message, variant: "destructive" }),
        }
      );
    } else {
      toast({ title: `Saran ${tier}: ${formatRupiah(price)}`, description: "Simpan sebagai produk baru di menu Produk & Resep." });
    }
  };

  const reset = () => {
    setManualLines([{ ingredientId: "", quantity: "" }]);
    setOverheadPercent("10");
    clearAiState();
  };

  const shown = aiResult
    ? aiResult.recommendations.map((r) => ({
        tier: r.tier,
        price: r.price,
        margin: r.marginPercent,
        reasoning: r.reasoning,
      }))
    : [
        { tier: "Kompetitif", ...suggestions.competitive, reasoning: "Margin tipis tapi cepat laku, cocok buat dorong volume." },
        { tier: "Standar", ...suggestions.standard, reasoning: "Keseimbangan terbaik antara profit dan daya beli pasar." },
        { tier: "Premium", ...suggestions.premium, reasoning: "Posisikan sebagai produk unggulan dengan kualitas terbaik." },
      ];

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
      {/* Input area */}
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Calculator className="h-4 w-4 text-primary" /> Hitung HPP
            </CardTitle>
            <CardDescription>
              Harga Pokok Produksi = total biaya bahan + biaya operasional (overhead)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Tabs value={mode} onValueChange={switchMode}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="saved">Produk tersimpan</TabsTrigger>
                <TabsTrigger value="manual">Hitung manual</TabsTrigger>
              </TabsList>
              <TabsContent value="saved" className="pt-3">
                <Select value={productId} onValueChange={selectProduct}>
                  <SelectTrigger aria-label="Pilih produk">
                    <SelectValue placeholder="Pilih produk yang sudah punya resep" />
                  </SelectTrigger>
                  <SelectContent>
                    {(products ?? []).map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.emoji} {p.name} — {formatRupiah(p.sellingPrice)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {productId && (selectedProduct?.recipeItems ?? []).length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    Produk ini belum punya resep. Atur dulu di menu Produk & Resep atau pindah ke mode manual.
                  </p>
                )}
              </TabsContent>
              <TabsContent value="manual" className="pt-3">
                <div className="space-y-2">
                  {lines.map((l, idx) => {
                    const ing = ingMap.get(l.ingredientId);
                    return (
                      <div key={idx} className="flex gap-2">
                        <div className="min-w-0 flex-[3]">
                          <Select
                            value={l.ingredientId}
                            onValueChange={(v) =>
                              setManualLines((prev) => prev.map((x, i) => (i === idx ? { ...x, ingredientId: v } : x)))
                            }
                          >
                            <SelectTrigger className="w-full" aria-label="Pilih bahan baku">
                              <SelectValue placeholder="Pilih bahan baku" />
                            </SelectTrigger>
                            <SelectContent>
                              {(ingredients ?? []).map((i) => (
                                <SelectItem key={i.id} value={i.id}>
                                  {i.name} ({formatRupiah(i.costPerUnit)}/{i.unit})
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
                          placeholder={`Qty (${ing?.unit ?? "unit"})`}
                          value={l.quantity}
                          onChange={(e) =>
                            setManualLines((prev) => prev.map((x, i) => (i === idx ? { ...x, quantity: e.target.value } : x)))
                          }
                          aria-label="Jumlah bahan"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="shrink-0 text-destructive hover:text-destructive"
                          disabled={lines.length === 1}
                          onClick={() => setManualLines((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="Hapus baris"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    );
                  })}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setManualLines((prev) => [...prev, { ingredientId: "", quantity: "" }])}
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Bahan
                  </Button>
                </div>
              </TabsContent>
            </Tabs>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="overhead">Overhead / biaya lain (%)</Label>
                <Input
                  id="overhead"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={overheadPercent}
                  onChange={(e) => setOverheadPercent(e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">Listrik, gas, kemasan ekstra, dsb.</p>
              </div>
              <div className="space-y-1.5">
                <Label>Total HPP saat ini</Label>
                <div className="flex h-10 items-center rounded-md border bg-accent px-3 text-lg font-bold text-primary">
                  {formatRupiah(hpp)}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Bahan {formatRupiah(materialCost)} + overhead {formatRupiah(overhead)}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={runAi} disabled={recommend.isPending} className="flex-1">
                {recommend.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> AI sedang berpikir...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> Minta Saran Harga Jual AI
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={reset} aria-label="Reset kalkulator">
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Rincian biaya */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Rincian Biaya</CardTitle>
            <CardDescription>Detail komposisi biaya per 1 porsi produk</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {hppLines.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Belum ada bahan. Pilih produk atau isi manual di atas.
              </p>
            ) : (
              <div className="space-y-2">
                {hppLines.map((l) => (
                  <div key={l.ingredientId} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate">
                      {l.name}{" "}
                      <span className="text-xs text-muted-foreground">
                        ({formatNumber(l.quantity)} {l.unit} x {formatRupiah(l.costPerUnit)})
                      </span>
                    </span>
                    <span className="shrink-0 font-medium">{formatRupiah(l.subtotal)}</span>
                  </div>
                ))}
                <Separator />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Total bahan baku</span>
                  <span>{formatRupiah(materialCost)}</span>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Overhead ({overheadPercent || 0}%)</span>
                  <span>{formatRupiah(overhead)}</span>
                </div>
                <div className="flex justify-between text-base font-bold">
                  <span>HPP per porsi</span>
                  <span className="text-primary">{formatRupiah(hpp)}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Saran harga */}
      <div className="space-y-4">
        <Card className="lg:sticky lg:top-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-chart-2" /> Saran Harga Jual
            </CardTitle>
            <CardDescription>
              {aiResult
                ? "Rekomendasi dari AI berdasarkan HPP dan kondisi pasar UMKM"
                : "Estimasi 3 tingkatan margin. Klik tombol AI untuk analisis lebih dalam."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommend.isPending && !aiResult && (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-xl" />
                ))}
              </div>
            )}
            {!recommend.isPending &&
              shown.map((s) => {
                const meta = tierMeta(s.tier);
                const Icon = meta.icon;
                const isApplied = appliedTier === s.tier;
                return (
                  <div
                    key={s.tier}
                    className={cn(
                      "rounded-xl border p-4 transition-colors",
                      isApplied && "border-primary bg-primary/5"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("flex items-center gap-1.5 text-sm font-semibold", meta.color)}>
                        <Icon className="h-4 w-4" /> {s.tier}
                      </span>
                      <Badge variant="secondary" className="text-[10px]">
                        {meta.label}
                      </Badge>
                    </div>
                    <p className="mt-2 text-xl font-bold">{formatRupiah(s.price)}</p>
                    <p className="text-xs text-muted-foreground">
                      Margin {formatPercent(s.margin)} — profit {formatRupiah(s.price - hpp)} / porsi
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{s.reasoning}</p>
                    <Button
                      size="sm"
                      variant={isApplied ? "secondary" : "outline"}
                      className="mt-3 w-full"
                      onClick={() => applyPrice(s.price, s.tier)}
                      disabled={hpp <= 0 || updateProduct.isPending}
                    >
                      {isApplied ? "Terpakai ✓" : "Pakai harga ini"}
                    </Button>
                  </div>
                );
              })}
            {aiResult && (
              <div className="space-y-3 rounded-xl bg-accent p-4 text-xs leading-relaxed text-accent-foreground">
                <p className="flex items-start gap-2">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    <span className="font-semibold">Strategi:</span> {aiResult.strategy}
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <Target className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    <span className="font-semibold">Target pasar:</span> {aiResult.targetMarket}
                  </span>
                </p>
              </div>
            )}
            {hpp <= 0 && (
              <Alert>
                <TriangleAlert className="h-4 w-4" />
                <AlertTitle className="text-sm">HPP belum terhitung</AlertTitle>
                <AlertDescription className="text-xs">
                  Masukkan minimal satu bahan baku dengan jumlahnya.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
