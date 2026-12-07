import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

/** Normalisasi nomor telepon: buang spasi & tanda baca, sisakan digit dan "+" di awal. Minimal 6 karakter. */
function sanitizePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().replace(/[^\d+]/g, "").replace(/^\+{2,}/, "+");
  return cleaned.length >= 6 ? cleaned : null;
}

// PATCH /api/customers/[id] — perbarui nama/telepon pelanggan (khusus owner)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    const body = await readJson(req);

    const data: { name?: string; phone?: string } = {};
    if (typeof body.name === "string" && body.name.trim()) {
      data.name = body.name.trim();
    }
    if (body.phone !== undefined && body.phone !== null) {
      const phone = sanitizePhone(body.phone);
      if (!phone) {
        return errorResponse("Nomor telepon tidak valid (minimal 6 karakter)");
      }
      data.phone = phone;
    }

    if (Object.keys(data).length === 0) {
      return errorResponse("Tidak ada perubahan yang disimpan");
    }

    const customer = await db.customer.update({ where: { id }, data });
    return NextResponse.json({ customer });
  } catch (err) {
    if (prismaErrorCode(err) === "P2002") {
      return errorResponse("Nomor telepon sudah terdaftar", 400);
    }
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Pelanggan tidak ditemukan", 404);
    }
    console.error("PATCH /api/customers/[id] failed:", err);
    return errorResponse("Gagal memperbarui pelanggan", 500);
  }
}

// DELETE /api/customers/[id] — hapus pelanggan (khusus owner)
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    await db.customer.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Pelanggan tidak ditemukan", 404);
    }
    console.error("DELETE /api/customers/[id] failed:", err);
    return errorResponse("Gagal menghapus pelanggan", 500);
  }
}
