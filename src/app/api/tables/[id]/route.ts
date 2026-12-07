import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner, requireUser } from "@/lib/require-auth";

const TABLE_STATUSES = ["kosong", "terisi"];

// PATCH /api/tables/[id] — ubah status meja (semua pengguna) dan/atau data meja (khusus owner)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireUser();
  if (guard.error) return guard.error;
  const role = guard.session.user?.role;

  try {
    const { id } = await params;
    const body = await readJson(req);

    const data: { status?: string; name?: string; seats?: number } = {};

    // Perubahan status (kosong/terisi) boleh dilakukan semua pengguna — untuk menandai meja selesai
    if (body.status !== undefined && body.status !== null) {
      if (typeof body.status !== "string" || !TABLE_STATUSES.includes(body.status)) {
        return errorResponse("Status meja harus kosong atau terisi");
      }
      data.status = body.status;
    }

    // Perubahan nama/jumlah kursi hanya untuk pemilik
    if (body.name !== undefined || body.seats !== undefined) {
      if (role !== "owner") {
        return errorResponse("Khusus pemilik", 403);
      }
      if (body.name !== undefined && body.name !== null) {
        const name = typeof body.name === "string" ? body.name.trim() : "";
        if (!name) {
          return errorResponse("Nama meja wajib diisi");
        }
        data.name = name;
      }
      if (body.seats !== undefined && body.seats !== null && body.seats !== "") {
        const seats = Number(body.seats);
        if (!Number.isInteger(seats) || seats < 1) {
          return errorResponse("Jumlah kursi harus bilangan bulat minimal 1");
        }
        data.seats = seats;
      }
    }

    if (Object.keys(data).length === 0) {
      return errorResponse("Tidak ada perubahan yang disimpan");
    }

    const table = await db.cafeTable.update({ where: { id }, data });
    return NextResponse.json({ table });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Meja tidak ditemukan", 404);
    }
    console.error("PATCH /api/tables/[id] failed:", err);
    return errorResponse("Gagal memperbarui meja", 500);
  }
}

// DELETE /api/tables/[id] — hapus meja (khusus owner); riwayat penjualan terkait aman (SetNull)
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;
    await db.cafeTable.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Meja tidak ditemukan", 404);
    }
    console.error("DELETE /api/tables/[id] failed:", err);
    return errorResponse("Gagal menghapus meja", 500);
  }
}
