"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, LogIn, ShieldCheck, Store } from "lucide-react";

export function LoginScreen() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Isi username dan password dulu");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await signIn("credentials", {
        username: username.trim(),
        password,
        redirect: false,
      });
      if (res?.error) {
        setError("Username atau password salah");
      }
      // onSuccess: session berubah, page.tsx otomatis menampilkan AppShell
    } catch {
      setError("Gagal masuk, coba lagi");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: "owner" | "kasir") => {
    setUsername(role === "owner" ? "pemilik" : "kasir");
    setPassword(role === "owner" ? "pemilik123" : "kasir123");
    setError(null);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <img src="/logo.svg" alt="Logo ScaleUP" className="h-14 w-14 rounded-xl" />
          <h1 className="text-xl font-bold">Masuk ke ScaleUP</h1>
          <p className="text-sm text-muted-foreground">
            Hitung cuan, kelola bisnis, scale up.
          </p>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Login</CardTitle>
            <CardDescription>Gunakan akun pemilik atau kasir</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  autoComplete="username"
                  placeholder="pemilik"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>

              {error && (
                <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                {loading ? "Memproses…" : "Masuk"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-dashed">
          <CardContent className="p-4 text-xs text-muted-foreground">
            <p className="mb-2 font-semibold text-foreground">Akun demo:</p>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => fillDemo("owner")}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                <span>
                  <span className="font-medium text-foreground">pemilik</span> / pemilik123 — akses penuh
                </span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo("kasir")}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent"
              >
                <Store className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span>
                  <span className="font-medium text-foreground">kasir</span> / kasir123 — kasir & penjualan
                </span>
              </button>
            </div>
            <p className="mt-2 leading-relaxed">
              Klik salah satu untuk mengisi otomatis. Ganti password di menu Pengaturan setelah masuk.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
