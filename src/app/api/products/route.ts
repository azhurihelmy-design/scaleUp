import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner, requireUser } from "@/lib/require-auth";

const productInclude = {
  recipeItems: {
    include: { ingredient: true },
  },
};

interface RecipeInput {
  ingredientId: string;
  quantity: number;
}

/** Validasi entri resep: buang yang ingredientId kosong / quantity <= 0. */
function parseRecipeInput(raw: unknown): RecipeInput[] {
  if (!Array.isArray(raw)) return [];
  const items: RecipeInput[] = [];
  for (const entry of raw) {
    const item = entry as { ingredientId?: unknown; quantity?: unknown };
    const quantity = Number(item?.quantity);
    if (typeof item?.ingredientId === "string" && item.ingredientId && Number.isFinite(quantity) && quantity > 0) {
      items.push({ ingredientId: item.ingredientId, quantity });
    }
  }
  return items;
}

// GET /api/products — daftar produk + resep + bahan (urut nama)
export async function GET() {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const products = await db.product.findMany({
      include: productInclude,
      orderBy: { name: "asc" },
    });
    return NextResponse.json(products);
  } catch (err) {
    console.error("GET /api/products failed:", err);
    return errorResponse("Gagal memuat daftar produk", 500);
  }
}

// POST /api/products — buat produk baru (opsional dengan resep) — khusus owner
export async function POST(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return errorResponse("Nama produk wajib diisi");
    }

    const sellingPrice = Number.isFinite(Number(body.sellingPrice))
      ? Math.max(0, Number(body.sellingPrice))
      : 0;
    const category = typeof body.category === "string" && body.category.trim() ? body.category.trim() : "Umum";
    const emoji = typeof body.emoji === "string" && body.emoji.trim() ? body.emoji.trim() : "📦";
    const isActive = body.isActive === undefined ? true : Boolean(body.isActive);
    const recipeItems = parseRecipeInput(body.recipeItems);

    const product = await db.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: { name, category, emoji, sellingPrice, isActive },
      });
      if (recipeItems.length > 0) {
        await tx.recipeItem.createMany({
          data: recipeItems.map((ri) => ({
            productId: created.id,
            ingredientId: ri.ingredientId,
            quantity: ri.quantity,
          })),
        });
      }
      return tx.product.findUnique({
        where: { id: created.id },
        include: productInclude,
      });
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    if (prismaErrorCode(err) === "P2003") {
      return errorResponse("Ada bahan pada resep yang tidak valid", 400);
    }
    console.error("POST /api/products failed:", err);
    return errorResponse("Gagal membuat produk", 500);
  }
}
