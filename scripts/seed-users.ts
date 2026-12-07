/**
 * Seed akun awal ScaleUP.
 * Jalankan: bun run scripts/seed-users.ts
 * Membuat:
 *  - pemilik / pemilik123  (role: owner)
 *  - kasir / kasir123      (role: kasir)
 *  - baris Settings default
 * Idempotent: aman dijalankan berulang.
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const db = new PrismaClient();

const ACCOUNTS = [
  { username: "pemilik", password: "pemilik123", name: "Pemilik", role: "owner" },
  { username: "kasir", password: "kasir123", name: "Kasir 1", role: "kasir" },
];

async function main() {
  for (const acc of ACCOUNTS) {
    const existing = await db.user.findUnique({ where: { username: acc.username } });
    if (existing) {
      console.log(`- user "${acc.username}" sudah ada, dilewati`);
      continue;
    }
    await db.user.create({
      data: {
        username: acc.username,
        passwordHash: hashPassword(acc.password),
        name: acc.name,
        role: acc.role,
      },
    });
    console.log(`+ user "${acc.username}" (${acc.role}) dibuat`);
  }

  await db.settings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default", taxPercent: 0, servicePercent: 0 },
  });
  console.log("+ settings default siap");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
