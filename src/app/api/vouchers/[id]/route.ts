import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

/** PATCH /api/vouchers/[id] — edit voucher (parsial, khusus owner). */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    const body = await readJson(req);

    const existing = await db.voucher.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Voucher tidak ditemukan", 404);
    }

    const data: {
      code?: string;
      type?: string;
      value?: number;
      minSpend?: number;
      isActive?: boolean;
      expiresAt?: Date | null;
    } = {};

    if (body.code !== undefined) {
      const code = String(body.code).trim().toUpperCase();
      if (!code) {
        return errorResponse("Kode voucher wajib diisi", 400);
      }
      data.code = code;
    }
    if (body.type !== undefined) {
      if (body.type !== "percent" && body.type !== "fixed") {
        return errorResponse("Tipe voucher harus Persen atau Nominal", 400);
      }
      data.type = body.type;
    }
    if (body.value !== undefined) {
      const value = Number(body.value);
      if (!Number.isFinite(value) || value <= 0) {
        return errorResponse("Nilai voucher harus lebih dari 0", 400);
      }
      data.value = value;
    }
    if (body.minSpend !== undefined) {
      const n = Number(body.minSpend);
      if (!Number.isFinite(n) || n < 0) {
        return errorResponse("Minimal belanja tidak boleh negatif", 400);
      }
      data.minSpend = Math.round(n);
    }
    if (body.isActive !== undefined) {
      data.isActive = Boolean(body.isActive);
    }
    if (body.expiresAt !== undefined) {
      if (body.expiresAt === null || body.expiresAt === "") {
        data.expiresAt = null;
      } else {
        const parsed = new Date(String(body.expiresAt));
        if (Number.isNaN(parsed.getTime())) {
          return errorResponse("Tanggal kedaluwarsa tidak valid", 400);
        }
        data.expiresAt = parsed;
      }
    }

    // Validasi silang tipe + nilai (termasuk saat hanya satu di antara keduanya diubah)
    const effType = data.type ?? existing.type;
    if (data.value !== undefined) {
      if (effType === "percent" && data.value > 100) {
        return errorResponse("Voucher persen maksimal 100", 400);
      }
      if (effType === "fixed") {
        data.value = Math.round(data.value);
      }
    }

    if (Object.keys(data).length === 0) {
      return errorResponse("Tidak ada perubahan yang disimpan", 400);
    }

    const voucher = await db.voucher.update({ where: { id }, data });
    return NextResponse.json({ voucher });
  } catch (err) {
    if (prismaErrorCode(err) === "P2002") {
      return errorResponse("Kode voucher sudah dipakai", 400);
    }
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Voucher tidak ditemukan", 404);
    }
    console.error("PATCH /api/vouchers/[id] failed:", err);
    return errorResponse("Gagal memperbarui voucher", 500);
  }
}

/** DELETE /api/vouchers/[id] — hapus voucher (khusus owner). */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    await db.voucher.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Voucher tidak ditemukan", 404);
    }
    console.error("DELETE /api/vouchers/[id] failed:", err);
    return errorResponse("Gagal menghapus voucher", 500);
  }
}
