import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, readJson } from "@/lib/api-helpers";
import { requireOwner, requireUser } from "@/lib/require-auth";

// GET /api/ingredients — daftar semua bahan baku (urut nama)
export async function GET() {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const ingredients = await db.ingredient.findMany({
      orderBy: { name: "asc" },
    });
    return NextResponse.json(ingredients);
  } catch (err) {
    console.error("GET /api/ingredients failed:", err);
    return errorResponse("Gagal memuat daftar bahan baku", 500);
  }
}

// POST /api/ingredients — buat bahan baku baru — khusus owner
export async function POST(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const unit = typeof body.unit === "string" ? body.unit.trim() : "";
    if (!name || !unit) {
      return errorResponse("Nama dan satuan bahan wajib diisi");
    }

    const stock = Number.isFinite(Number(body.stock)) ? Math.max(0, Number(body.stock)) : 0;
    const minStock = Number.isFinite(Number(body.minStock)) ? Math.max(0, Number(body.minStock)) : 0;
    const costPerUnit = Number.isFinite(Number(body.costPerUnit)) ? Math.max(0, Number(body.costPerUnit)) : 0;

    const ingredient = await db.$transaction(async (tx) => {
      const created = await tx.ingredient.create({
        data: { name, unit, stock, minStock, costPerUnit },
      });
      // Stok awal > 0 dicatat sebagai mutasi masuk
      if (stock > 0) {
        await tx.stockMovement.create({
          data: {
            ingredientId: created.id,
            type: "in",
            quantity: stock,
            note: "Stok awal",
          },
        });
      }
      return created;
    });

    return NextResponse.json({ ingredient }, { status: 201 });
  } catch (err) {
    console.error("POST /api/ingredients failed:", err);
    return errorResponse("Gagal membuat bahan baku", 500);
  }
}
