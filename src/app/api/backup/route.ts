import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, readJson } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

/** GET /api/backup — unduh seluruh data sebagai JSON (khusus owner). */
export async function GET() {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const [
      users,
      settings,
      ingredients,
      products,
      recipeItems,
      sales,
      saleItems,
      cashflow,
      stockMovements,
      customers,
      tables,
      suppliers,
      purchases,
      purchaseItems,
      vouchers,
    ] = await Promise.all([
      db.user.findMany(),
      db.settings.findMany(),
      db.ingredient.findMany(),
      db.product.findMany(),
      db.recipeItem.findMany(),
      db.sale.findMany(),
      db.saleItem.findMany(),
      db.cashflow.findMany(),
      db.stockMovement.findMany(),
      db.customer.findMany(),
      db.cafeTable.findMany(),
      db.supplier.findMany(),
      db.purchase.findMany(),
      db.purchaseItem.findMany(),
      db.voucher.findMany(),
    ]);

    const payload = {
      app: "ScaleUP",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        users,
        settings,
        ingredients,
        products,
        recipeItems,
        sales,
        saleItems,
        cashflow,
        stockMovements,
        customers,
        tables,
        suppliers,
        purchases,
        purchaseItems,
        vouchers,
      },
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="scaleup-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    console.error("GET /api/backup failed:", err);
    return errorResponse("Gagal membuat backup", 500);
  }
}

function asArray<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

function parseDate(v: unknown): Date | null {
  if (typeof v !== "string" && !(v instanceof Date)) return null;
  const d = new Date(v as string);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** POST /api/backup/restore — pulihkan data dari file backup JSON (khusus owner). */
export async function POST(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);
    const data = (body.data && typeof body.data === "object" ? body.data : null) as Record<string, unknown> | null;
    if (!data) {
      return errorResponse("File backup tidak valid: bagian \"data\" tidak ditemukan", 400);
    }

    const users = asArray<Record<string, unknown>>(data.users);
    if (users.length === 0) {
      return errorResponse("Backup tidak memuat pengguna — tolak untuk mencegah kehilangan akses", 400);
    }

    const ingredients = asArray<Record<string, unknown>>(data.ingredients);
    const products = asArray<Record<string, unknown>>(data.products);
    const recipeItems = asArray<Record<string, unknown>>(data.recipeItems);
    const sales = asArray<Record<string, unknown>>(data.sales);
    const saleItems = asArray<Record<string, unknown>>(data.saleItems);
    const cashflow = asArray<Record<string, unknown>>(data.cashflow);
    const stockMovements = asArray<Record<string, unknown>>(data.stockMovements);
    const customers = asArray<Record<string, unknown>>(data.customers);
    const tables = asArray<Record<string, unknown>>(data.tables);
    const suppliers = asArray<Record<string, unknown>>(data.suppliers);
    const purchases = asArray<Record<string, unknown>>(data.purchases);
    const purchaseItems = asArray<Record<string, unknown>>(data.purchaseItems);
    const vouchers = asArray<Record<string, unknown>>(data.vouchers);
    const settings = asArray<Record<string, unknown>>(data.settings);

    const strip = (rows: Record<string, unknown>[]) =>
      rows.map((r) => {
        const copy: Record<string, unknown> = { ...r };
        for (const k of ["createdAt", "updatedAt", "expiresAt", "date"]) {
          if (copy[k] !== undefined) copy[k] = parseDate(copy[k]);
        }
        return copy;
      });

    const restoreSettings = settings[0] ?? null;

    await db.$transaction(async (tx) => {
      // hapus semua (urutan aman relasi)
      await tx.purchaseItem.deleteMany();
      await tx.purchase.deleteMany();
      await tx.saleItem.deleteMany();
      await tx.sale.deleteMany();
      await tx.cashflow.deleteMany();
      await tx.stockMovement.deleteMany();
      await tx.recipeItem.deleteMany();
      await tx.product.deleteMany();
      await tx.ingredient.deleteMany();
      await tx.voucher.deleteMany();
      await tx.customer.deleteMany();
      await tx.cafeTable.deleteMany();
      await tx.supplier.deleteMany();
      await tx.user.deleteMany();

      // pulihkan (urutan aman relasi)
      const safeUsers = strip(users).map((u) => ({
        id: String(u.id),
        username: String(u.username),
        passwordHash: String(u.passwordHash),
        name: String(u.name),
        role: String(u.role) === "owner" ? "owner" : "kasir",
        createdAt: (u.createdAt as Date | null) ?? new Date(),
        updatedAt: (u.updatedAt as Date | null) ?? new Date(),
      }));
      for (const u of safeUsers) {
        await tx.user.create({ data: u });
      }

      if (ingredients.length) {
        await tx.ingredient.createMany({ data: strip(ingredients) as never });
      }
      if (products.length) {
        await tx.product.createMany({ data: strip(products) as never });
      }
      if (recipeItems.length) {
        await tx.recipeItem.createMany({ data: strip(recipeItems) as never });
      }
      if (customers.length) {
        await tx.customer.createMany({ data: strip(customers) as never });
      }
      if (tables.length) {
        await tx.cafeTable.createMany({ data: strip(tables) as never });
      }
      if (suppliers.length) {
        await tx.supplier.createMany({ data: strip(suppliers) as never });
      }
      if (sales.length) {
        await tx.sale.createMany({ data: strip(sales) as never });
      }
      if (saleItems.length) {
        await tx.saleItem.createMany({ data: strip(saleItems) as never });
      }
      if (cashflow.length) {
        await tx.cashflow.createMany({ data: strip(cashflow) as never });
      }
      if (stockMovements.length) {
        await tx.stockMovement.createMany({ data: strip(stockMovements) as never });
      }
      if (purchases.length) {
        await tx.purchase.createMany({ data: strip(purchases) as never });
      }
      if (purchaseItems.length) {
        await tx.purchaseItem.createMany({ data: strip(purchaseItems) as never });
      }
      if (vouchers.length) {
        await tx.voucher.createMany({ data: strip(vouchers) as never });
      }
      if (restoreSettings) {
        const s = restoreSettings;
        const taxPercent = Number(s.taxPercent);
        const servicePercent = Number(s.servicePercent);
        await tx.settings.upsert({
          where: { id: "default" },
          update: {
            taxPercent: Number.isFinite(taxPercent) ? taxPercent : 0,
            servicePercent: Number.isFinite(servicePercent) ? servicePercent : 0,
          },
          create: {
            id: "default",
            taxPercent: Number.isFinite(taxPercent) ? taxPercent : 0,
            servicePercent: Number.isFinite(servicePercent) ? servicePercent : 0,
          },
        });
      }
    });

    return NextResponse.json({ ok: true, message: "Data berhasil dipulihkan dari backup" });
  } catch (err) {
    console.error("POST /api/backup/restore failed:", err);
    return errorResponse("Gagal memulihkan data. Pastikan file backup valid.", 500);
  }
}
