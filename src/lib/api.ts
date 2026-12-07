"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  Product,
  Ingredient,
  Sale,
  Cashflow,
  StockMovement,
  DashboardStats,
  AiPricingResponse,
  AiInsightsResponse,
  AppSettings,
} from "./types";

async function jfetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request gagal (${res.status})`);
  }
  return res.json() as Promise<T>;
}

/** Helper fetch JSON untuk pemakaian internal modul. */
export { jfetch };

const jsonBody = (data: unknown) => ({ body: JSON.stringify(data) });

// ============ PRODUCTS ============

export function useProducts() {
  return useQuery<Product[]>({
    queryKey: ["products"],
    queryFn: () => jfetch<Product[]>("/api/products"),
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Partial<Product>, "recipeItems"> & { recipeItems?: { ingredientId: string; quantity: number }[] }) =>
      jfetch<{ product: Product }>("/api/products", { method: "POST", ...jsonBody(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Omit<Partial<Product>, "recipeItems"> & { recipeItems?: { ingredientId: string; quantity: number }[] }) =>
      jfetch<{ product: Product }>(`/api/products/${id}`, { method: "PATCH", ...jsonBody(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => jfetch<{ ok: boolean }>(`/api/products/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ============ INGREDIENTS ============

export function useIngredients() {
  return useQuery<Ingredient[]>({
    queryKey: ["ingredients"],
    queryFn: () => jfetch<Ingredient[]>("/api/ingredients"),
  });
}

export function useCreateIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Ingredient>) =>
      jfetch<{ ingredient: Ingredient }>("/api/ingredients", { method: "POST", ...jsonBody(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ingredients"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Partial<Ingredient>) =>
      jfetch<{ ingredient: Ingredient }>(`/api/ingredients/${id}`, { method: "PATCH", ...jsonBody(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ingredients"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => jfetch<{ ok: boolean }>(`/api/ingredients/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ingredients"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export interface RestockInput {
  type: "in" | "out" | "adjust";
  quantity: number;
  note?: string;
  newCostPerUnit?: number;
}

export function useRestockIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & RestockInput) =>
      jfetch<{ ingredient: Ingredient }>(`/api/ingredients/${id}/restock`, { method: "POST", ...jsonBody(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ingredients"] });
      qc.invalidateQueries({ queryKey: ["stock-movements"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useStockMovements() {
  return useQuery<StockMovement[]>({
    queryKey: ["stock-movements"],
    queryFn: () => jfetch<StockMovement[]>("/api/stock-movements"),
  });
}

// ============ SALES ============

export interface CreateSaleInput {
  items: { productId: string; qty: number }[];
  paymentMethod: string;
  channel?: string;
  customerName?: string;
  discount?: number;
}

export function useSales(days?: number) {
  return useQuery<Sale[]>({
    queryKey: ["sales", days ?? "all"],
    queryFn: () => jfetch<Sale[]>(`/api/sales${days ? `?days=${days}` : ""}`),
  });
}

export function useCreateSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSaleInput) =>
      jfetch<{ sale: Sale }>("/api/sales", { method: "POST", ...jsonBody(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["cashflow"] });
      qc.invalidateQueries({ queryKey: ["ingredients"] });
      qc.invalidateQueries({ queryKey: ["profit-loss"] });
    },
  });
}

export function useDeleteSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => jfetch<{ ok: boolean }>(`/api/sales/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["cashflow"] });
      qc.invalidateQueries({ queryKey: ["ingredients"] });
      qc.invalidateQueries({ queryKey: ["stock-movements"] });
      qc.invalidateQueries({ queryKey: ["profit-loss"] });
    },
  });
}

// ============ CASHFLOW ============

export function useCashflow(days?: number) {
  return useQuery<Cashflow[]>({
    queryKey: ["cashflow", days ?? "all"],
    queryFn: () => jfetch<Cashflow[]>(`/api/cashflow${days ? `?days=${days}` : ""}`),
  });
}

export function useCreateCashflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Cashflow>) =>
      jfetch<{ cashflow: Cashflow }>("/api/cashflow", { method: "POST", ...jsonBody(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cashflow"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["profit-loss"] });
    },
  });
}

export function useUpdateCashflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Partial<Cashflow>) =>
      jfetch<{ cashflow: Cashflow }>(`/api/cashflow/${id}`, { method: "PATCH", ...jsonBody(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cashflow"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["profit-loss"] });
    },
  });
}

export function useDeleteCashflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => jfetch<{ ok: boolean }>(`/api/cashflow/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cashflow"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["profit-loss"] });
    },
  });
}

// ============ RESET DATA (Mulai dari nol) ============

export interface ResetResult {
  ok: boolean;
  deleted: {
    sales: number;
    saleItems: number;
    cashflow: number;
    stockMovements: number;
    products: number;
    recipeItems: number;
    ingredients: number;
  };
}

export function useResetAllData() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => jfetch<ResetResult>("/api/reset", { method: "POST" }),
    onSuccess: () => {
      // Invalidate seluruh cache agar semua modul kembali ke kondisi kosong
      qc.invalidateQueries();
    },
  });
}

// ============ DASHBOARD & REPORTS ============

export function useDashboard() {
  return useQuery<DashboardStats>({
    queryKey: ["dashboard"],
    queryFn: () => jfetch<DashboardStats>("/api/dashboard"),
  });
}

export interface ProfitLossReport {
  days: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  expenses: { category: string; amount: number }[];
  totalExpenses: number;
  netProfit: number;
  transactionCount: number;
  avgMargin: number;
  dailySeries: { date: string; revenue: number; profit: number; expense: number }[];
  productBreakdown: { name: string; emoji: string; qty: number; revenue: number; profit: number }[];
  paymentBreakdown: { method: string; count: number; amount: number }[];
  previous?: {
    revenue: number;
    cogs: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
    transactionCount: number;
  };
}

export function useProfitLoss(days: number) {
  return useQuery<ProfitLossReport>({
    queryKey: ["profit-loss", days],
    queryFn: () => jfetch<ProfitLossReport>(`/api/reports/profit-loss?days=${days}`),
  });
}

// ============ AI PRICING ============

export function useRecommendPrice() {
  return useMutation({
    mutationFn: (data: {
      productName: string;
      hpp: number;
      category?: string;
      targetMarket?: string;
      competitorPrice?: number;
    }) => jfetch<AiPricingResponse>("/api/ai/recommend-price", { method: "POST", ...jsonBody(data) }),
  });
}

// ============ AI INSIGHTS ============

export function useAiInsights() {
  return useMutation({
    mutationFn: () => jfetch<AiInsightsResponse>("/api/ai/insights", { method: "POST" }),
  });
}

// ============ SETTINGS (pajak & biaya layanan) ============

export function useSettings() {
  return useQuery<AppSettings>({
    queryKey: ["settings"],
    queryFn: () => jfetch<AppSettings>("/api/settings"),
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { taxPercent: number; servicePercent: number }) =>
      jfetch<{ settings: AppSettings }>("/api/settings", { method: "PATCH", ...jsonBody(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings"] });
    },
  });
}
