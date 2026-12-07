import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

// DELETE /api/sales/[id] — batalkan transaksi (khusus owner):
// kembalikan stok bahan, hapus mutasi & catatan kas terkait, lalu hapus transaksi
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;

    const sale = await db.sale.findUnique({ where: { id }, include: { items: true } });
    if (!sale) {
      return errorResponse("Transaksi tidak ditemukan", 404);
    }

    const movementNote = `Penjualan ${sale.invoiceNo}`;

    await db.$transaction(async (tx) => {
      // 1. Kembalikan stok bahan dari mutasi "out" milik transaksi ini, lalu hapus mutasinya
      const movements = await tx.stockMovement.findMany({
        where: { note: movementNote, type: "out" },
      });
      for (const m of movements) {
        const ingredient = await tx.ingredient.findUnique({ where: { id: m.ingredientId } });
        if (ingredient) {
          await tx.ingredient.update({
            where: { id: m.ingredientId },
            data: { stock: ingredient.stock + m.quantity },
          });
        }
        await tx.stockMovement.delete({ where: { id: m.id } });
      }

      // 2. Hapus catatan arus kas yang dibuat otomatis oleh transaksi ini
      await tx.cashflow.deleteMany({ where: { note: movementNote, category: "Penjualan" } });

      // 3. Hapus transaksi (SaleItem ikut terhapus via cascade)
      await tx.sale.delete({ where: { id } });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Transaksi tidak ditemukan", 404);
    }
    console.error("DELETE /api/sales/[id] failed:", err);
    return errorResponse("Gagal membatalkan transaksi", 500);
  }
}
