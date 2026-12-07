import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, readJson } from "@/lib/api-helpers";
import { requireUser } from "@/lib/require-auth";

const VALID_TYPES = ["in", "out", "adjust"] as const;
type RestockType = (typeof VALID_TYPES)[number];

// POST /api/ingredients/[id]/restock — mutasi stok: masuk / keluar / penyesuaian
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    const body = await readJson(req);

    const type = VALID_TYPES.includes(body.type as RestockType) ? (body.type as RestockType) : null;
    if (!type) {
      return errorResponse("Tipe mutasi harus in, out, atau adjust");
    }

    const quantity = Number(body.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return errorResponse("Jumlah harus berupa angka lebih dari 0");
    }

    const note = typeof body.note === "string" && body.note.trim() ? body.note.trim() : null;

    const ingredient = await db.$transaction(async (tx) => {
      const existing = await tx.ingredient.findUnique({ where: { id } });
      if (!existing) return null;

      let stock = existing.stock;
      if (type === "in") {
        stock = existing.stock + quantity;
      } else if (type === "out") {
        stock = Math.max(0, existing.stock - quantity);
      } else {
        // adjust: set stok langsung ke nilai quantity
        stock = quantity;
      }

      const updateData: { stock: number; costPerUnit?: number } = { stock };
      if (type === "in" && body.newCostPerUnit !== undefined && body.newCostPerUnit !== null) {
        const newCost = Number(body.newCostPerUnit);
        if (Number.isFinite(newCost) && newCost >= 0) updateData.costPerUnit = newCost;
      }

      const updated = await tx.ingredient.update({ where: { id }, data: updateData });
      await tx.stockMovement.create({
        data: { ingredientId: id, type, quantity, note },
      });
      return updated;
    });

    if (!ingredient) {
      return errorResponse("Bahan baku tidak ditemukan", 404);
    }
    return NextResponse.json({ ingredient });
  } catch (err) {
    console.error("POST /api/ingredients/[id]/restock failed:", err);
    return errorResponse("Gagal memperbarui stok bahan", 500);
  }
}
