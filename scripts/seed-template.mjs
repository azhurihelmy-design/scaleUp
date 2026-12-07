/**
 * Isi template DB kosong dengan akun default (pemilik & kasir).
 * Pemakaian:
 *   DATABASE_URL="file:/absolut/ke/electron-app/db/app-template.db" node scripts/seed-template.mjs
 * (jalankan dari folder root proyek agar bisa resolve @prisma/client)
 */
import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "crypto";

const hash = (p) => {
  const s = randomBytes(16).toString("hex");
  return `${s}:${scryptSync(p, s, 64).toString("hex")}`;
};

const db = new PrismaClient();

await db.user.upsert({
  where: { username: "pemilik" },
  update: {},
  create: {
    username: "pemilik",
    passwordHash: hash("pemilik123"),
    name: "Pemilik",
    role: "owner",
  },
});
await db.user.upsert({
  where: { username: "kasir" },
  update: {},
  create: {
    username: "kasir",
    passwordHash: hash("kasir123"),
    name: "Kasir",
    role: "kasir",
  },
});
await db.settings.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } });

console.log("seeded:", await db.user.count(), "users");
await db.$disconnect();
