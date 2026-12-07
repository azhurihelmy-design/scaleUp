import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

// PATCH /api/cashflow/[id] — edit catatan arus kas (khusus owner)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    const body = await readJson(req);

    const existing = await db.cashflow.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Catatan arus kas tidak ditemukan", 404);
    }
    if (existing.category === "Penjualan") {
      return errorResponse("Catatan penjualan kasir otomatis — batalkan lewat daftar transaksi", 400);
    }

    const data: { type?: string; category?: string; amount?: number; note?: string | null; date?: Date } = {};

    if (body.type === "income" || body.type === "expense") {
      data.type = body.type;
    }
    if (typeof body.category === "string" && body.category.trim()) {
      data.category = body.category.trim();
    }
    if (body.amount !== undefined && body.amount !== null && Number.isFinite(Number(body.amount))) {
      const amount = Number(body.amount);
      if (amount <= 0) {
        return errorResponse("Nominal harus lebih dari 0", 400);
      }
      data.amount = Math.round(amount);
    }
    if (body.note !== undefined) {
      data.note = typeof body.note === "string" && body.note.trim() ? body.note.trim() : null;
    }
    if (typeof body.date === "string" && body.date.trim()) {
      const parsed = new Date(body.date);
      if (Number.isNaN(parsed.getTime())) {
        return errorResponse("Tanggal tidak valid", 400);
      }
      data.date = parsed;
    }

    if (Object.keys(data).length === 0) {
      return errorResponse("Tidak ada perubahan yang disimpan", 400);
    }

    const cashflow = await db.cashflow.update({ where: { id }, data });
    return NextResponse.json({ cashflow });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Catatan arus kas tidak ditemukan", 404);
    }
    console.error("PATCH /api/cashflow/[id] failed:", err);
    return errorResponse("Gagal memperbarui catatan arus kas", 500);
  }
}

// DELETE /api/cashflow/[id] — hapus catatan arus kas — khusus owner
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    const existing = await db.cashflow.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Catatan arus kas tidak ditemukan", 404);
    }
    if (existing.category === "Penjualan") {
      return errorResponse("Catatan penjualan kasir otomatis — batalkan lewat daftar transaksi", 400);
    }
    await db.cashflow.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Catatan arus kas tidak ditemukan", 404);
    }
    console.error("DELETE /api/cashflow/[id] failed:", err);
    return errorResponse("Gagal menghapus catatan arus kas", 500);
  }
}
