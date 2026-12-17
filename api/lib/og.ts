import fs from "node:fs";
import path from "node:path";
import type { Context } from "hono";
import { readCollection } from "./store";

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

let cachedIndex: string | null = null;

function loadIndexHtml(): string | null {
  if (cachedIndex) return cachedIndex;
  const candidates = [
    // Bundled local production server (dist/boot.js -> dist/../dist/public)
    path.resolve(import.meta.dirname, "../dist/public/index.html"),
    // Netlify function bundle with included_files preserving repo layout
    path.resolve(process.cwd(), "dist/public/index.html"),
    // Source-tree fallbacks
    path.resolve(import.meta.dirname, "../../dist/public/index.html"),
  ];
  for (const candidate of candidates) {
    try {
      cachedIndex = fs.readFileSync(candidate, "utf-8");
      return cachedIndex;
    } catch {
      /* try next candidate */
    }
  }
  return null;
}

export async function productOg(c: Context, lang: "ar" | "he") {
  const index = loadIndexHtml();
  if (!index) return c.text("Not Found", 404);

  const id = c.req.param("id");
  const rows = await readCollection("products");
  const row = rows.find((item) => item.id === id && item.active);
  if (!row) return c.html(index);

  const origin = new URL(c.req.url).origin;
  const name = lang === "he" ? row.nameHe || row.nameAr : row.nameAr;
  const description = (
    (lang === "he" ? row.descriptionHe || row.descriptionAr : row.descriptionAr) ||
    ""
  ).slice(0, 160);
  let image = row.image.startsWith("http")
    ? row.image
    : row.image.startsWith("/")
      ? `${origin}${row.image}`
      : `${origin}/images/farsha-logo.png`;
  // WhatsApp's crawler does not render WebP previews. Cloudinary-hosted
  // images convert by file extension; anything else (site-local files) goes
  // through Cloudinary's fetch proxy as JPEG.
  if (image.includes("res.cloudinary.com")) {
    if (image.endsWith(".webp")) image = `${image.slice(0, -5)}.jpg`;
  } else {
    image = `https://res.cloudinary.com/wu0ehwae/image/fetch/f_jpg/${encodeURIComponent(image)}`;
  }
  const canonical = `${origin}${lang === "he" ? "/he" : ""}/product/${row.id}`;

  const tags = [
    `<meta property="og:type" content="product" />`,
    `<meta property="og:site_name" content="Farsha | فرشة" />`,
    `<meta property="og:title" content="${escapeHtml(name)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(name)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
  ].join("\n    ");

  return c.html(index.replace("</head>", `    ${tags}\n  </head>`));
}
