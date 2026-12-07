// Skrip maintenance: kosongkan seluruh data penjualan.
// Menghapus: transaksi penjualan (+ item, ikut cascade), catatan kas otomatis
// kategori "Penjualan", dan mutasi stok keluar yang merujuk invoice penjualan.
// Stok bahan saat ini TIDAK diubah.
// Jalankan: bun run scripts/clear-sales.ts
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const sales = await db.sale.count();
  const saleItems = await db.saleItem.count();
  const cash = await db.cashflow.count({ where: { category: "Penjualan" } });
  const moves = await db.stockMovement.count({ where: { note: { startsWith: "Penjualan " } } });

  console.log("Data yang akan dihapus:");
  console.log(`  - Transaksi penjualan : ${sales}`);
  console.log(`  - Item transaksi      : ${saleItems}`);
  console.log(`  - Catatan kas penjualan: ${cash}`);
  console.log(`  - Mutasi stok penjualan: ${moves}`);

  if (sales === 0 && cash === 0 && moves === 0) {
    console.log("Tidak ada data penjualan untuk dihapus.");
    return;
  }

  await db.$transaction([
    db.cashflow.deleteMany({ where: { category: "Penjualan" } }),
    db.stockMovement.deleteMany({ where: { note: { startsWith: "Penjualan " } } }),
    db.sale.deleteMany({}),
  ]);

  console.log("Selesai. Verifikasi sisa data:");
  console.log(`  - Transaksi penjualan : ${await db.sale.count()}`);
  console.log(`  - Catatan kas penjualan: ${await db.cashflow.count({ where: { category: "Penjualan" } })}`);
  console.log(`  - Mutasi stok penjualan: ${await db.stockMovement.count({ where: { note: { startsWith: "Penjualan " } } })}`);
  const products = await db.product.count();
  const ingredients = await db.ingredient.count();
  console.log(`  - Produk & bahan baku tetap: ${products} produk, ${ingredients} bahan`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
