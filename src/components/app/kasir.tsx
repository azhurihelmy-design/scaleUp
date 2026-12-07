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
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  Search,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  Banknote,
  QrCode,
  Landmark,
  Printer,
  TriangleAlert,
  CircleCheck,
  ChevronRight,
  UserRound,
  UserPlus,
  X,
  Ticket,
  Armchair,
  Coins,
} from "lucide-react";
import {
  useProducts,
  useCreateSale,
  useSettings,
  jfetch,
  type CreateSaleInput,
} from "@/lib/api";
import type { Product, Sale, Customer, CafeTable, Voucher } from "@/lib/types";
import { formatRupiah, formatDateTime, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser } from "@/lib/auth-client";

interface CartLine {
  product: Product;
  qty: number;
}

/** Payload kasir: CreateSaleInput + field fitur checkout lanjutan. */
interface KasirSalePayload extends CreateSaleInput {
  applyTax?: boolean;
  voucherCode?: string;
  customerId?: string;
  tableId?: string;
  redeemedPoints?: number;
}

/** 1 poin = potongan Rp 100; poin didapat 1 per Rp 10.000 belanja. */
const POINT_VALUE = 100;
const POINT_EARN_PER = 10_000;

const PAYMENTS = [
  { id: "cash", label: "Tunai", icon: Banknote },
  { id: "qris", label: "QRIS", icon: QrCode },
  { id: "transfer", label: "Transfer", icon: Landmark },
];

interface CustomerPickerProps {
  selected: Customer | null;
  onSelect: (c: Customer | null) => void;
}

/** Sub-komponen: pilih pelanggan (cari + buat cepat) untuk loyalitas poin. */
function CustomerPicker({ selected, onSelect }: CustomerPickerProps) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const listQuery = useQuery<Customer[]>({
    queryKey: ["customers", debouncedSearch],
    queryFn: () =>
      jfetch<Customer[]>(`/api/customers?q=${encodeURIComponent(debouncedSearch)}`),
    enabled: open,
  });

  const createCustomer = useMutation({
    mutationFn: async (data: { name: string; phone: string }) => {
      const res = await jfetch<Customer | { customer: Customer }>("/api/customers", {
        method: "POST",
        body: JSON.stringify(data),
      });
      const created = "customer" in res ? res.customer : res;
      if (!created?.id) throw new Error("Respons server tidak valid");
      return created;
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      onSelect(created);
      setOpen(false);
      setShowCreate(false);
      setNewName("");
      setNewPhone("");
      setSearch("");
      toast({
        title: "Pelanggan ditambahkan",
        description: `${created.name} langsung dipilih`,
      });
    },
    onError: (e: Error) => {
      toast({
        title: "Gagal menambah pelanggan",
        description: e.message,
        variant: "destructive",
      });
    },
  });

  if (selected) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border bg-accent/40 px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            Pelanggan: {selected.name} · {formatNumber(selected.points)} poin
          </p>
          <p className="truncate text-xs text-muted-foreground">{selected.phone}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => onSelect(null)}
          aria-label="Batal pilih pelanggan"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setShowCreate(false);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start gap-2"
          aria-label="Pilih pelanggan"
        >
          <UserRound className="h-4 w-4 text-muted-foreground" />
          Pilih Pelanggan
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)] p-0">
        <div className="border-b p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari nama atau telepon..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              aria-label="Cari pelanggan"
            />
          </div>
        </div>
        <div className="thin-scroll max-h-64 overflow-y-auto p-1.5">
          {listQuery.isLoading ? (
            <div className="space-y-2 p-1.5">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-12 rounded-lg" />
              ))}
            </div>
          ) : listQuery.isError ? (
            <p className="p-4 text-center text-sm text-destructive">
              Gagal memuat pelanggan.
            </p>
          ) : (listQuery.data ?? []).length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">
              Tidak ada pelanggan ditemukan. Tambahkan lewat form di bawah.
            </p>
          ) : (
            <div className="space-y-1">
              {(listQuery.data ?? []).map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    onSelect(c);
                    setOpen(false);
                    setSearch("");
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-accent"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{c.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {c.phone}
                    </span>
                  </span>
                  <Badge variant="secondary" className="shrink-0">
                    {formatNumber(c.points)} poin
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </div>
        <Separator />
        <div className="p-3">
          {showCreate ? (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Pelanggan baru</p>
              <Input
                placeholder="Nama"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                aria-label="Nama pelanggan baru"
              />
              <Input
                placeholder="Nomor telepon"
                inputMode="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                aria-label="Telepon pelanggan baru"
              />
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex-1"
                  onClick={() => setShowCreate(false)}
                >
                  Batal
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  disabled={
                    !newName.trim() || !newPhone.trim() || createCustomer.isPending
                  }
                  onClick={() =>
                    createCustomer.mutate({ name: newName.trim(), phone: newPhone.trim() })
                  }
                >
                  {createCustomer.isPending ? "Menyimpan..." : "Simpan"}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start gap-2"
              onClick={() => setShowCreate(true)}
            >
              <UserPlus className="h-4 w-4" /> Pelanggan baru
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function KasirModule() {
  const { data: products, isLoading } = useProducts();
  const createSale = useCreateSale();
  const { data: settings } = useSettings();
  const { toast } = useToast();
  const qc = useQueryClient();
  const currentUser = useCurrentUser();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("Semua");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [payment, setPayment] = useState("cash");
  const [customerName, setCustomerName] = useState("");
  const [cashPaid, setCashPaid] = useState("");
  const [receipt, setReceipt] = useState<Sale | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  // Fitur checkout lanjutan
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [tableId, setTableId] = useState("");
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [discountInput, setDiscountInput] = useState("");
  const [redeemedInput, setRedeemedInput] = useState("");
  const [applyTax, setApplyTax] = useState(true);
  const [receiptCashPaid, setReceiptCashPaid] = useState("");

  const tablesQuery = useQuery<CafeTable[]>({
    queryKey: ["tables"],
    queryFn: () => jfetch<CafeTable[]>("/api/tables"),
  });

  const vouchersQuery = useQuery<Voucher[]>({
    queryKey: ["vouchers"],
    queryFn: () => jfetch<Voucher[]>("/api/vouchers"),
    enabled: voucherInput.trim().length > 0,
  });

  const taxPercent = settings?.taxPercent ?? 0;
  const servicePercent = settings?.servicePercent ?? 0;
  const chargesAvailable = taxPercent > 0 || servicePercent > 0;

  const categories = useMemo(() => {
    const set = new Set<string>(["Semua"]);
    products?.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [products]);

  const filtered = useMemo(() => {
    if (!products) return [];
    return products.filter((p) => {
      const matchCat = category === "Semua" || p.category === category;
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch && p.isActive !== false;
    });
  }, [products, category, search]);

  // ---- Kalkulasi checkout (server validasi ulang & hitung final) ----
  const subtotal = cart.reduce((sum, l) => sum + l.product.sellingPrice * l.qty, 0);
  const discountValue = Math.max(0, Math.floor(Number(discountInput) || 0));
  const voucherDiscount = appliedVoucher
    ? appliedVoucher.type === "percent"
      ? Math.round((subtotal * appliedVoucher.value) / 100)
      : Math.min(Math.round(appliedVoucher.value), subtotal)
    : 0;
  const redeemedPoints = Math.min(
    Math.max(0, Math.floor(Number(redeemedInput) || 0)),
    selectedCustomer?.points ?? 0
  );
  const pointDiscount = redeemedPoints * POINT_VALUE;
  const totalPotongan = Math.min(discountValue + voucherDiscount + pointDiscount, subtotal);
  const baseTotal = subtotal - totalPotongan;
  const taxValue = applyTax ? Math.round((baseTotal * taxPercent) / 100) : 0;
  const serviceValue = applyTax ? Math.round((baseTotal * servicePercent) / 100) : 0;
  const grandTotal = baseTotal + taxValue + serviceValue;

  const cartCount = cart.reduce((n, l) => n + l.qty, 0);
  const cashChange =
    payment === "cash" && Number(cashPaid) > 0 ? Number(cashPaid) - grandTotal : 0;

  // ---- Angka struk (dari data final server) ----
  const rTax = receipt?.tax ?? 0;
  const rService = receipt?.serviceCharge ?? 0;
  const receiptSubtotal = receipt
    ? Math.max(0, receipt.total - rTax - rService) +
      (receipt.discount ?? 0) +
      (receipt.voucherDiscount ?? 0) +
      (receipt.redeemedPoints ?? 0) * POINT_VALUE
    : 0;
  const payLabel = receipt
    ? (PAYMENTS.find((m) => m.id === receipt.paymentMethod)?.label ?? receipt.paymentMethod)
    : "";

  const addToCart = (p: Product) => {
    setCart((prev) => {
      const found = prev.find((l) => l.product.id === p.id);
      if (found) {
        return prev.map((l) => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { product: p, qty: 1 }];
    });
  };

  const changeQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) => (l.product.id === productId ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0)
    );
  };

  const removeLine = (productId: string) => {
    setCart((prev) => prev.filter((l) => l.product.id !== productId));
  };

  const handleCustomerSelect = (c: Customer | null) => {
    setSelectedCustomer(c);
    setRedeemedInput("");
  };

  const removeVoucher = () => {
    setAppliedVoucher(null);
    setVoucherError(null);
  };

  /** Validasi voucher ringan di klien; server validasi ulang saat submit. */
  const applyVoucher = async () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      setVoucherError("Masukkan kode voucher terlebih dahulu.");
      return;
    }
    let list: Voucher[] | undefined = vouchersQuery.data;
    if (!list) {
      try {
        const res = await vouchersQuery.refetch();
        list = res.data ?? undefined;
      } catch {
        list = undefined;
      }
    }
    if (!list) {
      const msg = "Gagal memuat daftar voucher. Coba lagi.";
      setVoucherError(msg);
      toast({ title: "Voucher gagal divalidasi", description: msg, variant: "destructive" });
      return;
    }
    const found = list.find((v) => v.code.toUpperCase() === code);
    if (!found) {
      const msg = `Voucher "${code}" tidak ditemukan.`;
      setVoucherError(msg);
      toast({ title: "Voucher tidak valid", description: msg, variant: "destructive" });
      return;
    }
    if (!found.isActive) {
      const msg = `Voucher "${found.code}" sedang tidak aktif.`;
      setVoucherError(msg);
      toast({ title: "Voucher tidak valid", description: msg, variant: "destructive" });
      return;
    }
    if (found.expiresAt && new Date(found.expiresAt).getTime() < Date.now()) {
      const msg = `Voucher "${found.code}" sudah kedaluwarsa.`;
      setVoucherError(msg);
      toast({ title: "Voucher kedaluwarsa", description: msg, variant: "destructive" });
      return;
    }
    if (subtotal < found.minSpend) {
      const msg = `Minimum belanja voucher "${found.code}" adalah ${formatRupiah(found.minSpend)}.`;
      setVoucherError(msg);
      toast({ title: "Voucher belum bisa dipakai", description: msg, variant: "destructive" });
      return;
    }
    setAppliedVoucher(found);
    setVoucherInput("");
    setVoucherError(null);
    toast({
      title: `Voucher ${found.code} dipakai`,
      description: "Potongan dihitung otomatis dari subtotal",
    });
  };

  const checkout = () => {
    if (cart.length === 0) {
      toast({ title: "Keranjang masih kosong", variant: "destructive" });
      return;
    }
    const payload: KasirSalePayload = {
      items: cart.map((l) => ({ productId: l.product.id, qty: l.qty })),
      paymentMethod: payment,
      channel: "kasir",
      customerName: (selectedCustomer ? selectedCustomer.name : customerName.trim()) || undefined,
      discount: discountValue > 0 ? discountValue : undefined,
      applyTax,
      voucherCode: appliedVoucher?.code || undefined,
      customerId: selectedCustomer?.id || undefined,
      tableId: tableId || undefined,
      redeemedPoints: redeemedPoints > 0 ? redeemedPoints : undefined,
    };
    createSale.mutate(payload, {
      onSuccess: (res) => {
        // Invalidate seluruh cache (paling aman): sales, stok, kas, pelanggan, meja, voucher, dll.
        qc.invalidateQueries();
        setReceipt(res.sale);
        setReceiptCashPaid(cashPaid);
        setReceiptOpen(true);
        setCartOpen(false);
        setCart([]);
        setCashPaid("");
        setCustomerName("");
        setSelectedCustomer(null);
        setTableId("");
        setAppliedVoucher(null);
        setVoucherInput("");
        setVoucherError(null);
        setRedeemedInput("");
        setDiscountInput("");
        toast({ title: "Transaksi berhasil", description: `${res.sale.invoiceNo} tersimpan` });
      },
      onError: (e) => {
        toast({ title: "Gagal menyimpan transaksi", description: e.message, variant: "destructive" });
      },
    });
  };

  const printReceipt = () => {
    window.print();
  };

  /* Body keranjang dipakai bersama: kartu desktop & sheet ponsel */
  const cartBody = (
    <>
      <ScrollArea className={cn("max-h-56 pr-2 thin-scroll lg:max-h-64", cart.length === 0 && "h-24")}>
        {cart.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Keranjang kosong. Ketuk produk untuk mulai jualan.
          </p>
        ) : (
          <div className="space-y-3">
            {cart.map((l) => (
              <div key={l.product.id} className="flex items-center gap-2 rounded-lg border p-2.5">
                <span className="text-xl" aria-hidden>
                  {l.product.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{l.product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatRupiah(l.product.sellingPrice)} x {l.qty}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 lg:h-7 lg:w-7"
                    onClick={() => changeQty(l.product.id, -1)}
                    aria-label={`Kurangi ${l.product.name}`}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-7 text-center text-sm font-semibold">{l.qty}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 lg:h-7 lg:w-7"
                    onClick={() => changeQty(l.product.id, 1)}
                    aria-label={`Tambah ${l.product.name}`}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-destructive hover:text-destructive lg:h-7 lg:w-7"
                    onClick={() => removeLine(l.product.id)}
                    aria-label={`Hapus ${l.product.name}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      <Separator />

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="font-medium">{formatRupiah(subtotal)}</span>
        </div>
        {discountValue > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Diskon</span>
            <span className="font-medium">-{formatRupiah(discountValue)}</span>
          </div>
        )}
        {voucherDiscount > 0 && appliedVoucher && (
          <div className="flex items-center justify-between text-sm">
            <span className="truncate text-muted-foreground">Voucher {appliedVoucher.code}</span>
            <span className="shrink-0 font-medium">-{formatRupiah(voucherDiscount)}</span>
          </div>
        )}
        {pointDiscount > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Poin ({formatNumber(redeemedPoints)})</span>
            <span className="font-medium">-{formatRupiah(pointDiscount)}</span>
          </div>
        )}
        {applyTax && taxPercent > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Pajak ({taxPercent}%)</span>
            <span className="font-medium">{formatRupiah(taxValue)}</span>
          </div>
        )}
        {applyTax && servicePercent > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Biaya Layanan ({servicePercent}%)</span>
            <span className="font-medium">{formatRupiah(serviceValue)}</span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Total Bayar</span>
          <span className="text-xl font-bold text-primary">{formatRupiah(grandTotal)}</span>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">Metode pembayaran</p>
        <div className="grid grid-cols-3 gap-2">
          {PAYMENTS.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => setPayment(m.id)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg border p-2 text-xs font-medium transition-colors",
                  payment === m.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent"
                )}
                aria-pressed={payment === m.id}
              >
                <Icon className="h-4 w-4" />
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {payment === "cash" && (
        <div className="space-y-1.5">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Uang diterima (opsional)"
            value={cashPaid}
            onChange={(e) => setCashPaid(e.target.value)}
            aria-label="Uang diterima"
          />
          {Number(cashPaid) > 0 && (
            <p
              className={cn(
                "text-right text-sm font-semibold",
                cashChange < 0 ? "text-destructive" : "text-chart-1"
              )}
            >
              {cashChange < 0
                ? `Kurang ${formatRupiah(-cashChange)}`
                : `Kembalian ${formatRupiah(cashChange)}`}
            </p>
          )}
        </div>
      )}

      {/* Meja dine-in */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Armchair className="h-3.5 w-3.5" /> Meja
        </p>
        <Select value={tableId || "none"} onValueChange={(v) => setTableId(v === "none" ? "" : v)}>
          <SelectTrigger className="w-full" aria-label="Pilih meja">
            <SelectValue placeholder="Pilih meja" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Bawa pulang / Tanpa meja</SelectItem>
            {tablesQuery.isLoading && (
              <SelectItem value="loading" disabled>
                Memuat meja...
              </SelectItem>
            )}
            {(tablesQuery.data ?? []).map((t) => (
              <SelectItem key={t.id} value={t.id} disabled={t.status === "terisi"}>
                {t.name} · {t.seats} kursi{t.status === "terisi" ? " (terisi)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Pelanggan: picker + nama bebas */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <UserRound className="h-3.5 w-3.5" /> Pelanggan
        </p>
        <CustomerPicker selected={selectedCustomer} onSelect={handleCustomerSelect} />
        <Input
          placeholder="Nama pelanggan (opsional)"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          disabled={!!selectedCustomer}
          aria-label="Nama pelanggan"
        />
      </div>

      {/* Tukar poin loyalitas */}
      {selectedCustomer && selectedCustomer.points > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Coins className="h-3.5 w-3.5" /> Tukar Poin
            </p>
            <Badge variant="secondary" className="text-[10px]">
              {formatNumber(selectedCustomer.points)} poin tersedia
            </Badge>
          </div>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            max={selectedCustomer.points}
            step={1}
            placeholder="Jumlah poin ditukar (opsional)"
            value={redeemedInput}
            onChange={(e) => setRedeemedInput(e.target.value)}
            aria-label="Tukar poin"
          />
          <p className="text-xs text-muted-foreground">
            1 poin = Rp 100. Potongan:{" "}
            <span className="font-medium text-foreground">{formatRupiah(pointDiscount)}</span>
          </p>
        </div>
      )}

      {/* Voucher */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Ticket className="h-3.5 w-3.5" /> Voucher
        </p>
        {appliedVoucher ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">Voucher {appliedVoucher.code}</p>
              <p className="text-xs text-muted-foreground">
                potongan {formatRupiah(voucherDiscount)}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={removeVoucher}
              aria-label="Lepas voucher"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <>
            <div className="flex gap-2">
              <Input
                placeholder="Kode voucher"
                value={voucherInput}
                onChange={(e) => {
                  setVoucherInput(e.target.value);
                  setVoucherError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void applyVoucher();
                  }
                }}
                className="uppercase"
                aria-label="Kode voucher"
              />
              <Button
                variant="outline"
                className="shrink-0"
                onClick={() => void applyVoucher()}
                disabled={!voucherInput.trim()}
              >
                Pakai
              </Button>
            </div>
            {voucherError && <p className="text-xs text-destructive">{voucherError}</p>}
          </>
        )}
      </div>

      {/* Diskon manual */}
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-muted-foreground">Diskon</p>
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          placeholder="Diskon Rp (opsional)"
          value={discountInput}
          onChange={(e) => setDiscountInput(e.target.value)}
          aria-label="Diskon Rp"
        />
      </div>

      {/* Pajak & biaya layanan */}
      {chargesAvailable && (
        <div className="flex items-center justify-between rounded-lg border px-3 py-2.5">
          <div className="min-w-0 pr-2">
            <p className="text-sm font-medium">Kenakan pajak & layanan</p>
            <p className="text-xs text-muted-foreground">
              Pajak {taxPercent}% · Layanan {servicePercent}%
            </p>
          </div>
          <Switch
            checked={applyTax}
            onCheckedChange={setApplyTax}
            aria-label="Kenakan pajak dan biaya layanan"
          />
        </div>
      )}

      <Button
        className="h-12 w-full text-base lg:h-10 lg:text-sm"
        size="lg"
        onClick={checkout}
        disabled={cart.length === 0 || createSale.isPending}
      >
        {createSale.isPending ? "Memproses..." : `Bayar ${formatRupiah(grandTotal)}`}
      </Button>
    </>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_400px]">
      {/* Produk list */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari produk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              aria-label="Cari produk"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 thin-scroll">
            {categories.map((c) => (
              <Button
                key={c}
                variant={category === c ? "default" : "outline"}
                size="sm"
                className="shrink-0"
                onClick={() => setCategory(c)}
              >
                {c}
              </Button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <ShoppingBag className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Tidak ada produk. Tambahkan dulu di menu Produk & Resep.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {filtered.map((p) => (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                className="card-hover flex flex-col items-start gap-2 rounded-xl border bg-card p-4 text-left"
                aria-label={`Tambah ${p.name} ke keranjang`}
              >
                <span className="text-3xl leading-none" aria-hidden>
                  {p.emoji}
                </span>
                <span className="line-clamp-2 min-h-10 text-sm font-medium leading-snug">
                  {p.name}
                </span>
                <div className="flex w-full items-center justify-between">
                  <span className="text-sm font-bold text-primary">
                    {formatRupiah(p.sellingPrice)}
                  </span>
                  <Badge variant="secondary" className="text-[10px]">
                    {p.category}
                  </Badge>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Keranjang desktop */}
      <div className="hidden lg:block">
        <Card className="flex h-fit flex-col lg:sticky lg:top-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4" /> Keranjang
              </span>
              {cart.length > 0 && <Badge>{cartCount} item</Badge>}
            </CardTitle>
            <CardDescription>Klik produk untuk menambahkan</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">{cartBody}</CardContent>
        </Card>
      </div>

      {/* Bilah checkout mengapung — hanya ponsel */}
      {cart.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 px-4 pb-3 lg:hidden">
          <div className="pointer-events-auto mx-auto flex w-full max-w-lg items-center justify-between gap-3 rounded-2xl border bg-card p-3 shadow-lg">
            <div className="min-w-0 pl-1">
              <p className="text-xs text-muted-foreground">{cartCount} item di keranjang</p>
              <p className="truncate text-lg font-bold text-primary">{formatRupiah(grandTotal)}</p>
            </div>
            <Button onClick={() => setCartOpen(true)} className="h-11 shrink-0">
              Lihat Keranjang <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Sheet keranjang — hanya ponsel */}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent
          side="bottom"
          className="flex max-h-[92vh] flex-col gap-0 overflow-hidden rounded-t-2xl p-0"
        >
          <SheetTitle className="sr-only">Keranjang kasir</SheetTitle>
          <SheetDescription className="sr-only">
            Atur jumlah produk, metode pembayaran, lalu bayar
          </SheetDescription>
          <div className="mx-auto mt-1 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/30" aria-hidden />
          <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-3">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <ShoppingBag className="h-4 w-4" /> Keranjang
            </h2>
            {cart.length > 0 && <Badge>{cartCount} item</Badge>}
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {cartBody}
          </div>
        </SheetContent>
      </Sheet>

      {/* Struk dialog */}
      <Dialog open={receiptOpen} onOpenChange={setReceiptOpen}>
        <DialogContent className="max-w-sm print:max-w-none print:border-0">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CircleCheck className="h-5 w-5 text-primary" /> Transaksi Berhasil
            </DialogTitle>
            <DialogDescription>Struk sudah tersimpan di sistem</DialogDescription>
          </DialogHeader>
          {receipt && (
            <div className="receipt-paper rounded-lg border p-5 font-mono text-[13px] leading-relaxed text-foreground">
              <div className="text-center">
                <p className="text-sm font-bold">SCALEUP</p>
                <p className="text-[11px] opacity-70">Kopi & Kedai UMKM</p>
                <p className="text-[11px] opacity-70">Jakarta Selatan</p>
              </div>
              <Separator className="my-3 border-dashed" />
              <div className="flex justify-between text-[11px] opacity-70">
                <span>{receipt.invoiceNo}</span>
                <span>{formatDateTime(receipt.createdAt)}</span>
              </div>
              {currentUser?.name || receipt.userName ? (
                <p className="text-[11px] opacity-70">
                  Kasir: {currentUser?.name ?? receipt.userName}
                </p>
              ) : null}
              {receipt.tableName ? (
                <p className="text-[11px] opacity-70">Meja: {receipt.tableName}</p>
              ) : null}
              {receipt.customerName ? (
                <p className="text-[11px] opacity-70">Pelanggan: {receipt.customerName}</p>
              ) : null}
              <Separator className="my-3 border-dashed" />
              <div className="space-y-1.5">
                {receipt.items.map((it) => (
                  <div key={it.id} className="flex justify-between gap-2">
                    <span className="min-w-0 truncate">
                      {it.productName} x{formatNumber(it.qty)}
                    </span>
                    <span className="shrink-0 font-medium">
                      {formatRupiah(it.price * it.qty)}
                    </span>
                  </div>
                ))}
              </div>
              <Separator className="my-3 border-dashed" />
              <div className="space-y-1">
                <div className="flex justify-between text-[12px]">
                  <span>Subtotal</span>
                  <span>{formatRupiah(receiptSubtotal)}</span>
                </div>
                {(receipt.discount ?? 0) > 0 && (
                  <div className="flex justify-between text-[11px] opacity-70">
                    <span>Diskon</span>
                    <span>-{formatRupiah(receipt.discount ?? 0)}</span>
                  </div>
                )}
                {receipt.voucherCode && (receipt.voucherDiscount ?? 0) > 0 && (
                  <div className="flex justify-between text-[11px] opacity-70">
                    <span>Voucher ({receipt.voucherCode})</span>
                    <span>-{formatRupiah(receipt.voucherDiscount ?? 0)}</span>
                  </div>
                )}
                {(receipt.redeemedPoints ?? 0) > 0 && (
                  <div className="flex justify-between text-[11px] opacity-70">
                    <span>Poin ({formatNumber(receipt.redeemedPoints ?? 0)} poin)</span>
                    <span>-{formatRupiah((receipt.redeemedPoints ?? 0) * POINT_VALUE)}</span>
                  </div>
                )}
                {(receipt.tax ?? 0) > 0 && (
                  <div className="flex justify-between text-[11px] opacity-70">
                    <span>Pajak</span>
                    <span>{formatRupiah(receipt.tax ?? 0)}</span>
                  </div>
                )}
                {(receipt.serviceCharge ?? 0) > 0 && (
                  <div className="flex justify-between text-[11px] opacity-70">
                    <span>Biaya Layanan</span>
                    <span>{formatRupiah(receipt.serviceCharge ?? 0)}</span>
                  </div>
                )}
              </div>
              <div className="mt-1.5 flex justify-between font-bold">
                <span>TOTAL</span>
                <span>{formatRupiah(receipt.total)}</span>
              </div>
              <div className="flex justify-between text-[11px] opacity-70">
                <span>Bayar ({payLabel})</span>
                <span>
                  {receipt.paymentMethod === "cash" && Number(receiptCashPaid) > 0
                    ? formatRupiah(Number(receiptCashPaid))
                    : formatRupiah(receipt.total)}
                </span>
              </div>
              {receipt.paymentMethod === "cash" && Number(receiptCashPaid) > 0 && (
                <div className="flex justify-between text-[11px] opacity-70">
                  <span>Kembalian</span>
                  <span>{formatRupiah(Math.max(0, Number(receiptCashPaid) - receipt.total))}</span>
                </div>
              )}
              {receipt.customerId && (
                <div className="mt-1.5 flex justify-between text-[11px]">
                  <span>Poin didapat</span>
                  <span className="font-medium">
                    +{formatNumber(Math.floor(receipt.total / POINT_EARN_PER))}
                  </span>
                </div>
              )}
              <Separator className="my-3 border-dashed" />
              <p className="text-center text-[11px] opacity-70">
                Terima kasih sudah berjualan, selamat scale up!
              </p>
            </div>
          )}
          <div className="flex gap-2 print:hidden">
            <Button variant="outline" className="flex-1" onClick={() => setReceiptOpen(false)}>
              Tutup
            </Button>
            <Button className="flex-1" onClick={printReceipt}>
              <Printer className="h-4 w-4" /> Cetak Struk
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Stok habis warning via API error */}
      {createSale.isError && (
        <Alert variant="destructive" className="hidden">
          <TriangleAlert className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{createSale.error.message}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
