"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { jfetch, useSettings, useUpdateSettings } from "@/lib/api";
import type { AppUser, Voucher } from "@/lib/types";
import { formatRupiah, formatNumber, formatDate, formatPercent, toLocalInputDate } from "@/lib/format";
import { useIsOwner, useCurrentUser } from "@/lib/auth-client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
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
  Percent,
  Users,
  Ticket,
  DatabaseBackup,
  Download,
  Upload,
  FileDown,
  Plus,
  Pencil,
  Trash2,
  TriangleAlert,
} from "lucide-react";

// ===== Helper download =====

async function downloadBlob(res: Response, filename: string) {
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function filenameFrom(res: Response, fallback: string): string {
  const cd = res.headers.get("Content-Disposition");
  if (cd) {
    const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
    if (m?.[1]) return m[1];
  }
  return fallback;
}

const CSV_EXPORTS = [
  { type: "sales", label: "Transaksi (sales)" },
  { type: "cashflow", label: "Arus Kas (cashflow)" },
  { type: "products", label: "Produk (products)" },
  { type: "ingredients", label: "Bahan Baku (ingredients)" },
  { type: "purchases", label: "Pembelian (purchases)" },
  { type: "customers", label: "Pelanggan (customers)" },
] as const;

interface VoucherForm {
  code: string;
  type: "percent" | "fixed";
  value: string;
  minSpend: string;
  isActive: boolean;
  expiresAt: string;
}

function emptyVoucherForm(): VoucherForm {
  return { code: "", type: "percent", value: "", minSpend: "0", isActive: true, expiresAt: "" };
}

interface UserForm {
  name: string;
  username: string;
  password: string;
  role: "owner" | "kasir";
}

function emptyUserForm(): UserForm {
  return { name: "", username: "", password: "", role: "kasir" };
}

export function PengaturanModule() {
  const qc = useQueryClient();
  const isOwner = useIsOwner();
  const currentUser = useCurrentUser();
  const { toast } = useToast();

  // ===== Pajak & biaya layanan =====
  const { data: settings, isLoading: settingsLoading } = useSettings();
  const updateSettings = useUpdateSettings();
  const [tax, setTax] = useState("");
  const [service, setService] = useState("");

  useEffect(() => {
    if (settings) {
      setTax(String(settings.taxPercent));
      setService(String(settings.servicePercent));
    }
  }, [settings]);

  const saveSettings = () => {
    const taxPercent = Math.min(20, Math.max(0, Number(tax) || 0));
    const servicePercent = Math.min(15, Math.max(0, Number(service) || 0));
    updateSettings.mutate(
      { taxPercent, servicePercent },
      {
        onSuccess: () => toast({ title: "Pengaturan disimpan" }),
        onError: (e: Error) =>
          toast({ title: "Gagal menyimpan pengaturan", description: e.message, variant: "destructive" }),
      }
    );
  };

  // ===== Pengguna =====
  const { data: users, isLoading: usersLoading } = useQuery<AppUser[]>({
    queryKey: ["users"],
    queryFn: () => jfetch<AppUser[]>("/api/users"),
    enabled: isOwner,
  });
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [userForm, setUserForm] = useState<UserForm>(emptyUserForm());
  const [deleteUserTarget, setDeleteUserTarget] = useState<AppUser | null>(null);

  const createUser = useMutation({
    mutationFn: (data: UserForm) =>
      jfetch<{ user: AppUser }>("/api/users", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      setAddUserOpen(false);
      setUserForm(emptyUserForm());
      toast({ title: "Pengguna ditambahkan" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menambah pengguna", description: e.message, variant: "destructive" }),
  });

  const deleteUser = useMutation({
    mutationFn: (id: string) => jfetch<{ ok: boolean }>(`/api/users/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      toast({ title: "Pengguna dihapus" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menghapus pengguna", description: e.message, variant: "destructive" }),
  });

  const submitUser = () => {
    const username = userForm.username.trim().toLowerCase();
    if (!userForm.name.trim()) {
      toast({ title: "Nama wajib diisi", variant: "destructive" });
      return;
    }
    if (username.length < 3) {
      toast({ title: "Username minimal 3 karakter", variant: "destructive" });
      return;
    }
    if (userForm.password.length < 6) {
      toast({ title: "Password minimal 6 karakter", variant: "destructive" });
      return;
    }
    createUser.mutate({ ...userForm, username, name: userForm.name.trim() });
  };

  // ===== Voucher =====
  const { data: vouchers, isLoading: vouchersLoading } = useQuery<Voucher[]>({
    queryKey: ["vouchers"],
    queryFn: () => jfetch<Voucher[]>("/api/vouchers"),
  });
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [voucherForm, setVoucherForm] = useState<VoucherForm>(emptyVoucherForm());
  const [deleteVoucherTarget, setDeleteVoucherTarget] = useState<Voucher | null>(null);

  const createVoucher = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      jfetch<{ voucher: Voucher }>("/api/vouchers", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vouchers"] });
      setVoucherOpen(false);
      toast({ title: "Voucher ditambahkan" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menambah voucher", description: e.message, variant: "destructive" }),
  });

  const updateVoucher = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      jfetch<{ voucher: Voucher }>(`/api/vouchers/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vouchers"] });
      setVoucherOpen(false);
      toast({ title: "Voucher diperbarui" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal memperbarui voucher", description: e.message, variant: "destructive" }),
  });

  const deleteVoucher = useMutation({
    mutationFn: (id: string) => jfetch<{ ok: boolean }>(`/api/vouchers/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vouchers"] });
      toast({ title: "Voucher dihapus" });
    },
    onError: (e: Error) =>
      toast({ title: "Gagal menghapus voucher", description: e.message, variant: "destructive" }),
  });

  const openVoucherCreate = () => {
    setEditingVoucher(null);
    setVoucherForm(emptyVoucherForm());
    setVoucherOpen(true);
  };

  const openVoucherEdit = (v: Voucher) => {
    setEditingVoucher(v);
    setVoucherForm({
      code: v.code,
      type: v.type,
      value: String(v.value),
      minSpend: String(v.minSpend),
      isActive: v.isActive,
      expiresAt: v.expiresAt ? toLocalInputDate(new Date(v.expiresAt)) : "",
    });
    setVoucherOpen(true);
  };

  const submitVoucher = () => {
    const code = voucherForm.code.trim().toUpperCase();
    const value = Number(voucherForm.value);
    if (!code) {
      toast({ title: "Kode voucher wajib diisi", variant: "destructive" });
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      toast({ title: "Nilai voucher harus lebih dari 0", variant: "destructive" });
      return;
    }
    if (voucherForm.type === "percent" && value > 100) {
      toast({ title: "Voucher persen maksimal 100", variant: "destructive" });
      return;
    }
    const payload: Record<string, unknown> = {
      code,
      type: voucherForm.type,
      value,
      minSpend: Number(voucherForm.minSpend) || 0,
      isActive: voucherForm.isActive,
      expiresAt: voucherForm.expiresAt
        ? new Date(voucherForm.expiresAt).toISOString()
        : null,
    };
    if (editingVoucher) {
      updateVoucher.mutate({ id: editingVoucher.id, data: payload });
    } else {
      createVoucher.mutate(payload);
    }
  };

  const voucherPending = createVoucher.isPending || updateVoucher.isPending;

  const voucherLabel = (v: Voucher) =>
    v.type === "percent" ? `${formatNumber(v.value)}%` : formatRupiah(v.value);

  // ===== Backup & ekspor =====
  const [downloadingBackup, setDownloadingBackup] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [restoreParsed, setRestoreParsed] = useState<Record<string, unknown> | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);

  const downloadBackup = async () => {
    setDownloadingBackup(true);
    try {
      const res = await fetch("/api/backup");
      if (!res.ok) throw new Error("Gagal membuat backup");
      await downloadBlob(
        res,
        filenameFrom(res, `scaleup-backup-${toLocalInputDate(new Date())}.json`)
      );
      toast({ title: "Backup diunduh", description: "Simpan file di tempat yang aman." });
    } catch (e) {
      toast({
        title: "Gagal mengunduh backup",
        description: e instanceof Error ? e.message : undefined,
        variant: "destructive",
      });
    } finally {
      setDownloadingBackup(false);
    }
  };

  const restoreMutation = useMutation({
    mutationFn: (data: unknown) =>
      jfetch<{ ok: boolean; message: string }>("/api/backup", {
        method: "POST",
        body: JSON.stringify({ data }),
      }),
    onSuccess: () => {
      qc.invalidateQueries();
      toast({ title: "Backup berhasil dipulihkan", description: "Halaman akan dimuat ulang." });
      setTimeout(() => window.location.reload(), 900);
    },
    onError: (e: Error) =>
      toast({ title: "Gagal memulihkan backup", description: e.message, variant: "destructive" }),
  });

  const onRestoreFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // agar file yang sama bisa dipilih ulang
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Record<string, unknown>;
        setRestoreParsed(parsed);
        setRestoreOpen(true);
      } catch {
        toast({
          title: "File tidak valid",
          description: "Pastikan file adalah backup JSON dari aplikasi ini.",
          variant: "destructive",
        });
      }
    };
    reader.onerror = () => {
      toast({ title: "Gagal membaca file", variant: "destructive" });
    };
    reader.readAsText(file);
  };

  const exportCsv = async (type: string) => {
    setExporting(type);
    try {
      const res = await fetch(`/api/export/csv?type=${type}`);
      if (!res.ok) throw new Error("Ekspor gagal");
      await downloadBlob(res, filenameFrom(res, `scaleup-${type}-${toLocalInputDate(new Date())}.csv`));
    } catch (e) {
      toast({
        title: "Gagal mengekspor CSV",
        description: e instanceof Error ? e.message : undefined,
        variant: "destructive",
      });
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* ===== Pajak & Biaya Layanan ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Percent className="h-4 w-4 text-muted-foreground" /> Pajak &amp; Biaya Layanan
          </CardTitle>
          <CardDescription>
            Otomatis ditambahkan ke total setiap transaksi kasir.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {settingsLoading ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
            </div>
          ) : isOwner ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="settings-tax">Pajak (%)</Label>
                  <Input
                    id="settings-tax"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={20}
                    step={0.5}
                    value={tax}
                    onChange={(e) => setTax(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">0 - 20%, contoh: 11 untuk PPN.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="settings-service">Biaya Layanan (%)</Label>
                  <Input
                    id="settings-service"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={15}
                    step={0.5}
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">0 - 15%, contoh: 5.</p>
                </div>
              </div>
              <Button onClick={saveSettings} disabled={updateSettings.isPending}>
                {updateSettings.isPending ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Pajak</p>
                  <p className="text-lg font-semibold">{formatPercent(settings?.taxPercent ?? 0)}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Biaya Layanan</p>
                  <p className="text-lg font-semibold">
                    {formatPercent(settings?.servicePercent ?? 0)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Hanya pemilik yang bisa mengubah.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ===== Pengguna ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-muted-foreground" /> Pengguna
          </CardTitle>
          <CardDescription>
            {isOwner
              ? "Kelola akun kasir dan pemilik beserta perannya."
              : "Khusus pemilik."}
          </CardDescription>
        </CardHeader>
        {isOwner && (
          <CardContent className="space-y-4">
            <div className="flex justify-end">
              <Button onClick={() => setAddUserOpen(true)}>
                <Plus className="h-4 w-4" /> Tambah Pengguna
              </Button>
            </div>

            {usersLoading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-14 rounded-lg" />
                ))}
              </div>
            ) : (users ?? []).length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Belum ada pengguna lain.
              </p>
            ) : (
              <div className="divide-y rounded-lg border">
                {(users ?? []).map((u) => (
                  <div key={u.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{u.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">@{u.username}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={u.role === "owner" ? "default" : "secondary"} className="text-[10px]">
                        {u.role === "owner" ? "Pemilik" : "Kasir"}
                      </Badge>
                      {u.username !== currentUser?.username && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setDeleteUserTarget(u)}
                          aria-label={`Hapus pengguna ${u.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* ===== Voucher & Promo ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Ticket className="h-4 w-4 text-muted-foreground" /> Voucher &amp; Promo
          </CardTitle>
          <CardDescription>
            Kode promo yang bisa dipakai pelanggan saat transaksi kasir.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isOwner && (
            <div className="flex justify-end">
              <Button onClick={openVoucherCreate}>
                <Plus className="h-4 w-4" /> Tambah Voucher
              </Button>
            </div>
          )}

          {vouchersLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-12 rounded-lg" />
              ))}
            </div>
          ) : (vouchers ?? []).length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Belum ada voucher. Buat promo untuk menarik pelanggan.
            </p>
          ) : (
            <div className="divide-y rounded-lg border">
              {(vouchers ?? []).map((v) => (
                <div key={v.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                  <Badge variant="outline" className="font-mono text-xs">
                    {v.code}
                  </Badge>
                  <span className="text-sm font-semibold">{voucherLabel(v)}</span>
                  {v.minSpend > 0 && (
                    <span className="text-xs text-muted-foreground">
                      Min. belanja {formatRupiah(v.minSpend)}
                    </span>
                  )}
                  <Badge variant={v.isActive ? "default" : "outline"} className="text-[10px]">
                    {v.isActive ? "Aktif" : "Nonaktif"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">dipakai {v.usageCount}x</span>
                  {v.expiresAt && (
                    <span className="text-xs text-muted-foreground">
                      s.d. {formatDate(v.expiresAt)}
                    </span>
                  )}
                  {isOwner && (
                    <div className="ml-auto flex shrink-0 gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openVoucherEdit(v)}
                        aria-label={`Edit voucher ${v.code}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteVoucherTarget(v)}
                        aria-label={`Hapus voucher ${v.code}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ===== Backup & Ekspor ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <DatabaseBackup className="h-4 w-4 text-muted-foreground" /> Backup &amp; Ekspor
          </CardTitle>
          <CardDescription>
            Simpan salinan data atau ekspor laporan ke CSV untuk Excel / Spreadsheet.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {isOwner && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={downloadBackup}
                disabled={downloadingBackup || restoreMutation.isPending}
              >
                <Download className="h-4 w-4" />
                {downloadingBackup ? "Menyiapkan..." : "Unduh Backup JSON"}
              </Button>
              <Button
                variant="outline"
                onClick={() => restoreInputRef.current?.click()}
                disabled={downloadingBackup || restoreMutation.isPending}
              >
                <Upload className="h-4 w-4" />
                {restoreMutation.isPending ? "Memulihkan..." : "Pulihkan Backup"}
              </Button>
              <input
                ref={restoreInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={onRestoreFile}
                aria-label="Pilih file backup JSON"
              />
            </div>
          )}

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <FileDown className="h-3.5 w-3.5" /> Ekspor CSV
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CSV_EXPORTS.map((c) => (
                <Button
                  key={c.type}
                  variant="outline"
                  size="sm"
                  className="justify-start gap-2"
                  onClick={() => exportCsv(c.type)}
                  disabled={exporting !== null}
                >
                  <FileDown className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {exporting === c.type ? "Mengunduh..." : c.label}
                  </span>
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ===== Dialog tambah pengguna ===== */}
      <Dialog
        open={addUserOpen}
        onOpenChange={(o) => {
          setAddUserOpen(o);
          if (!o) setUserForm(emptyUserForm());
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Pengguna</DialogTitle>
            <DialogDescription>
              Buat akun kasir atau pemilik tambahan untuk aplikasi ini.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="user-name">Nama</Label>
              <Input
                id="user-name"
                value={userForm.name}
                onChange={(e) => setUserForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="cth: Rina Kasir"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-username">Username</Label>
              <Input
                id="user-username"
                value={userForm.username}
                onChange={(e) => setUserForm((f) => ({ ...f, username: e.target.value }))}
                placeholder="cth: rina"
              />
              <p className="text-xs text-muted-foreground">Minimal 3 karakter, huruf kecil.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-password">Password</Label>
              <Input
                id="user-password"
                type="password"
                value={userForm.password}
                onChange={(e) => setUserForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="Minimal 6 karakter"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Peran</Label>
              <Select
                value={userForm.role}
                onValueChange={(v) => setUserForm((f) => ({ ...f, role: v === "owner" ? "owner" : "kasir" }))}
              >
                <SelectTrigger className="w-full" aria-label="Peran pengguna">
                  <SelectValue placeholder="Pilih peran" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kasir">Kasir</SelectItem>
                  <SelectItem value="owner">Pemilik</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddUserOpen(false)}>
              Batal
            </Button>
            <Button onClick={submitUser} disabled={createUser.isPending}>
              {createUser.isPending ? "Menyimpan..." : "Tambah"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Dialog voucher ===== */}
      <Dialog
        open={voucherOpen}
        onOpenChange={(o) => {
          setVoucherOpen(o);
          if (!o) setEditingVoucher(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingVoucher ? "Edit Voucher" : "Tambah Voucher"}</DialogTitle>
            <DialogDescription>
              Voucher aktif otomatis bisa dipakai pelanggan di halaman kasir.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-96 space-y-3 overflow-y-auto thin-scroll pr-1">
            <div className="space-y-1.5">
              <Label htmlFor="voucher-code">Kode</Label>
              <Input
                id="voucher-code"
                value={voucherForm.code}
                onChange={(e) => setVoucherForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="cth: PROMO10"
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tipe</Label>
              <Select
                value={voucherForm.type}
                onValueChange={(v) =>
                  setVoucherForm((f) => ({ ...f, type: v === "fixed" ? "fixed" : "percent" }))
                }
              >
                <SelectTrigger className="w-full" aria-label="Tipe voucher">
                  <SelectValue placeholder="Pilih tipe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">Persen</SelectItem>
                  <SelectItem value="fixed">Nominal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="voucher-value">
                {voucherForm.type === "percent" ? "Nilai persen (1-100)" : "Nominal potongan (Rp)"}
              </Label>
              <Input
                id="voucher-value"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={voucherForm.value}
                onChange={(e) => setVoucherForm((f) => ({ ...f, value: e.target.value }))}
                placeholder={voucherForm.type === "percent" ? "10" : "5000"}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="voucher-minspend">Minimal belanja (Rp, 0 = tanpa syarat)</Label>
              <Input
                id="voucher-minspend"
                type="number"
                inputMode="numeric"
                min={0}
                value={voucherForm.minSpend}
                onChange={(e) => setVoucherForm((f) => ({ ...f, minSpend: e.target.value }))}
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="voucher-exp">Kedaluwarsa (opsional)</Label>
              <Input
                id="voucher-exp"
                type="date"
                value={voucherForm.expiresAt}
                onChange={(e) => setVoucherForm((f) => ({ ...f, expiresAt: e.target.value }))}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="min-w-0 pr-3">
                <Label htmlFor="voucher-active">Voucher aktif</Label>
                <p className="text-xs text-muted-foreground">
                  Voucher nonaktif tidak bisa dipakai di kasir.
                </p>
              </div>
              <Switch
                id="voucher-active"
                checked={voucherForm.isActive}
                onCheckedChange={(c) => setVoucherForm((f) => ({ ...f, isActive: c }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVoucherOpen(false)}>
              Batal
            </Button>
            <Button onClick={submitVoucher} disabled={voucherPending}>
              {voucherPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Konfirmasi hapus pengguna ===== */}
      <AlertDialog open={!!deleteUserTarget} onOpenChange={(o) => !o && setDeleteUserTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus pengguna?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteUserTarget?.name} (@{deleteUserTarget?.username}) tidak akan bisa login lagi.
              Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleteUserTarget) {
                  deleteUser.mutate(deleteUserTarget.id);
                }
                setDeleteUserTarget(null);
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ===== Konfirmasi hapus voucher ===== */}
      <AlertDialog
        open={!!deleteVoucherTarget}
        onOpenChange={(o) => !o && setDeleteVoucherTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus voucher?</AlertDialogTitle>
            <AlertDialogDescription>
              Kode {deleteVoucherTarget?.code} tidak bisa dipakai lagi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleteVoucherTarget) {
                  deleteVoucher.mutate(deleteVoucherTarget.id);
                }
                setDeleteVoucherTarget(null);
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ===== Peringatan keras pulihkan backup ===== */}
      <AlertDialog open={restoreOpen} onOpenChange={setRestoreOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <TriangleAlert className="h-5 w-5 text-destructive" /> Pulihkan backup?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Pulihkan akan MENGGANTI seluruh data saat ini (termasuk akun). Lanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={restoreMutation.isPending}
              onClick={() => {
                if (restoreParsed) {
                  restoreMutation.mutate(restoreParsed.data ?? restoreParsed);
                }
                setRestoreOpen(false);
              }}
            >
              Ya, Pulihkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
