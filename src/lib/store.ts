"use client";

import { create } from "zustand";

export type View = "landing" | "app";

export type AppModule =
  | "dashboard"
  | "kasir"
  | "produk"
  | "hpp"
  | "stok"
  | "cashflow"
  | "laporan"
  | "riwayat"
  | "pelanggan"
  | "meja"
  | "pembelian"
  | "pengaturan";

interface AppState {
  view: View;
  module: AppModule;
  setView: (v: View) => void;
  setModule: (m: AppModule) => void;
}

export const useAppStore = create<AppState>((set) => ({
  view: "landing",
  module: "dashboard",
  setView: (view) => set({ view }),
  setModule: (module) => set({ module, view: "app" }),
}));
