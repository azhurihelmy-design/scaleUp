import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, readJson } from "@/lib/api-helpers";
import { requireOwner, requireUser } from "@/lib/require-auth";

/** GET /api/suppliers — daftar supplier urut nama. */
export async function GET() {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const suppliers = await db.supplier.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json(suppliers);
  } catch (err) {
    console.error("GET /api/suppliers failed:", err);
    return errorResponse("Gagal memuat daftar supplier", 500);
  }
}

/** POST /api/suppliers — tambah supplier (khusus owner). */
export async function POST(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return errorResponse("Nama supplier wajib diisi", 400);
    }
    const phone =
      typeof body.phone === "string" && body.phone.trim() ? body.phone.trim() : null;
    const note = typeof body.note === "string" && body.note.trim() ? body.note.trim() : null;

    const supplier = await db.supplier.create({ data: { name, phone, note } });
    return NextResponse.json({ supplier }, { status: 201 });
  } catch (err) {
    console.error("POST /api/suppliers failed:", err);
    return errorResponse("Gagal menambah supplier", 500);
  }
}
