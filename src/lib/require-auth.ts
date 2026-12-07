import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import type { Session } from "next-auth";
import { authOptions } from "@/lib/auth";

type Guard =
  | { session: Session; error?: undefined }
  | { session?: undefined; error: NextResponse };

/** Wajib sudah login (owner maupun kasir). */
export async function requireUser(): Promise<Guard> {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Belum login" }, { status: 401 }) };
  }
  return { session };
}

/** Wajib login sebagai pemilik (owner). Kasir akan ditolak 403. */
export async function requireOwner(): Promise<Guard> {
  const guard = await requireUser();
  if (guard.error) return guard;
  if (guard.session.user?.role !== "owner") {
    return {
      error: NextResponse.json(
        { error: "Fitur ini khusus pemilik (owner)" },
        { status: 403 }
      ),
    };
  }
  return { session: guard.session };
}

/** Nama pengguna yang sedang login (untuk snapshot kasir). */
export function sessionUserName(session: Session): string | null {
  return session.user?.name ?? session.user?.username ?? null;
}
