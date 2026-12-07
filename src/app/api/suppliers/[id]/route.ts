import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

/** PATCH /api/suppliers/[id] — edit nama/telepon/catatan supplier (khusus owner). */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    const body = await readJson(req);

    const data: { name?: string; phone?: string | null; note?: string | null } = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) {
        return errorResponse("Nama supplier wajib diisi", 400);
      }
      data.name = name;
    }
    if (body.phone !== undefined) {
      const phone = String(body.phone ?? "").trim();
      data.phone = phone || null;
    }
    if (body.note !== undefined) {
      const note = String(body.note ?? "").trim();
      data.note = note || null;
    }

    if (Object.keys(data).length === 0) {
      return errorResponse("Tidak ada perubahan yang disimpan", 400);
    }

    const supplier = await db.supplier.update({ where: { id }, data });
    return NextResponse.json({ supplier });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Supplier tidak ditemukan", 404);
    }
    console.error("PATCH /api/suppliers/[id] failed:", err);
    return errorResponse("Gagal memperbarui supplier", 500);
  }
}

/** DELETE /api/suppliers/[id] — hapus supplier (khusus owner). Riwayat pembelian tetap ada. */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    await db.supplier.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Supplier tidak ditemukan", 404);
    }
    console.error("DELETE /api/suppliers/[id] failed:", err);
    return errorResponse("Gagal menghapus supplier", 500);
  }
}
