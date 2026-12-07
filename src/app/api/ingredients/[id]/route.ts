import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

// PATCH /api/ingredients/[id] — update data bahan (stok diubah lewat /restock) — khusus owner
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    const body = await readJson(req);

    const data: { name?: string; unit?: string; minStock?: number; costPerUnit?: number } = {};
    if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
    if (typeof body.unit === "string" && body.unit.trim()) data.unit = body.unit.trim();
    if (body.minStock !== undefined && body.minStock !== null && Number.isFinite(Number(body.minStock))) {
      data.minStock = Math.max(0, Number(body.minStock));
    }
    if (body.costPerUnit !== undefined && body.costPerUnit !== null && Number.isFinite(Number(body.costPerUnit))) {
      data.costPerUnit = Math.max(0, Number(body.costPerUnit));
    }

    if (Object.keys(data).length === 0) {
      return errorResponse("Tidak ada perubahan yang disimpan");
    }

    const ingredient = await db.ingredient.update({ where: { id }, data });
    return NextResponse.json({ ingredient });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Bahan baku tidak ditemukan", 404);
    }
    console.error("PATCH /api/ingredients/[id] failed:", err);
    return errorResponse("Gagal memperbarui bahan baku", 500);
  }
}

// DELETE /api/ingredients/[id] — hapus bahan (resep & mutasi stok ikut terhapus) — khusus owner
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    await db.ingredient.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Bahan baku tidak ditemukan", 404);
    }
    console.error("DELETE /api/ingredients/[id] failed:", err);
    return errorResponse("Gagal menghapus bahan baku", 500);
  }
}
