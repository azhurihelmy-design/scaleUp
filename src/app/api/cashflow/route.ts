import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, numParam, readJson } from "@/lib/api-helpers";
import { requireUser } from "@/lib/require-auth";

// GET /api/cashflow?days=30 — daftar arus kas (urut tanggal desc)
export async function GET(req: NextRequest) {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const days = numParam(new URL(req.url).searchParams.get("days"));
    const dateFilter = days !== null && days > 0
      ? { gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) }
      : undefined;

    const cashflows = await db.cashflow.findMany({
      where: dateFilter ? { date: dateFilter } : undefined,
      orderBy: { date: "desc" },
    });
    return NextResponse.json(cashflows);
  } catch (err) {
    console.error("GET /api/cashflow failed:", err);
    return errorResponse("Gagal memuat arus kas", 500);
  }
}

// POST /api/cashflow — catat uang masuk / keluar manual
export async function POST(req: NextRequest) {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);

    const type = body.type === "income" || body.type === "expense" ? body.type : null;
    if (!type) {
      return errorResponse("Tipe harus income atau expense");
    }

    const category = typeof body.category === "string" ? body.category.trim() : "";
    if (!category) {
      return errorResponse("Kategori wajib diisi");
    }

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return errorResponse("Nominal harus lebih dari 0");
    }

    const note = typeof body.note === "string" && body.note.trim() ? body.note.trim() : null;
    let date = new Date();
    if (typeof body.date === "string" && body.date.trim()) {
      const parsed = new Date(body.date);
      if (!Number.isNaN(parsed.getTime())) date = parsed;
    }

    const cashflow = await db.cashflow.create({
      data: { type, category, amount: Math.round(amount), note, date },
    });
    return NextResponse.json({ cashflow }, { status: 201 });
  } catch (err) {
    console.error("POST /api/cashflow failed:", err);
    return errorResponse("Gagal menyimpan arus kas", 500);
  }
}
