import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { errorResponse, readJson } from "@/lib/api-helpers";

const FALLBACK_STRATEGY =
  "Naikkan margin bertahap: mulai dari harga kompetitif untuk memancing pembeli pertama, lalu geser ke harga standar begitu produkmu mulai dikenal. Pantau omzet dan reaksi pelanggan tiap minggu, lalu uji harga premium saat permintaan sudah stabil.";

const FALLBACK_TARGET =
  "Pelanggan lokal Indonesia yang mencari produk berkualitas dengan harga terjangkau.";

const FALLBACK_REASONING: Record<string, string> = {
  Kompetitif: "Harga ramah di kantong untuk menarik pelanggan baru dan bersaing dengan warung sekitar.",
  Standar: "Keseimbangan terbaik antara margin yang sehat dan harga yang tetap terjangkau.",
  Premium: "Cocok kalau rasa, kemasan, atau pengalamanmu punya nilai lebih dibanding kompetitor.",
};

const TIER_MULTIPLIERS: Record<string, number> = {
  Kompetitif: 1.3,
  Standar: 1.6,
  Premium: 2.0,
};

const TIERS = ["Kompetitif", "Standar", "Premium"];

function round500(n: number): number {
  return Math.round(n / 500) * 500;
}

/** Kelipatan 500 pertama yang benar-benar di atas n. */
function next500Above(n: number): number {
  return Math.floor(n / 500) * 500 + 500;
}

function marginPercent(price: number, hpp: number): number {
  if (price <= 0) return 0;
  return Math.round(((price - hpp) / price) * 1000) / 10;
}

function buildFallback(productName: string, hpp: number, targetMarket: string) {
  const recommendations = TIERS.map((tier) => {
    const price = Math.max(round500(hpp * TIER_MULTIPLIERS[tier]), next500Above(hpp));
    return {
      tier,
      price,
      marginPercent: marginPercent(price, hpp),
      reasoning: FALLBACK_REASONING[tier],
    };
  });
  return {
    productName,
    hpp,
    recommendations,
    strategy: FALLBACK_STRATEGY,
    targetMarket: targetMarket || FALLBACK_TARGET,
  };
}

/** Ambil JSON dari teks AI: buang markdown fence, ambil blok { ... } paling luar. */
function extractJsonObject(text: string): unknown {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error("Tidak menemukan JSON pada jawaban AI");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

/** Rapikan jawaban AI: validasi struktur, paksa price > hpp & kelipatan 500, hitung ulang margin. */
function normalizeAiResponse(
  parsed: unknown,
  productName: string,
  hpp: number,
  targetMarket: string
) {
  const obj = (parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null) as
    | { recommendations?: unknown; strategy?: unknown; targetMarket?: unknown }
    | null;
  if (!obj || !Array.isArray(obj.recommendations) || obj.recommendations.length < TIERS.length) {
    throw new Error("Format jawaban AI tidak sesuai");
  }

  const recommendations = TIERS.map((tier, index) => {
    const raw = (obj.recommendations as Record<string, unknown>[])[index] ?? {};
    let price = round500(Number(raw.price));
    if (!Number.isFinite(price) || price <= 0 || price <= hpp) {
      price = Math.max(round500(hpp * TIER_MULTIPLIERS[tier]), next500Above(hpp));
    }
    const reasoning =
      typeof raw.reasoning === "string" && raw.reasoning.trim()
        ? raw.reasoning.trim()
        : FALLBACK_REASONING[tier];
    return { tier, price, marginPercent: marginPercent(price, hpp), reasoning };
  });

  const strategy =
    typeof obj.strategy === "string" && obj.strategy.trim() ? obj.strategy.trim() : FALLBACK_STRATEGY;
  const finalTarget =
    typeof obj.targetMarket === "string" && obj.targetMarket.trim()
      ? obj.targetMarket.trim()
      : targetMarket || FALLBACK_TARGET;

  return { productName, hpp, recommendations, strategy, targetMarket: finalTarget };
}

// POST /api/ai/recommend-price — rekomendasi harga berbasis AI (dengan fallback deterministik)
export async function POST(req: NextRequest) {
  try {
    const body = await readJson(req);

    const productName = typeof body.productName === "string" ? body.productName.trim() : "";
    const hpp = Number(body.hpp);
    if (!productName || !Number.isFinite(hpp) || hpp < 0) {
      return errorResponse("productName dan hpp wajib diisi dengan benar");
    }

    const category = typeof body.category === "string" ? body.category.trim() : "";
    const targetMarket = typeof body.targetMarket === "string" ? body.targetMarket.trim() : "";
    const competitorPrice = Number(body.competitorPrice);
    const hasCompetitor = Number.isFinite(competitorPrice) && competitorPrice > 0;

    const prompt = [
      `Produk: ${productName}`,
      `Kategori: ${category || "Umum"}`,
      `Target pasar: ${targetMarket || "pasaran lokal Indonesia"}`,
      `HPP (harga pokok produksi) per porsi: Rp ${Math.round(hpp)}`,
      hasCompetitor ? `Harga kompetitor: Rp ${Math.round(competitorPrice)}` : "",
      "",
      "Beri rekomendasi harga jual dalam format JSON PERSIS seperti ini:",
      '{"recommendations":[{"tier":"Kompetitif","price":0,"marginPercent":0,"reasoning":"..."},{"tier":"Standar","price":0,"marginPercent":0,"reasoning":"..."},{"tier":"Premium","price":0,"marginPercent":0,"reasoning":"..."}],"strategy":"...","targetMarket":"..."}',
      "",
      "Aturan WAJIB:",
      "- price dibulatkan ke kelipatan 500 terdekat dan harus lebih besar dari HPP.",
      "- marginPercent = (price - HPP) / price * 100.",
      "- reasoning: 1-2 kalimat bahasa Indonesia santai. strategy: 2-3 kalimat.",
      "- targetMarket: deskripsi singkat pembeli potensial.",
      "- Jawab HANYA JSON mentah tanpa markdown dan tanpa teks tambahan.",
    ]
      .filter((line) => line !== "")
      .join("\n");

    try {
      const zai = await ZAI.create();
      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: "assistant",
            content: "Kamu konsultan pricing UMKM Indonesia. Jawab HANYA dengan JSON valid tanpa teks lain.",
          },
          { role: "user", content: prompt },
        ],
        thinking: { type: "disabled" },
      });
      const text = completion.choices[0]?.message?.content ?? "";
      const parsed = extractJsonObject(text);
      const result = normalizeAiResponse(parsed, productName, hpp, targetMarket);
      return NextResponse.json(result);
    } catch (aiErr) {
      // AI gagal / format tidak valid -> fallback deterministik, tetap 200
      console.error("AI recommend-price fallback:", aiErr);
      return NextResponse.json(buildFallback(productName, hpp, targetMarket));
    }
  } catch (err) {
    console.error("POST /api/ai/recommend-price failed:", err);
    return errorResponse("Gagal membuat rekomendasi harga", 500);
  }
}
