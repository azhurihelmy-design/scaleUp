import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner, requireUser } from "@/lib/require-auth";

// GET /api/tables — daftar meja urut nama (semua pengguna)
export async function GET() {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const tables = await db.cafeTable.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json(tables);
  } catch (err) {
    console.error("GET /api/tables failed:", err);
    return errorResponse("Gagal memuat daftar meja", 500);
  }
}

// POST /api/tables — tambah meja baru (khusus owner)
export async function POST(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);
    const name = typeof body.name === "string" ? body.name.trim() : "";

    if (!name) {
      return errorResponse("Nama meja wajib diisi");
    }

    let seats = 4;
    if (body.seats !== undefined && body.seats !== null && body.seats !== "") {
      const parsed = Number(body.seats);
      if (!Number.isInteger(parsed) || parsed < 1) {
        return errorResponse("Jumlah kursi harus bilangan bulat minimal 1");
      }
      seats = parsed;
    }

    const table = await db.cafeTable.create({ data: { name, seats } });
    return NextResponse.json({ table }, { status: 201 });
  } catch (err) {
    if (prismaErrorCode(err) === "P2002") {
      return errorResponse("Nama meja sudah dipakai", 400);
    }
    console.error("POST /api/tables failed:", err);
    return errorResponse("Gagal menambahkan meja", 500);
  }
}
