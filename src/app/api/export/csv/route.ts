import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse } from "@/lib/api-helpers";
import { requireUser } from "@/lib/require-auth";

const TYPES = ["sales", "cashflow", "products", "ingredients", "purchases", "customers"];

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  if (/[";\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.join(";")];
  for (const row of rows) lines.push(row.map(csvEscape).join(";"));
  return "\ufeff" + lines.join("\r\n"); // BOM agar Excel membaca UTF-8
}

function fmtDate(d: Date | string): string {
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" });
}

// GET /api/export/csv?type=sales|cashflow|products|ingredients|purchases|customers
export async function GET(req: NextRequest) {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const type = new URL(req.url).searchParams.get("type") || "";
    if (!TYPES.includes(type)) {
      return errorResponse("Parameter type harus salah dari: " + TYPES.join(", "), 400);
    }

    let csv = "";
    let filename = `scaleup-${type}-${new Date().toISOString().slice(0, 10)}.csv`;

    if (type === "sales") {
      const sales = await db.sale.findMany({ include: { items: true }, orderBy: { createdAt: "desc" } });
      const rows = sales.map((s) => [
        fmtDate(s.createdAt),
        s.invoiceNo,
        s.channel,
        s.paymentMethod,
        s.tableName ?? "",
        s.customerName ?? "",
        s.userName ?? "",
        Math.round(s.items.reduce((sum, i) => sum + i.price * i.qty, 0)),
        Math.round(s.discount),
        s.voucherCode ?? "",
        Math.round(s.voucherDiscount),
        s.redeemedPoints,
        Math.round(s.tax),
        Math.round(s.serviceCharge),
        Math.round(s.total),
        Math.round(s.cost),
        Math.round(s.profit),
        s.items.map((i) => `${i.productName} x${i.qty}`).join(", "),
      ]);
      csv = toCsv(
        ["Tanggal", "Invoice", "Kanal", "Metode", "Meja", "Pelanggan", "Kasir", "Subtotal", "Diskon", "Voucher", "Potongan Voucher", "Poin Ditukar", "Pajak", "Biaya Layanan", "Total", "HPP", "Laba", "Item"],
        rows
      );
    } else if (type === "cashflow") {
      const flows = await db.cashflow.findMany({ orderBy: { date: "desc" } });
      const rows = flows.map((c) => [
        fmtDate(c.date),
        c.type === "income" ? "Masuk" : "Keluar",
        c.category,
        Math.round(c.amount),
        c.note ?? "",
      ]);
      csv = toCsv(["Tanggal", "Jenis", "Kategori", "Nominal", "Catatan"], rows);
    } else if (type === "products") {
      const products = await db.product.findMany({ include: { recipeItems: { include: { ingredient: true } } }, orderBy: { name: "asc" } });
      const rows = products.map((p) => {
        const hpp = p.recipeItems.reduce((sum, ri) => sum + (ri.ingredient?.costPerUnit ?? 0) * ri.quantity, 0);
        return [
          p.name,
          p.category,
          Math.round(p.sellingPrice),
          Math.round(hpp),
          Math.round(p.sellingPrice - hpp),
          p.recipeItems.map((ri) => `${ri.ingredient?.name ?? "?"} ${ri.quantity}${ri.ingredient?.unit ?? ""}`).join(", "),
          p.isActive ? "Aktif" : "Nonaktif",
        ];
      });
      csv = toCsv(["Produk", "Kategori", "Harga Jual", "HPP", "Margin", "Resep", "Status"], rows);
    } else if (type === "ingredients") {
      const ingredients = await db.ingredient.findMany({ orderBy: { name: "asc" } });
      const rows = ingredients.map((i) => [
        i.name,
        i.unit,
        i.stock,
        i.minStock,
        Math.round(i.costPerUnit),
        i.stock < i.minStock ? "Perlu restock" : "OK",
      ]);
      csv = toCsv(["Bahan", "Satuan", "Stok", "Stok Minimum", "Harga per Satuan", "Status"], rows);
    } else if (type === "purchases") {
      const purchases = await db.purchase.findMany({ include: { items: true }, orderBy: { createdAt: "desc" } });
      const rows = purchases.map((p) => [
        fmtDate(p.createdAt),
        p.supplierName,
        p.items.map((i) => `${i.ingredientName} x${i.qty}`).join(", "),
        Math.round(p.total),
        p.note ?? "",
      ]);
      csv = toCsv(["Tanggal", "Supplier", "Item", "Total", "Catatan"], rows);
    } else {
      const customers = await db.customer.findMany({ orderBy: { name: "asc" } });
      const rows = customers.map((c) => [
        c.name,
        c.phone,
        c.points,
        c.points * 100,
        fmtDate(c.createdAt),
      ]);
      filename = filename.replace("customers", "pelanggan");
      csv = toCsv(["Nama", "Telepon", "Poin", "Nilai Poin (Rp)", "Terdaftar"], rows);
    }

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error("GET /api/export/csv failed:", err);
    return errorResponse("Gagal mengekspor CSV", 500);
  }
}
