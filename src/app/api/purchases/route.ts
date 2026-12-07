import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, readJson } from "@/lib/api-helpers";
import { requireUser } from "@/lib/require-auth";

interface ItemInput {
  ingredientId: string;
  qty: number;
  unitCost: number;
}

/** GET /api/purchases — 200 pembelian terakhir beserta itemnya. */
export async function GET() {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const purchases = await db.purchase.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return NextResponse.json(purchases);
  } catch (err) {
    console.error("GET /api/purchases failed:", err);
    return errorResponse("Gagal memuat daftar pembelian", 500);
  }
}

/**
 * POST /api/purchases — catat pembelian bahan baku (semua pengguna).
 * Dalam satu transaksi: buat Purchase + items (snapshot nama bahan),
 * tambahkan stok tiap bahan, catat StockMovement "in",
 * dan buat SATU Cashflow expense "Bahan Baku" senilai total.
 */
export async function POST(req: NextRequest) {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);

    // Validasi items
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items: ItemInput[] = [];
    for (const raw of rawItems) {
      if (!raw || typeof raw !== "object") continue;
      const r = raw as Record<string, unknown>;
      const ingredientId = typeof r.ingredientId === "string" ? r.ingredientId.trim() : "";
      const qty = Number(r.qty);
      const unitCost = Number(r.unitCost);
      if (!ingredientId) {
        return errorResponse("Setiap item harus memilih bahan baku", 400);
      }
      if (!Number.isFinite(qty) || qty <= 0) {
        return errorResponse("Jumlah (qty) setiap item harus lebih dari 0", 400);
      }
      if (!Number.isFinite(unitCost) || unitCost < 0) {
        return errorResponse("Harga per satuan tidak boleh negatif", 400);
      }
      items.push({ ingredientId, qty, unitCost });
    }
    if (items.length === 0) {
      return errorResponse("Daftar item pembelian tidak boleh kosong", 400);
    }

    // Validasi supplier: supplierId diisi -> snapshot nama dari db; else supplierName wajib
    const supplierIdRaw = typeof body.supplierId === "string" ? body.supplierId.trim() : "";
    const supplierId = supplierIdRaw || null;
    let supplierName = typeof body.supplierName === "string" ? body.supplierName.trim() : "";

    if (supplierId) {
      const supplier = await db.supplier.findUnique({ where: { id: supplierId } });
      if (!supplier) {
        return errorResponse("Supplier tidak ditemukan", 404);
      }
      supplierName = supplier.name; // snapshot nama supplier dari db
    } else if (!supplierName) {
      return errorResponse("Nama supplier wajib diisi jika tidak memilih dari daftar", 400);
    }

    const note = typeof body.note === "string" && body.note.trim() ? body.note.trim() : null;
    const total = Math.round(items.reduce((sum, i) => sum + i.qty * i.unitCost, 0));

    // Pastikan semua bahan ada + ambil nama snapshot sebelum transaksi
    const ingredientIds = [...new Set(items.map((i) => i.ingredientId))];
    const ingredients = await db.ingredient.findMany({ where: { id: { in: ingredientIds } } });
    if (ingredients.length !== ingredientIds.length) {
      return errorResponse("Ada bahan baku yang tidak ditemukan", 400);
    }
    const nameById = new Map(ingredients.map((ing) => [ing.id, ing.name]));

    const purchase = await db.$transaction(async (tx) => {
      const created = await tx.purchase.create({
        data: {
          supplierId,
          supplierName,
          total,
          note,
          items: {
            create: items.map((i) => ({
              ingredientId: i.ingredientId,
              ingredientName: nameById.get(i.ingredientId) ?? "",
              qty: i.qty,
              unitCost: i.unitCost,
            })),
          },
        },
        include: { items: true },
      });

      for (const i of items) {
        // stok bertambah
        await tx.ingredient.update({
          where: { id: i.ingredientId },
          data: { stock: { increment: i.qty } },
        });
        // riwayat pergerakan stok
        await tx.stockMovement.create({
          data: {
            ingredientId: i.ingredientId,
            type: "in",
            quantity: i.qty,
            note: `Pembelian ${created.id}`,
          },
        });
      }

      // satu catatan kas pengeluaran per pembelian
      await tx.cashflow.create({
        data: {
          type: "expense",
          category: "Bahan Baku",
          amount: total,
          note: `Pembelian ${created.id}`,
          date: new Date(),
        },
      });

      return created;
    });

    return NextResponse.json({ purchase }, { status: 201 });
  } catch (err) {
    console.error("POST /api/purchases failed:", err);
    return errorResponse("Gagal mencatat pembelian", 500);
  }
}
