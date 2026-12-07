import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";

/**
 * DELETE /api/users/[id] — hapus pengguna (khusus owner).
 * Proteksi: tidak boleh menghapus akun sendiri, dan harus tersisa minimal satu pemilik.
 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { id } = await params;

    const target = await db.user.findUnique({ where: { id } });
    if (!target) {
      return errorResponse("Pengguna tidak ditemukan", 404);
    }

    // session.user tidak memuat id (JWT) — cocokkan lewat username
    const myUsername = guard.session.user?.username;
    if (myUsername && target.username === myUsername) {
      return errorResponse("Tidak bisa menghapus akun sendiri", 400);
    }

    if (target.role === "owner") {
      const ownerCount = await db.user.count({ where: { role: "owner" } });
      if (ownerCount <= 1) {
        return errorResponse("Harus tersisa minimal satu pemilik", 400);
      }
    }

    await db.user.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (prismaErrorCode(err) === "P2025") {
      return errorResponse("Pengguna tidak ditemukan", 404);
    }
    console.error("DELETE /api/users/[id] failed:", err);
    return errorResponse("Gagal menghapus pengguna", 500);
  }
}
