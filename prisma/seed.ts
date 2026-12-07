import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

// deterministic pseudo-random
let seedState = 42;
function rnd() {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296;
  return seedState / 4294967296;
}
function between(min: number, max: number) {
  return Math.floor(rnd() * (max - min + 1)) + min;
}

async function main() {
  await db.stockMovement.deleteMany();
  await db.cashflow.deleteMany();
  await db.saleItem.deleteMany();
  await db.sale.deleteMany();
  await db.recipeItem.deleteMany();
  await db.product.deleteMany();
  await db.ingredient.deleteMany();

  // ============ BAHAN BAKU ============
  const ingData = [
    { name: "Kopi Bubuk Arabika", unit: "gram", stock: 4500, minStock: 1000, costPerUnit: 120 },
    { name: "Susu UHT Full Cream", unit: "ml", stock: 24000, minStock: 5000, costPerUnit: 16 },
    { name: "Gula Aren Cair", unit: "ml", stock: 8000, minStock: 2000, costPerUnit: 10 },
    { name: "Sirup Vanila", unit: "ml", stock: 3500, minStock: 1000, costPerUnit: 28 },
    { name: "Matcha Powder", unit: "gram", stock: 900, minStock: 300, costPerUnit: 210 },
    { name: "Es Batu", unit: "gram", stock: 50000, minStock: 10000, costPerUnit: 1.5 },
    { name: "Cup 16oz + Lid", unit: "pcs", stock: 900, minStock: 200, costPerUnit: 1200 },
    { name: "Sedotan Kertas", unit: "pcs", stock: 1100, minStock: 300, costPerUnit: 200 },
    { name: "Tepung Terigu", unit: "gram", stock: 15000, minStock: 3000, costPerUnit: 12 },
    { name: "Mentega", unit: "gram", stock: 2200, minStock: 500, costPerUnit: 85 },
    { name: "Telur", unit: "pcs", stock: 250, minStock: 60, costPerUnit: 2200 },
    { name: "Keju Cheddar", unit: "gram", stock: 1800, minStock: 500, costPerUnit: 95 },
    { name: "Krim Kocok (Whipping Cream)", unit: "ml", stock: 4200, minStock: 1000, costPerUnit: 42 },
    { name: "Roti Tawar", unit: "pcs", stock: 90, minStock: 30, costPerUnit: 4500 },
    { name: "Kemasan Box Roti", unit: "pcs", stock: 150, minStock: 40, costPerUnit: 900 },
  ];

  const ingredients: Record<string, { id: string; unit: string; costPerUnit: number; stock: number }> = {};
  for (const d of ingData) {
    const ing = await db.ingredient.create({ data: d });
    ingredients[d.name] = ing;
    await db.stockMovement.create({
      data: {
        ingredientId: ing.id,
        type: "in",
        quantity: d.stock,
        note: "Stok awal",
        createdAt: new Date(Date.now() - 20 * 86400000),
      },
    });
  }

  // ============ PRODUK + RESEP ============
  type RecipeSpec = { ing: string; qty: number }[];
  const prodData: {
    name: string;
    category: string;
    emoji: string;
    sellingPrice: number;
    recipe: RecipeSpec;
  }[] = [
    {
      name: "Kopi Susu Aren",
      category: "Minuman",
      emoji: "☕",
      sellingPrice: 18000,
      recipe: [
        { ing: "Kopi Bubuk Arabika", qty: 15 },
        { ing: "Susu UHT Full Cream", qty: 150 },
        { ing: "Gula Aren Cair", qty: 25 },
        { ing: "Es Batu", qty: 120 },
        { ing: "Cup 16oz + Lid", qty: 1 },
        { ing: "Sedotan Kertas", qty: 1 },
      ],
    },
    {
      name: "Americano",
      category: "Minuman",
      emoji: "🥤",
      sellingPrice: 15000,
      recipe: [
        { ing: "Kopi Bubuk Arabika", qty: 18 },
        { ing: "Es Batu", qty: 150 },
        { ing: "Cup 16oz + Lid", qty: 1 },
        { ing: "Sedotan Kertas", qty: 1 },
      ],
    },
    {
      name: "Matcha Latte",
      category: "Minuman",
      emoji: "🍵",
      sellingPrice: 22000,
      recipe: [
        { ing: "Matcha Powder", qty: 8 },
        { ing: "Susu UHT Full Cream", qty: 180 },
        { ing: "Es Batu", qty: 120 },
        { ing: "Cup 16oz + Lid", qty: 1 },
        { ing: "Sedotan Kertas", qty: 1 },
      ],
    },
    {
      name: "Vanilla Latte",
      category: "Minuman",
      emoji: "🍦",
      sellingPrice: 20000,
      recipe: [
        { ing: "Kopi Bubuk Arabika", qty: 15 },
        { ing: "Susu UHT Full Cream", qty: 160 },
        { ing: "Sirup Vanila", qty: 20 },
        { ing: "Es Batu", qty: 120 },
        { ing: "Cup 16oz + Lid", qty: 1 },
        { ing: "Sedotan Kertas", qty: 1 },
      ],
    },
    {
      name: "Croissant Mentega",
      category: "Makanan",
      emoji: "🥐",
      sellingPrice: 15000,
      recipe: [
        { ing: "Tepung Terigu", qty: 90 },
        { ing: "Mentega", qty: 35 },
        { ing: "Telur", qty: 0.3 },
        { ing: "Kemasan Box Roti", qty: 1 },
      ],
    },
    {
      name: "Roti Bakar Keju",
      category: "Makanan",
      emoji: "🥪",
      sellingPrice: 17000,
      recipe: [
        { ing: "Roti Tawar", qty: 2 },
        { ing: "Keju Cheddar", qty: 40 },
        { ing: "Mentega", qty: 10 },
        { ing: "Kemasan Box Roti", qty: 1 },
      ],
    },
    {
      name: "Caramel Frappuccino",
      category: "Minuman",
      emoji: "🧋",
      sellingPrice: 25000,
      recipe: [
        { ing: "Kopi Bubuk Arabika", qty: 15 },
        { ing: "Susu UHT Full Cream", qty: 120 },
        { ing: "Krim Kocok (Whipping Cream)", qty: 30 },
        { ing: "Sirup Vanila", qty: 15 },
        { ing: "Es Batu", qty: 130 },
        { ing: "Cup 16oz + Lid", qty: 1 },
        { ing: "Sedotan Kertas", qty: 1 },
      ],
    },
  ];

  const products: Record<string, { id: string; hpp: number; price: number }> = {};
  for (const p of prodData) {
    const prod = await db.product.create({
      data: {
        name: p.name,
        category: p.category,
        emoji: p.emoji,
        sellingPrice: p.sellingPrice,
      },
    });
    let hpp = 0;
    for (const r of p.recipe) {
      const ing = ingredients[r.ing];
      await db.recipeItem.create({
        data: { productId: prod.id, ingredientId: ing.id, quantity: r.qty },
      });
      hpp += ing.costPerUnit * r.qty;
    }
    products[p.name] = { id: prod.id, hpp: Math.round(hpp), price: p.sellingPrice };
  }

  // ============ PENJUALAN 14 HARI TERAKHIR ============
  const productNames = Object.keys(products);
  const payments = ["cash", "qris", "transfer"];
  let invoiceSeq = 1;

  for (let day = 13; day >= 0; day--) {
    const txCount = day === 0 ? between(4, 8) : between(8, 16);
    for (let t = 0; t < txCount; t++) {
      const created = new Date(Date.now() - day * 86400000);
      created.setHours(between(8, 20), between(0, 59), between(0, 59), 0);

      const itemCount = between(1, 3);
      const chosen = new Set<string>();
      while (chosen.size < itemCount) chosen.add(productNames[between(0, productNames.length - 1)]);

      let total = 0;
      let cost = 0;
      const items: { productId: string; productName: string; qty: number; price: number; cost: number }[] = [];
      for (const name of chosen) {
        const p = products[name];
        const qty = between(1, 2);
        total += p.price * qty;
        cost += p.hpp * qty;
        items.push({ productId: p.id, productName: name, qty, price: p.price, cost: p.hpp });
      }

      const dateStr = created.toISOString().slice(0, 10).replace(/-/g, "");
      const sale = await db.sale.create({
        data: {
          invoiceNo: `INV-${dateStr}-${String(invoiceSeq++).padStart(4, "0")}`,
          total,
          cost,
          profit: total - cost,
          paymentMethod: payments[between(0, 2)],
          channel: rnd() > 0.85 ? "marketplace" : "kasir",
          customerName: rnd() > 0.7 ? ["Budi", "Sari", "Andi", "Rina", "Dewi", "Joko"][between(0, 5)] : null,
          createdAt: created,
          items: { create: items },
        },
      });

      // catat income cashflow otomatis untuk penjualan
      await db.cashflow.create({
        data: {
          type: "income",
          category: "Penjualan",
          amount: total,
          note: `Penjualan ${sale.invoiceNo}`,
          date: created,
        },
      });
    }
  }

  // ============ PENGELUARAN ============
  const expenses = [
    { category: "Sewa Tempat", amount: 3000000, daysAgo: 12, note: "Sewa kios bulan ini" },
    { category: "Gaji Karyawan", amount: 2400000, daysAgo: 10, note: "Gaji 2 barista (per minggu)" },
    { category: "Listrik & Air", amount: 450000, daysAgo: 9, note: "Token listrik" },
    { category: "Promosi & Iklan", amount: 300000, daysAgo: 7, note: "Boost IG + TikTok" },
    { category: "Bahan Baku", amount: 1850000, daysAgo: 6, note: "Restock kopi & susu" },
    { category: "Peralatan", amount: 750000, daysAgo: 4, note: "Ganti kettle & filter" },
    { category: "Bahan Baku", amount: 1200000, daysAgo: 2, note: "Restock cup & sedotan" },
  ];
  for (const e of expenses) {
    const d = new Date(Date.now() - e.daysAgo * 86400000);
    d.setHours(10, 0, 0, 0);
    await db.cashflow.create({
      data: { type: "expense", category: e.category, amount: e.amount, note: e.note, date: d },
    });
  }

  const counts = {
    ingredients: await db.ingredient.count(),
    products: await db.product.count(),
    sales: await db.sale.count(),
    cashflow: await db.cashflow.count(),
  };
  console.log("Seed done:", counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
