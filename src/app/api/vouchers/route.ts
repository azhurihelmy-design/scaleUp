import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner, requireUser } from "@/lib/require-auth";

/** GET /api/vouchers — daftar voucher terbaru. */
export async function GET() {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const vouchers = await db.voucher.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json(vouchers);
  } catch (err) {
    console.error("GET /api/vouchers failed:", err);
    return errorResponse("Gagal memuat daftar voucher", 500);
  }
}

/** POST /api/vouchers — buat voucher baru (khusus owner). */
export async function POST(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);

    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    if (!code) {
      return errorResponse("Kode voucher wajib diisi", 400);
    }

    const type = body.type === "percent" || body.type === "fixed" ? body.type : null;
    if (!type) {
      return errorResponse("Tipe voucher harus Persen atau Nominal", 400);
    }

    const value = Number(body.value);
    if (!Number.isFinite(value) || value <= 0) {
      return errorResponse("Nilai voucher harus lebih dari 0", 400);
    }
    if (type === "percent" && value > 100) {
      return errorResponse("Voucher persen maksimal 100", 400);
    }

    let minSpend = 0;
    if (body.minSpend !== undefined && body.minSpend !== null && body.minSpend !== "") {
      const n = Number(body.minSpend);
      if (!Number.isFinite(n) || n < 0) {
        return errorResponse("Minimal belanja tidak boleh negatif", 400);
      }
      minSpend = Math.round(n);
    }

    const isActive = body.isActive === undefined ? true : Boolean(body.isActive);

    let expiresAt: Date | null = null;
    if (typeof body.expiresAt === "string" && body.expiresAt.trim()) {
      const parsed = new Date(body.expiresAt);
      if (Number.isNaN(parsed.getTime())) {
        return errorResponse("Tanggal kedaluwarsa tidak valid", 400);
      }
      expiresAt = parsed;
    }

    const voucher = await db.voucher.create({
      data: {
        code,
        type,
        value: type === "fixed" ? Math.round(value) : value,
        minSpend,
        isActive,
        expiresAt,
      },
    });
    return NextResponse.json({ voucher }, { status: 201 });
  } catch (err) {
    if (prismaErrorCode(err) === "P2002") {
      return errorResponse("Kode voucher sudah dipakai", 400);
    }
    console.error("POST /api/vouchers failed:", err);
    return errorResponse("Gagal membuat voucher", 500);
  }
}
