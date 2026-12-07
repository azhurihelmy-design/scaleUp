import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse } from "@/lib/api-helpers";
import { localDayKey, startOfMonth, startOfToday } from "@/lib/date-utils";
import { requireUser } from "@/lib/require-auth";

// GET /api/dashboard — ringkasan statistik untuk halaman utama
export async function GET() {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const now = new Date();
    const todayStart = startOfToday(now);
    const monthStart = startOfMonth(now);
    const chartStart = new Date(now);
    chartStart.setDate(chartStart.getDate() - 13);
    chartStart.setHours(0, 0, 0, 0);
    const topStart = new Date(now);
    topStart.setDate(topStart.getDate() - 30);
    topStart.setHours(0, 0, 0, 0);

    const [
      todaySales,
      monthSales,
      monthExpenseAgg,
      totalProducts,
      totalIngredients,
      ingredients,
      chartSales,
      topSaleItems,
      recentSales,
    ] = await Promise.all([
      db.sale.findMany({
        where: { createdAt: { gte: todayStart } },
        select: { total: true, profit: true },
      }),
      db.sale.findMany({
        where: { createdAt: { gte: monthStart } },
        select: { total: true, profit: true },
      }),
      db.cashflow.aggregate({
        _sum: { amount: true },
        where: { type: "expense", date: { gte: monthStart } },
      }),
      db.product.count(),
      db.ingredient.count(),
      db.ingredient.findMany({ orderBy: { stock: "asc" } }),
      db.sale.findMany({
        where: { createdAt: { gte: chartStart } },
        select: { total: true, profit: true, createdAt: true },
      }),
      db.saleItem.findMany({
        where: { sale: { createdAt: { gte: topStart } } },
        select: {
          productName: true,
          qty: true,
          price: true,
          product: { select: { emoji: true } },
        },
      }),
      db.sale.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { items: true },
      }),
    ]);

    const todayOmzet = Math.round(todaySales.reduce((sum, s) => sum + s.total, 0));
    const todayProfit = Math.round(todaySales.reduce((sum, s) => sum + s.profit, 0));
    const monthOmzet = Math.round(monthSales.reduce((sum, s) => sum + s.total, 0));
    const monthProfit = Math.round(monthSales.reduce((sum, s) => sum + s.profit, 0));
    const monthExpenses = Math.round(monthExpenseAgg._sum.amount ?? 0);
    const avgMargin = todayOmzet > 0 ? Math.round((todayProfit / todayOmzet) * 1000) / 10 : 0;

    // stok bahan di bawah / sama dengan minimum
    const lowStock = ingredients.filter((ing) => ing.stock <= ing.minStock);
    const lowStockItems = lowStock.slice(0, 8);

    // grafik 14 hari terakhir (termasuk hari ini), zero-filled
    const chartMap = new Map<string, { omzet: number; profit: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      chartMap.set(localDayKey(d), { omzet: 0, profit: 0 });
    }
    for (const sale of chartSales) {
      const entry = chartMap.get(localDayKey(new Date(sale.createdAt)));
      if (entry) {
        entry.omzet += sale.total;
        entry.profit += sale.profit;
      }
    }
    const dailyChart = Array.from(chartMap.entries()).map(([date, v]) => ({
      date,
      omzet: Math.round(v.omzet),
      profit: Math.round(v.profit),
    }));

    // produk terlaris 30 hari terakhir
    const productAgg = new Map<string, { name: string; emoji: string; qty: number; revenue: number }>();
    for (const item of topSaleItems) {
      const existing = productAgg.get(item.productName) ?? {
        name: item.productName,
        emoji: item.product?.emoji ?? "📦",
        qty: 0,
        revenue: 0,
      };
      existing.qty += item.qty;
      existing.revenue += item.qty * item.price;
      productAgg.set(item.productName, existing);
    }
    const topProducts = Array.from(productAgg.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5)
      .map((p) => ({
        name: p.name,
        emoji: p.emoji,
        qty: p.qty,
        revenue: Math.round(p.revenue),
      }));

    return NextResponse.json({
      todayOmzet,
      todayProfit,
      todayTransactions: todaySales.length,
      monthOmzet,
      monthProfit,
      monthExpenses,
      avgMargin,
      totalProducts,
      totalIngredients,
      lowStockCount: lowStock.length,
      dailyChart,
      topProducts,
      recentSales,
      lowStockItems,
    });
  } catch (err) {
    console.error("GET /api/dashboard failed:", err);
    return errorResponse("Gagal memuat data dashboard", 500);
  }
}
