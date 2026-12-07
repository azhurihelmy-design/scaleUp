import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

/**
 * POST /api/reset
 * Mengosongkan SELURUH data bisnis dan mengembalikan sistem
 * ke kondisi baru (fresh start). Akun pengguna & pengaturan
 * pajak tetap dipertahankan agar sesi login tidak hilang.
 *
 * Yang dihapus: transaksi penjualan + item, arus kas, riwayat stok,
 * produk + resep, bahan baku, pelanggan (+poin), meja, supplier,
 * pembelian bahan, dan voucher.
 */
export async function POST() {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const deleted = await db.$transaction(async (tx) => {
      const purchaseItems = await tx.purchaseItem.deleteMany({});
      const purchases = await tx.purchase.deleteMany({});
      const saleItems = await tx.saleItem.deleteMany({});
      const sales = await tx.sale.deleteMany({});
      const cashflow = await tx.cashflow.deleteMany({});
      const stockMovements = await tx.stockMovement.deleteMany({});
      const recipeItems = await tx.recipeItem.deleteMany({});
      const products = await tx.product.deleteMany({});
      const ingredients = await tx.ingredient.deleteMany({});
      const vouchers = await tx.voucher.deleteMany({});
      const customers = await tx.customer.deleteMany({});
      const tables = await tx.cafeTable.deleteMany({});
      const suppliers = await tx.supplier.deleteMany({});

      return {
        sales: sales.count,
        saleItems: saleItems.count,
        cashflow: cashflow.count,
        stockMovements: stockMovements.count,
        products: products.count,
        recipeItems: recipeItems.count,
        ingredients: ingredients.count,
        customers: customers.count,
        tables: tables.count,
        suppliers: suppliers.count,
        purchases: purchases.count,
        purchaseItems: purchaseItems.count,
        vouchers: vouchers.count,
      };
    });

    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    console.error("POST /api/reset error:", error);
    return errorResponse("Gagal mengosongkan data. Coba lagi.", 500);
  }
}
