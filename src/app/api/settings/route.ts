import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, readJson } from "@/lib/api-helpers";
import { requireOwner, requireUser } from "@/lib/require-auth";

/** GET /api/settings — pengaturan global (pajak & biaya layanan). */
export async function GET() {
  const guard = await requireUser();
  if (guard.error) return guard.error;

  try {
    const settings = await db.settings.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default", taxPercent: 0, servicePercent: 0 },
    });
    return NextResponse.json(settings);
  } catch (err) {
    console.error("GET /api/settings failed:", err);
    return errorResponse("Gagal memuat pengaturan", 500);
  }
}

/** PATCH /api/settings — ubah pajak & biaya layanan (khusus owner). */
export async function PATCH(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const body = await readJson(req);
    const clampPercent = (v: unknown, max: number) => {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) return 0;
      return Math.min(max, Math.round(n * 10) / 10);
    };
    const data = {
      taxPercent: clampPercent(body.taxPercent, 20),
      servicePercent: clampPercent(body.servicePercent, 15),
    };

    const settings = await db.settings.upsert({
      where: { id: "default" },
      update: data,
      create: { id: "default", ...data },
    });
    return NextResponse.json({ settings });
  } catch (err) {
    console.error("PATCH /api/settings failed:", err);
    return errorResponse("Gagal menyimpan pengaturan", 500);
  }
}
