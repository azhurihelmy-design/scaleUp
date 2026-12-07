import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, prismaErrorCode, readJson } from "@/lib/api-helpers";
import { requireOwner } from "@/lib/require-auth";
import { hashPassword } from "@/lib/password";

const USER_SELECT = {
  id: true,
  username: true,
  name: true,
  role: true,
  createdAt: true,
} as const;

/** GET /api/users — daftar pengguna (khusus owner), tanpa passwordHash. */
export async function GET() {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const users = await db.user.findMany({
      orderBy: { createdAt: "asc" },
      select: USER_SELECT,
    });
    return NextResponse.json(users);
  } catch (err) {
    console.error("GET /api/users failed:", err);
    return errorResponse("Gagal memuat daftar pengguna", 500);
  }
}

/** POST /api/users — tambah pengguna baru (khusus owner). */
export async function POST(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);

    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const role = body.role === "owner" ? "owner" : "kasir";

    if (!username || username.length < 3) {
      return errorResponse("Username minimal 3 karakter", 400);
    }
    if (!name) {
      return errorResponse("Nama wajib diisi", 400);
    }
    if (password.length < 6) {
      return errorResponse("Password minimal 6 karakter", 400);
    }

    const user = await db.user.create({
      data: { username, passwordHash: hashPassword(password), name, role },
      select: USER_SELECT,
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (prismaErrorCode(err) === "P2002") {
      return errorResponse("Username sudah dipakai", 400);
    }
    console.error("POST /api/users failed:", err);
    return errorResponse("Gagal menambah pengguna", 500);
  }
}
