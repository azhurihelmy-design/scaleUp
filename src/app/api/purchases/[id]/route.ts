import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

/**
 * DELETE /api/purchases/[id] — batalkan pembelian (khusus owner).
 * Dalam satu transaksi: kembalikan stok tiap item (clamp >= 0),
 * hapus StockMovement & Cashflow dengan note "Pembelian {id}", lalu hapus purchase (items cascade).
 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;

    const existing = await db.purchase.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existing) {
      return errorResponse("Pembelian tidak ditemukan", 404);
    }

    await db.$transaction(async (tx) => {
      // kembalikan stok per item (tidak boleh minus)
      for (const item of existing.items) {
        const ingredient = await tx.ingredient.findUnique({
          where: { id: item.ingredientId },
          select: { stock: true },
        });
        const restored = Math.max(0, (ingredient?.stock ?? 0) - item.qty);
        await tx.ingredient.update({
          where: { id: item.ingredientId },
          data: { stock: restored },
        });
      }

      // hapus riwayat stok & catatan kas yang terkait pembelian ini
      await tx.stockMovement.deleteMany({ where: { note: `Pembelian ${id}` } });
      await tx.cashflow.deleteMany({ where: { note: `Pembelian ${id}` } });

      // hapus pembelian (purchaseItem ikut terhapus via cascade)
      await tx.purchase.delete({ where: { id } });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Pembelian tidak ditemukan", 404);
    }
    console.error("DELETE /api/purchases/[id] failed:", err);
    return errorResponse("Gagal menghapus pembelian", 500);
  }
}
