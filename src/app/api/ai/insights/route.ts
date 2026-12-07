import { NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { errorResponse } from "@/lib/api-helpers";
import { requireUser } from "@/lib/require-auth";

type Insight = {
  type: "info" | "success" | "warning";
  title: string;
  message: string;
};

const VALID_TYPES = ["info", "success", "warning"];

/** Insight deterministik jika AI gagal / data minim. */
function buildFallbackInsights(data: {
  revenue: number;
  profit: number;
  margin: number;
  transactions: number;
  topProducts: { name: string; qty: number; revenue: number }[];
  worstMargins: { name: string; margin: number }[];
  lowStock: { name: string; stock: number; unit: string; minStock: number }[];
  topExpense: { category: string; amount: number } | null;
}): Insight[] {
  const out: Insight[] = [];

  if (data.lowStock.length > 0) {
    const names = data.lowStock.slice(0, 3).map((i) => i.name).join(", ");
    out.push({
      type: "warning",
      title: `${data.lowStock.length} bahan di bawah stok minimum`,
      message: `Segera restock: ${names}. Stok habis bisa menghentikan penjualan.`,
    });
  }

  if (data.topProducts.length > 0) {
    const best = data.topProducts[0];
    out.push({
      type: "success",
      title: `Produk terlaris: ${best.name}`,
      message: `Terjual ${Math.round(best.qty)} porsi dalam 30 hari terakhir dengan omzet Rp ${Math.round(best.revenue)}. Pastikan stok bahannya selalu cukup.`,
    });
  }

  if (data.worstMargins.length > 0 && data.worstMargins[0].margin < 40) {
    const w = data.worstMargins[0];
    out.push({
      type: "warning",
      title: `Margin ${w.name} tipis (${Math.round(w.margin)}%)`,
      message: `Cek komposisi resep atau naikkan harga jual sedikit. Produk dengan margin di bawah 40% perlu evaluasi HPP.`,
    });
  }

  if (data.revenue > 0) {
    if (data.margin >= 55) {
      out.push({
        type: "success",
        title: `Margin kotor sehat (${Math.round(data.margin)}%)`,
        message: `Dari omzet Rp ${Math.round(data.revenue)}, laba kotor Rp ${Math.round(data.profit)}. Pertahankan efisiensi bahan.`,
      });
    } else {
      out.push({
        type: "info",
        title: `Margin kotor ${Math.round(data.margin)}%`,
        message: `Ideal UMKM F&B 55-70%. Tinjau HPP produk terlaris atau kurangi pemborosan bahan.`,
      });
    }
  }

  if (data.topExpense) {
    out.push({
      type: "info",
      title: `Pengeluaran terbesar: ${data.topExpense.category}`,
      message: `Rp ${Math.round(data.topExpense.amount)} keluar untuk kategori ini dalam 30 hari terakhir. Cek apakah bisa dioptimalkan.`,
    });
  }

  if (out.length === 0) {
    out.push({
      type: "info",
      title: "Belum ada data 30 hari terakhir",
      message: "Mulai catat penjualan di Kasir dan pengeluaran di Cashflow, lalu jalankan analisis AI lagi.",
    });
  }

  return out.slice(0, 5);
}

function extractJsonArray(text: string): unknown {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start === -1 || end <= start) throw new Error("JSON array tidak ditemukan");
  return JSON.parse(cleaned.slice(start, end + 1));
}

// POST /api/ai/insights — analisis bisnis otomatis 30 hari terakhir
export async function POST() {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const now = new Date();
    const rangeStart = new Date(now);
    rangeStart.setDate(rangeStart.getDate() - 29);
    rangeStart.setHours(0, 0, 0, 0);

    const [sales, expenses, ingredients] = await Promise.all([
      db.sale.findMany({
        where: { createdAt: { gte: rangeStart } },
        select: { total: true, profit: true, cost: true },
      }),
      db.cashflow.findMany({
        where: { type: "expense", date: { gte: rangeStart } },
        select: { category: true, amount: true },
      }),
      db.ingredient.findMany(),
    ]);

    const items = await db.saleItem.findMany({
      where: { sale: { createdAt: { gte: rangeStart } } },
      select: { productName: true, qty: true, price: true, cost: true, product: { select: { emoji: true } } },
    });

    // agregasi per produk
    const productAgg = new Map<string, { name: string; emoji: string; qty: number; revenue: number; profit: number }>();
    for (const it of items) {
      const agg = productAgg.get(it.productName) ?? {
        name: it.productName,
        emoji: it.product?.emoji ?? "📦",
        qty: 0,
        revenue: 0,
        profit: 0,
      };
      agg.qty += it.qty;
      agg.revenue += it.price * it.qty;
      agg.profit += (it.price - it.cost) * it.qty;
      productAgg.set(it.productName, agg);
    }
    const products = Array.from(productAgg.values()).sort((a, b) => b.revenue - a.revenue);

    const revenue = sales.reduce((s, x) => s + x.total, 0);
    const profit = sales.reduce((s, x) => s + x.profit, 0);
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
    const transactions = sales.length;

    const expenseMap = new Map<string, number>();
    for (const e of expenses) expenseMap.set(e.category, (expenseMap.get(e.category) ?? 0) + e.amount);
    const topExpense = Array.from(expenseMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount)[0] ?? null;

    const lowStock = ingredients
      .filter((i) => i.minStock > 0 && i.stock < i.minStock)
      .map((i) => ({ name: i.name, stock: i.stock, unit: i.unit, minStock: i.minStock }))
      .sort((a, b) => a.stock / Math.max(1, a.minStock) - b.stock / Math.max(1, b.minStock));

    const worstMargins = products
      .filter((p) => p.revenue > 0)
      .map((p) => ({ name: p.name, margin: (p.profit / p.revenue) * 100 }))
      .sort((a, b) => a.margin - b.margin)
      .slice(0, 2);

    const summary = {
      periode: "30 hari terakhir",
      omzet: Math.round(revenue),
      labaKotor: Math.round(profit),
      marginPersen: Math.round(margin * 10) / 10,
      jumlahTransaksi: transactions,
      produkTerlaris: products.slice(0, 3).map((p) => ({
        nama: p.name,
        qty: Math.round(p.qty),
        omzet: Math.round(p.revenue),
        laba: Math.round(p.profit),
      })),
      marginTerendah: worstMargins,
      stokMenipis: lowStock.slice(0, 5),
      pengeluaranTerbesar: topExpense,
    };

    const fallback = buildFallbackInsights({
      revenue,
      profit,
      margin,
      transactions,
      topProducts: products.map((p) => ({ name: p.name, qty: p.qty, revenue: p.revenue })),
      worstMargins,
      lowStock,
      topExpense,
    });

    try {
      const zai = await ZAI.create();
      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: "assistant",
            content:
              "Kamu analis bisnis UMKM F&B Indonesia. Analisis data, beri insight singkat & actionable. Jawab HANYA JSON valid tanpa teks lain.",
          },
          {
            role: "user",
            content: [
              `Data bisnis (JSON): ${JSON.stringify(summary)}`,
              "",
              "Beri 3-5 insight dalam format JSON PERSIS seperti ini:",
              '[{"type":"success|warning|info","title":"judul maks 6 kata","message":"1-2 kalimat bahasa Indonesia santai, actionable"}]',
              "",
              "Aturan WAJIB:",
              "- type dipilih dari: success (hal baik), warning (butuh tindakan), info (netral).",
              "- Prioritaskan: stok menipis, margin tipis, produk terlaris, pengeluaran besar.",
              "- Jika data kosong/belum ada transaksi, beri saran mulai mencatat.",
              "- Jawab HANYA JSON array mentah tanpa markdown dan tanpa teks tambahan.",
            ].join("\n"),
          },
        ],
        thinking: { type: "disabled" },
      });
      const text = completion.choices[0]?.message?.content ?? "";
      const parsed = extractJsonArray(text);
      if (Array.isArray(parsed)) {
        const insights = (parsed as Record<string, unknown>[])
          .filter((i) => typeof i?.title === "string" && typeof i?.message === "string")
          .slice(0, 5)
          .map((i) => ({
            type: VALID_TYPES.includes(String(i.type)) ? (i.type as Insight["type"]) : "info",
            title: String(i.title).slice(0, 60),
            message: String(i.message).slice(0, 300),
          }));
        if (insights.length > 0) {
          return NextResponse.json({ insights, source: "ai" });
        }
      }
      return NextResponse.json({ insights: fallback, source: "fallback" });
    } catch (aiErr) {
      console.error("AI insights fallback:", aiErr);
      return NextResponse.json({ insights: fallback, source: "fallback" });
    }
  } catch (err) {
    console.error("POST /api/ai/insights failed:", err);
    return errorResponse("Gagal membuat analisis AI", 500);
  }
}
