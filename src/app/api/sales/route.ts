import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { invoiceDateKey, startOfToday } from "@/lib/date-utils";
import { requireUser, sessionUserName } from "@/lib/require-auth";

const PAYMENT_METHODS = ["cash", "qris", "transfer"];
const MAX_INVOICE_ATTEMPTS = 5;

/** 1 poin diperoleh per Rp 10.000 belanja; 1 poin = potongan Rp 100. */
const POINT_EARN_PER = 10_000;
const POINT_VALUE = 100;

type SaleItemData = {
  productId: string;
  productName: string;
  qty: number;
  price: number;
  cost: number;
};

// GET /api/sales — riwayat penjualan dengan filter:
// ?days=7 | ?q=kata | ?method=cash|qris|transfer | ?channel=kasir|marketplace | ?from=ISO | ?to=ISO
export async function GET(req: NextRequest) {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const sp = new URL(req.url).searchParams;
    const days = Number(sp.get("days"));
    const q = (sp.get("q") || "").trim();
    const method = (sp.get("method") || "").trim();
    const channel = (sp.get("channel") || "").trim();
    const fromRaw = (sp.get("from") || "").trim();
    const toRaw = (sp.get("to") || "").trim();

    const where: Record<string, unknown> = {};
    if (Number.isFinite(days) && days > 0) {
      where.createdAt = { gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) };
    }
    if (fromRaw) {
      const from = new Date(fromRaw);
      if (!Number.isNaN(from.getTime())) {
        from.setHours(0, 0, 0, 0);
        where.createdAt = { ...(where.createdAt as object | undefined), gte: from };
      }
    }
    if (toRaw) {
      const to = new Date(toRaw);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        where.createdAt = { ...(where.createdAt as object | undefined), lte: to };
      }
    }
    if (q) {
      where.OR = [
        { invoiceNo: { contains: q } },
        { customerName: { contains: q } },
      ];
    }
    if (method && PAYMENT_METHODS.includes(method)) where.paymentMethod = method;
    if (channel) where.channel = channel;

    const sales = await db.sale.findMany({
      where,
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    return NextResponse.json(sales);
  } catch (err) {
    console.error("GET /api/sales failed:", err);
    return errorResponse("Gagal memuat riwayat penjualan", 500);
  }
}

// POST /api/sales — simpan transaksi: HPP, stok, arus kas, pajak/service,
// voucher, pelanggan & poin, meja dine-in.
export async function POST(req: NextRequest) {
  const guard = await requireUser();
  if (guard.error) return guard.error;
  const userName = sessionUserName(guard.session);

  try {
    const body = await readJson(req);

    // ---- Validasi item ----
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const qtyByProduct = new Map<string, number>();
    for (const entry of rawItems) {
      const item = entry as { productId?: unknown; qty?: unknown };
      const productId = typeof item?.productId === "string" ? item.productId : "";
      const qty = Number(item?.qty);
      if (!productId || !Number.isFinite(qty) || qty <= 0) {
        return errorResponse("Setiap item harus punya productId dan qty lebih dari 0");
      }
      qtyByProduct.set(productId, (qtyByProduct.get(productId) ?? 0) + qty);
    }
    if (qtyByProduct.size === 0) {
      return errorResponse("Daftar item penjualan tidak boleh kosong");
    }

    // ---- Validasi pembayaran ----
    const paymentMethod =
      typeof body.paymentMethod === "string" && PAYMENT_METHODS.includes(body.paymentMethod)
        ? body.paymentMethod
        : null;
    if (!paymentMethod) {
      return errorResponse("Metode pembayaran harus cash, qris, atau transfer");
    }

    const channel = typeof body.channel === "string" && body.channel.trim() ? body.channel.trim() : "kasir";
    const freeTextCustomer =
      typeof body.customerName === "string" && body.customerName.trim() ? body.customerName.trim() : null;
    const manualDiscount = Math.max(0, Math.round(Number(body.discount) || 0));
    const applyTax = body.applyTax !== false;
    const voucherCode =
      typeof body.voucherCode === "string" && body.voucherCode.trim()
        ? body.voucherCode.trim().toUpperCase()
        : null;
    const customerId = typeof body.customerId === "string" && body.customerId.trim() ? body.customerId.trim() : null;
    const tableId = typeof body.tableId === "string" && body.tableId.trim() ? body.tableId.trim() : null;
    const redeemedPoints = Math.max(0, Math.floor(Number(body.redeemedPoints) || 0));

    // ---- Ambil produk + resep, hitung subtotal & HPP ----
    const productIds = Array.from(qtyByProduct.keys());
    const products = await db.product.findMany({
      where: { id: { in: productIds } },
      include: { recipeItems: { include: { ingredient: true } } },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));
    for (const productId of productIds) {
      if (!productMap.has(productId)) {
        return errorResponse("Ada produk yang tidak ditemukan", 400);
      }
    }

    const now = new Date();
    const dateKey = invoiceDateKey(now);
    const todayStart = startOfToday(now);

    let subtotal = 0;
    let totalCost = 0;
    const saleItemData: SaleItemData[] = [];
    const ingredientOut = new Map<string, number>();

    for (const [productId, qty] of qtyByProduct) {
      const product = productMap.get(productId)!;
      const hppPerUnit = product.recipeItems.reduce(
        (sum, ri) => sum + (ri.ingredient?.costPerUnit ?? 0) * ri.quantity,
        0
      );
      const price = Math.round(product.sellingPrice);
      const unitCost = Math.round(hppPerUnit);

      subtotal += price * qty;
      totalCost += unitCost * qty;
      saleItemData.push({ productId, productName: product.name, qty, price, cost: unitCost });

      for (const ri of product.recipeItems) {
        ingredientOut.set(ri.ingredientId, (ingredientOut.get(ri.ingredientId) ?? 0) + ri.quantity * qty);
      }
    }

    // ---- Diskon manual ----
    const discount = Math.min(manualDiscount, subtotal);

    // ---- Validasi voucher ----
    let voucher: { id: string; code: string; discount: number } | null = null;
    if (voucherCode) {
      const v = await db.voucher.findUnique({ where: { code: voucherCode } });
      if (!v) return errorResponse(`Voucher "${voucherCode}" tidak ditemukan`, 400);
      if (!v.isActive) return errorResponse(`Voucher "${voucherCode}" sedang tidak aktif`, 400);
      if (v.expiresAt && v.expiresAt.getTime() < now.getTime()) {
        return errorResponse(`Voucher "${voucherCode}" sudah kedaluwarsa`, 400);
      }
      if (subtotal < v.minSpend) {
        return errorResponse(
          `Minimum belanja voucher "${voucherCode}" adalah Rp ${Math.round(v.minSpend)}`,
          400
        );
      }
      const raw = v.type === "percent" ? Math.round((subtotal * v.value) / 100) : Math.round(v.value);
      const voucherDiscount = Math.max(0, Math.min(raw, subtotal - discount));
      voucher = { id: v.id, code: v.code, discount: voucherDiscount };
    }

    // ---- Validasi pelanggan & poin ----
    let customer: { id: string; name: string; points: number } | null = null;
    if (customerId) {
      const c = await db.customer.findUnique({ where: { id: customerId } });
      if (!c) return errorResponse("Pelanggan tidak ditemukan", 400);
      customer = { id: c.id, name: c.name, points: c.points };
    }
    const pointDiscount = redeemedPoints * POINT_VALUE;
    if (customer && redeemedPoints > customer.points) {
      return errorResponse(
        `Poin ${customer.name} hanya ${customer.points} (${redeemedPoints} diminta)`,
        400
      );
    }
    if (redeemedPoints > 0 && !customer) {
      return errorResponse("Tukar poin hanya untuk pelanggan terdaftar", 400);
    }
    const remainingBase = subtotal - discount - (voucher?.discount ?? 0);
    const cappedPointDiscount = Math.min(pointDiscount, Math.max(0, remainingBase));

    // ---- Pajak & biaya layanan dari pengaturan ----
    const settings = await db.settings.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default", taxPercent: 0, servicePercent: 0 },
    });
    const taxableBase = Math.max(0, remainingBase - cappedPointDiscount);
    const tax = applyTax ? Math.round((taxableBase * settings.taxPercent) / 100) : 0;
    const serviceCharge = applyTax ? Math.round((taxableBase * settings.servicePercent) / 100) : 0;

    const total = taxableBase + tax + serviceCharge;
    const cost = Math.round(totalCost);
    const profit = taxableBase - cost; // laba dihitung dari pendapatan neto

    // ---- Meja dine-in ----
    let table: { id: string; name: string } | null = null;
    if (tableId) {
      const t = await db.cafeTable.findUnique({ where: { id: tableId } });
      if (!t) return errorResponse("Meja tidak ditemukan", 400);
      table = { id: t.id, name: t.name };
    }

    // ---- Simpan transaksi (retry jika nomor invoice bentrok) ----
    let sale: Awaited<ReturnType<typeof createSaleTx>> | null = null;
    for (let attempt = 0; attempt < MAX_INVOICE_ATTEMPTS; attempt++) {
      try {
        sale = await createSaleTx({
          dateKey,
          todayStart,
          now,
          attempt,
          subtotal,
          discount,
          voucher,
          customer,
          table,
          redeemedPoints: customer ? Math.min(redeemedPoints, Math.ceil(cappedPointDiscount / POINT_VALUE)) : 0,
          tax,
          serviceCharge,
          total,
          cost,
          profit,
          paymentMethod,
          channel,
          freeTextCustomer,
          userName,
          saleItemData,
          ingredientOut,
        });
        break;
      } catch (txErr) {
        const isInvoiceClash = prismaErrorCode(txErr) === "P2002";
        if (!isInvoiceClash || attempt === MAX_INVOICE_ATTEMPTS - 1) {
          throw txErr;
        }
      }
    }

    if (!sale) {
      return errorResponse("Gagal membuat nomor invoice, silakan coba lagi", 500);
    }
    return NextResponse.json({ sale }, { status: 201 });
  } catch (err) {
    console.error("POST /api/sales failed:", err);
    return errorResponse("Gagal menyimpan transaksi penjualan", 500);
  }
}

/** Satu percobaan transaksi penjualan: Sale + items + stok + cashflow + poin + meja + voucher. */
async function createSaleTx(input: {
  dateKey: string;
  todayStart: Date;
  now: Date;
  attempt: number;
  subtotal: number;
  discount: number;
  voucher: { id: string; code: string; discount: number } | null;
  customer: { id: string; name: string; points: number } | null;
  table: { id: string; name: string } | null;
  redeemedPoints: number;
  tax: number;
  serviceCharge: number;
  total: number;
  cost: number;
  profit: number;
  paymentMethod: string;
  channel: string;
  freeTextCustomer: string | null;
  userName: string | null;
  saleItemData: SaleItemData[];
  ingredientOut: Map<string, number>;
}) {
  return db.$transaction(async (tx) => {
    const seq = (await tx.sale.count({ where: { createdAt: { gte: input.todayStart } } })) + 1 + input.attempt;
    const invoiceNo = `INV-${input.dateKey}-${String(seq).padStart(4, "0")}`;

    const created = await tx.sale.create({
      data: {
        invoiceNo,
        total: input.total,
        cost: input.cost,
        profit: input.profit,
        paymentMethod: input.paymentMethod,
        channel: input.channel,
        customerName:
          input.customer?.name ?? input.freeTextCustomer,
        discount: input.discount,
        voucherCode: input.voucher?.code ?? null,
        voucherDiscount: input.voucher?.discount ?? 0,
        redeemedPoints: input.redeemedPoints,
        tax: input.tax,
        serviceCharge: input.serviceCharge,
        customerId: input.customer?.id ?? null,
        tableId: input.table?.id ?? null,
        tableName: input.table?.name ?? null,
        userName: input.userName,
        items: { create: input.saleItemData },
      },
      include: { items: true },
    });

    // kurangi stok bahan + catat mutasi keluar (agregat per bahan)
    for (const [ingredientId, usedQty] of input.ingredientOut) {
      const ingredient = await tx.ingredient.findUnique({ where: { id: ingredientId } });
      if (ingredient) {
        await tx.ingredient.update({
          where: { id: ingredientId },
          data: { stock: Math.max(0, ingredient.stock - usedQty) },
        });
      }
      await tx.stockMovement.create({
        data: {
          ingredientId,
          type: "out",
          quantity: usedQty,
          note: `Penjualan ${invoiceNo}`,
        },
      });
    }

    // catat arus kas masuk
    await tx.cashflow.create({
      data: {
        type: "income",
        category: "Penjualan",
        amount: input.total,
        note: `Penjualan ${invoiceNo}`,
        date: input.now,
      },
    });

    // poin loyalitas: kurangi poin ditukar, tambah poin baru
    if (input.customer) {
      const earned = Math.floor(input.total / POINT_EARN_PER);
      const newPoints = Math.max(
        0,
        input.customer.points - input.redeemedPoints + earned
      );
      await tx.customer.update({
        where: { id: input.customer.id },
        data: { points: newPoints },
      });
    }

    // tandai meja terisi
    if (input.table) {
      await tx.cafeTable.update({
        where: { id: input.table.id },
        data: { status: "terisi" },
      });
    }

    // hitung pemakaian voucher
    if (input.voucher) {
      await tx.voucher.update({
        where: { id: input.voucher.id },
        data: { usageCount: { increment: 1 } },
      });
    }

    return created;
  });
}
