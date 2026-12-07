import sharp from "sharp";
import { readFileSync, mkdirSync } from "fs";

mkdirSync("public/icons", { recursive: true });

const logo = readFileSync("public/logo.svg");

// Full-bleed maskable icon (tanpa sudut rounded, glyph di zona aman 80%)
const maskableSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect x="0" y="0" width="64" height="64" fill="#0e7a52"/>
  <g transform="translate(32 32) scale(0.72) translate(-32 -32)">
    <path d="M32 14c-1.2 0-2.4.4-3.4 1.2l-12.4 9.3c-1.4 1-2.2 2.7-2.2 4.4V44c0 3.3 2.7 6 6 6h24c3.3 0 6-2.7 6-6V28.9c0-1.7-.8-3.4-2.2-4.4l-12.4-9.3C34.4 14.4 33.2 14 32 14z" fill="#ffffff" fill-opacity="0.18"/>
    <path d="M20 40 L32 22 L44 40" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <line x1="32" y1="22" x2="32" y2="18" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M12 18 a4 4 0 0 1 8 0" stroke="#ffd865" stroke-width="3" stroke-linecap="round" fill="none"/>
    <line x1="16" y1="18" x2="16" y2="12" stroke="#ffd865" stroke-width="3" stroke-linecap="round"/>
    <circle cx="32" cy="34" r="3.5" fill="#ffd865"/>
    <rect x="26" y="42" width="12" height="8" rx="2" fill="#ffd865"/>
  </g>
</svg>`;

async function main() {
  // Ikon biasa (dari logo.svg, sudut rounded seperti di aplikasi)
  for (const size of [192, 512]) {
    await sharp(logo, { density: 72 * (size / 64) })
      .resize(size, size)
      .png()
      .toFile(`public/icons/icon-${size}.png`);
    console.log(`icon-${size}.png OK`);
  }

  // Ikon maskable + apple-touch-icon (full-bleed)
  for (const size of [192, 512]) {
    await sharp(Buffer.from(maskableSvg), { density: 72 * (size / 64) })
      .resize(size, size)
      .png()
      .toFile(`public/icons/icon-maskable-${size}.png`);
    console.log(`icon-maskable-${size}.png OK`);
  }

  await sharp(Buffer.from(maskableSvg), { density: 72 * (180 / 64) })
    .resize(180, 180)
    .png()
    .toFile("public/icons/apple-touch-icon.png");
  console.log("apple-touch-icon.png OK");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
