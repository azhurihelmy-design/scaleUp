import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse } from "@/lib/api-helpers";
import { requireUser } from "@/lib/require-auth";

// GET /api/stock-movements — 100 mutasi stok terakhir + info bahan
export async function GET() {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const movements = await db.stockMovement.findMany({
      include: { ingredient: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json(movements);
  } catch (err) {
    console.error("GET /api/stock-movements failed:", err);
    return errorResponse("Gagal memuat mutasi stok", 500);
  }
}
