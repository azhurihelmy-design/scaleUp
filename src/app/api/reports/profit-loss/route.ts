import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, numParam } from "@/lib/api-helpers";
import { localDayKey } from "@/lib/date-utils";
import { requireUser } from "@/lib/require-auth";

const ALLOWED_DAYS = [7, 30, 90];

// GET /api/reports/profit-loss?days=30 — laporan laba rugi periode terpilih
export async function GET(req: NextRequest) {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const requested = numParam(new URL(req.url).searchParams.get("days"));
    const days = requested !== null && ALLOWED_DAYS.includes(requested) ? requested : 30;

    const now = new Date();
    const rangeStart = new Date(now);
    rangeStart.setDate(rangeStart.getDate() - (days - 1));
    rangeStart.setHours(0, 0, 0, 0);

    const [sales, expenseEntries, saleItems] = await Promise.all([
      db.sale.findMany({
        where: { createdAt: { gte: rangeStart } },
        select: {
          total: true,
          cost: true,
          profit: true,
          paymentMethod: true,
          createdAt: true,
        },
      }),
      db.cashflow.findMany({
        where: { type: "expense", date: { gte: rangeStart } },
        select: { category: true, amount: true, date: true },
      }),
      db.saleItem.findMany({
        where: { sale: { createdAt: { gte: rangeStart } } },
        select: {
          productName: true,
          qty: true,
          price: true,
          cost: true,
          product: { select: { emoji: true } },
        },
      }),
    ]);

    // ---- Ringkasan laba rugi ----
    const revenue = Math.round(sales.reduce((sum, s) => sum + s.total, 0));
    const cogs = Math.round(sales.reduce((sum, s) => sum + s.cost, 0));
    const grossProfit = revenue - cogs;
    const avgMargin = revenue > 0 ? Math.round((grossProfit / revenue) * 1000) / 10 : 0;

    // ---- Pengeluaran per kategori ----
    const expenseMap = new Map<string, number>();
    for (const e of expenseEntries) {
      expenseMap.set(e.category, (expenseMap.get(e.category) ?? 0) + e.amount);
    }
    const expenses = Array.from(expenseMap.entries())
      .map(([category, amount]) => ({ category, amount: Math.round(amount) }))
      .sort((a, b) => b.amount - a.amount);
    const totalExpenses = Math.round(expenses.reduce((sum, e) => sum + e.amount, 0));
    const netProfit = grossProfit - totalExpenses;

    // ---- Deret harian (zero-filled) ----
    const seriesMap = new Map<string, { revenue: number; profit: number; expense: number }>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      seriesMap.set(localDayKey(d), { revenue: 0, profit: 0, expense: 0 });
    }
    for (const sale of sales) {
      const entry = seriesMap.get(localDayKey(new Date(sale.createdAt)));
      if (entry) {
        entry.revenue += sale.total;
        entry.profit += sale.profit;
      }
    }
    for (const e of expenseEntries) {
      const entry = seriesMap.get(localDayKey(new Date(e.date)));
      if (entry) {
        entry.expense += e.amount;
      }
    }
    const dailySeries = Array.from(seriesMap.entries()).map(([date, v]) => ({
      date,
      revenue: Math.round(v.revenue),
      profit: Math.round(v.profit),
      expense: Math.round(v.expense),
    }));

    // ---- Breakdown produk ----
    const productMap = new Map<string, { name: string; emoji: string; qty: number; revenue: number; profit: number }>();
    for (const item of saleItems) {
      const existing = productMap.get(item.productName) ?? {
        name: item.productName,
        emoji: item.product?.emoji ?? "📦",
        qty: 0,
        revenue: 0,
        profit: 0,
      };
      existing.qty += item.qty;
      existing.revenue += item.qty * item.price;
      existing.profit += item.qty * (item.price - item.cost);
      productMap.set(item.productName, existing);
    }
    const productBreakdown = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10)
      .map((p) => ({
        name: p.name,
        emoji: p.emoji,
        qty: p.qty,
        revenue: Math.round(p.revenue),
        profit: Math.round(p.profit),
      }));

    // ---- Breakdown metode pembayaran ----
    const paymentMap = new Map<string, { count: number; amount: number }>();
    for (const sale of sales) {
      const existing = paymentMap.get(sale.paymentMethod) ?? { count: 0, amount: 0 };
      existing.count += 1;
      existing.amount += sale.total;
      paymentMap.set(sale.paymentMethod, existing);
    }
    const paymentBreakdown = Array.from(paymentMap.entries())
      .map(([method, v]) => ({ method, count: v.count, amount: Math.round(v.amount) }))
      .sort((a, b) => b.amount - a.amount);

    // ---- Perbandingan periode sebelumnya ----
    const prevStart = new Date(rangeStart);
    prevStart.setDate(prevStart.getDate() - days);
    const prevEnd = new Date(rangeStart);
    prevEnd.setMilliseconds(-1);

    const [prevSales, prevExpenses] = await Promise.all([
      db.sale.findMany({
        where: { createdAt: { gte: prevStart, lte: prevEnd } },
        select: { total: true, cost: true },
      }),
      db.cashflow.findMany({
        where: { type: "expense", date: { gte: prevStart, lte: prevEnd } },
        select: { amount: true },
      }),
    ]);
    const prevRevenue = Math.round(prevSales.reduce((sum, s) => sum + s.total, 0));
    const prevCogs = Math.round(prevSales.reduce((sum, s) => sum + s.cost, 0));
    const prevExpensesTotal = Math.round(prevExpenses.reduce((sum, e) => sum + e.amount, 0));
    const previous = {
      revenue: prevRevenue,
      cogs: prevCogs,
      grossProfit: prevRevenue - prevCogs,
      expenses: prevExpensesTotal,
      netProfit: prevRevenue - prevCogs - prevExpensesTotal,
      transactionCount: prevSales.length,
    };

    return NextResponse.json({
      days,
      revenue,
      cogs,
      grossProfit,
      transactionCount: sales.length,
      avgMargin,
      expenses,
      totalExpenses,
      netProfit,
      dailySeries,
      productBreakdown,
      paymentBreakdown,
      previous,
    });
  } catch (err) {
    console.error("GET /api/reports/profit-loss failed:", err);
    return errorResponse("Gagal memuat laporan laba rugi", 500);
  }
}
