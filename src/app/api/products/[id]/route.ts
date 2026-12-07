import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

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

// GET /api/products/[id] — detail satu produk + resep + bahan
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const product = await db.product.findUnique({
      where: { id },
      include: productInclude,
    });
    if (!product) {
      return errorResponse("Produk tidak ditemukan", 404);
    }
    return NextResponse.json({ product });
  } catch (err) {
    console.error("GET /api/products/[id] failed:", err);
    return errorResponse("Gagal memuat produk", 500);
  }
}

// PATCH /api/products/[id] — update produk; jika recipeItems dikirim, ganti seluruh resep — khusus owner
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    const body = await readJson(req);

    const data: {
      name?: string;
      category?: string;
      emoji?: string;
      sellingPrice?: number;
      isActive?: boolean;
    } = {};
    if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
    if (typeof body.category === "string" && body.category.trim()) data.category = body.category.trim();
    if (typeof body.emoji === "string" && body.emoji.trim()) data.emoji = body.emoji.trim();
    if (body.sellingPrice !== undefined && body.sellingPrice !== null && Number.isFinite(Number(body.sellingPrice))) {
      data.sellingPrice = Math.max(0, Number(body.sellingPrice));
    }
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);

    const replaceRecipe = Array.isArray(body.recipeItems);
    const recipeItems = replaceRecipe ? parseRecipeInput(body.recipeItems) : [];
    if (!replaceRecipe && Object.keys(data).length === 0) {
      return errorResponse("Tidak ada perubahan yang disimpan");
    }

    const product = await db.$transaction(async (tx) => {
      if (replaceRecipe) {
        await tx.recipeItem.deleteMany({ where: { productId: id } });
        if (recipeItems.length > 0) {
          await tx.recipeItem.createMany({
            data: recipeItems.map((ri) => ({
              productId: id,
              ingredientId: ri.ingredientId,
              quantity: ri.quantity,
            })),
          });
        }
      }
      if (Object.keys(data).length > 0) {
        await tx.product.update({ where: { id }, data });
      }
      return tx.product.findUnique({
        where: { id },
        include: productInclude,
      });
    });

    if (!product) {
      return errorResponse("Produk tidak ditemukan", 404);
    }
    return NextResponse.json({ product });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Produk tidak ditemukan", 404);
    }
    if (prismaErrorCode(err) === "P2003") {
      return errorResponse("Ada bahan pada resep yang tidak valid", 400);
    }
    console.error("PATCH /api/products/[id] failed:", err);
    return errorResponse("Gagal memperbarui produk", 500);
  }
}

// DELETE /api/products/[id] — hapus produk — khusus owner
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    await db.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Produk tidak ditemukan", 404);
    }
    if (prismaErrorCode(err) === "P2003") {
      return errorResponse("Produk tidak bisa dihapus karena sudah ada riwayat penjualan", 400);
    }
    console.error("DELETE /api/products/[id] failed:", err);
    return errorResponse("Gagal menghapus produk", 500);
  }
}
