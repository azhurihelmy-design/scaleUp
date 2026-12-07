// Shared types for ScaleUP app

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  stock: number;
  minStock: number;
  costPerUnit: number;
}

export interface RecipeItemWithIngredient {
  id: string;
  productId: string;
  ingredientId: string;
  quantity: number;
  ingredient?: Ingredient;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  emoji: string;
  sellingPrice: number;
  isActive: boolean;
  recipeItems?: RecipeItemWithIngredient[];
  hpp?: number;
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  productName: string;
  qty: number;
  price: number;
  cost: number;
}

export interface Sale {
  id: string;
  invoiceNo: string;
  total: number;
  profit: number;
  cost: number;
  paymentMethod: string;
  channel: string;
  customerName?: string | null;
  discount?: number;
  voucherCode?: string | null;
  voucherDiscount?: number;
  redeemedPoints?: number;
  tax?: number;
  serviceCharge?: number;
  customerId?: string | null;
  tableId?: string | null;
  tableName?: string | null;
  userName?: string | null;
  createdAt: string;
  items: SaleItem[];
}

export interface Cashflow {
  id: string;
  type: "income" | "expense";
  category: string;
  amount: number;
  note?: string | null;
  date: string;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  ingredientId: string;
  type: "in" | "out" | "adjust";
  quantity: number;
  note?: string | null;
  createdAt: string;
  ingredient?: Ingredient;
}

// Dashboard aggregates
export interface DashboardStats {
  todayOmzet: number;
  todayProfit: number;
  todayTransactions: number;
  monthOmzet: number;
  monthProfit: number;
  monthExpenses: number;
  avgMargin: number;
  totalProducts: number;
  totalIngredients: number;
  lowStockCount: number;
  dailyChart: { date: string; omzet: number; profit: number }[];
  topProducts: { name: string; emoji: string; qty: number; revenue: number }[];
  recentSales: Sale[];
  lowStockItems: Ingredient[];
}

// HPP calculation
export interface HppLine {
  ingredientId: string;
  name: string;
  unit: string;
  quantity: number;
  costPerUnit: number;
  subtotal: number;
}

export interface HppResult {
  lines: HppLine[];
  materialCost: number;
  overheadPercent: number;
  overheadCost: number;
  hpp: number;
  suggestedPrices: {
    competitive: { price: number; margin: number; profit: number };
    standard: { price: number; margin: number; profit: number };
    premium: { price: number; margin: number; profit: number };
  };
}

// AI pricing recommendation
export interface AiPricingResponse {
  productName: string;
  hpp: number;
  recommendations: {
    tier: string; // "Kompetitif" | "Standar" | "Premium"
    price: number;
    marginPercent: number;
    reasoning: string;
  }[];
  strategy: string;
  targetMarket: string;
}

// ====== FITUR BARU ======

export type AppRole = "owner" | "kasir";

export interface AppUser {
  id: string;
  username: string;
  name: string;
  role: AppRole;
  createdAt: string;
}

export interface AppSettings {
  id: string;
  taxPercent: number;
  servicePercent: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  points: number;
  createdAt: string;
}

export interface CafeTable {
  id: string;
  name: string;
  seats: number;
  status: "kosong" | "terisi";
}

export interface Supplier {
  id: string;
  name: string;
  phone?: string | null;
  note?: string | null;
}

export interface PurchaseItem {
  id: string;
  purchaseId: string;
  ingredientId: string;
  ingredientName: string;
  qty: number;
  unitCost: number;
}

export interface Purchase {
  id: string;
  supplierId?: string | null;
  supplierName: string;
  total: number;
  note?: string | null;
  createdAt: string;
  items: PurchaseItem[];
}

export interface Voucher {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minSpend: number;
  isActive: boolean;
  expiresAt?: string | null;
  usageCount: number;
}

export interface AiInsight {
  type: "info" | "success" | "warning";
  title: string;
  message: string;
}

export interface AiInsightsResponse {
  insights: AiInsight[];
  source: "ai" | "fallback";
}
