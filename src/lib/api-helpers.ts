import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

export type JsonBody = Record<string, unknown>;

/** Safely read a JSON object body; returns {} when the parse fails or body is not an object. */
export async function readJson(req: Request): Promise<JsonBody> {
  try {
    const data: unknown = await req.json();
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return data as JsonBody;
    }
    return {};
  } catch {
    return {};
  }
}

/** Standard JSON error response. */
export function errorResponse(message: string, status: number = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Prisma known request error code (e.g. "P2002", "P2025", "P2003") or null. */
export function prismaErrorCode(err: unknown): string | null {
  return err instanceof Prisma.PrismaClientKnownRequestError ? err.code : null;
}

/** Parse a numeric query param; returns null when missing or invalid. */
export function numParam(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
