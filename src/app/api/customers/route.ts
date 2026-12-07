import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireUser } from "@/lib/require-auth";

/** Normalisasi nomor telepon: buang spasi & tanda baca, sisakan digit dan "+" di awal. Minimal 6 karakter. */
function sanitizePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().replace(/[^\d+]/g, "").replace(/^\+{2,}/, "+");
  return cleaned.length >= 6 ? cleaned : null;
}

// GET /api/customers?q=kata — daftar pelanggan urut nama (filter nama/telepon)
export async function GET(req: NextRequest) {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const q = (new URL(req.url).searchParams.get("q") || "").trim();
    const customers = await db.customer.findMany({
      where: q
        ? {
            OR: [{ name: { contains: q } }, { phone: { contains: q } }],
          }
        : undefined,
      orderBy: { name: "asc" },
      take: 200,
    });
    return NextResponse.json(customers);
  } catch (err) {
    console.error("GET /api/customers failed:", err);
    return errorResponse("Gagal memuat daftar pelanggan", 500);
  }
}

// POST /api/customers — daftarkan pelanggan baru (owner & kasir sama-sama boleh)
export async function POST(req: NextRequest) {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = sanitizePhone(body.phone);

    if (!name) {
      return errorResponse("Nama pelanggan wajib diisi");
    }
    if (!phone) {
      return errorResponse("Nomor telepon tidak valid (minimal 6 karakter)");
    }

    const customer = await db.customer.create({ data: { name, phone } });
    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    if (prismaErrorCode(err) === "P2002") {
      return errorResponse("Nomor telepon sudah terdaftar", 400);
    }
    console.error("POST /api/customers failed:", err);
    return errorResponse("Gagal mendaftarkan pelanggan", 500);
  }
}
