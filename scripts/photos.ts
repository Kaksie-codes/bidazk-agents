/**
 * Turns photos dropped in photos-inbox/<key>/ into the demo gallery:
 * public/demo/items/<key>/1.webp, 2.webp… (900 px square), and rewrites
 * lib/demo/photos.json, the list the seed reads.
 *
 *   pnpm photos          process the inbox
 *   pnpm photos --keys   list the item keys
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { SEED_SHOPS } from "../lib/demo/seed-data";

const INBOX = "photos-inbox";
const OUT = "public/demo/items";
const MANIFEST = "lib/demo/photos.json";
const CREDITS = path.join(OUT, "CREDITS.md");
const SIZE = 900;
const MAX = 6;
const IMAGE = /\.(jpe?g|png|webp|avif)$/i;

const keys = [...new Set(SEED_SHOPS.flatMap((s) => s.products.map((p) => p.image)))].sort();

if (process.argv.includes("--keys")) {
  for (const k of keys) {
    const names = SEED_SHOPS.flatMap((s) => s.products.filter((p) => p.image === k).map((p) => p.name));
    console.log(`${k.padEnd(24)} ${names.join(" / ")}`);
  }
  process.exit(0);
}

async function main() {
  const done: string[] = [];
  for (const key of fs.existsSync(INBOX) ? fs.readdirSync(INBOX) : []) {
    const dir = path.join(INBOX, key);
    if (!fs.statSync(dir).isDirectory()) continue;
    if (!keys.includes(key)) {
      console.warn(`skip ${key}: no item uses that key (pnpm photos --keys)`);
      continue;
    }
    const files = fs.readdirSync(dir).filter((f) => IMAGE.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (!files.length) continue;
    if (files.length > MAX) console.warn(`${key}: using the first ${MAX} of ${files.length} photos`);

    const outDir = path.join(OUT, key);
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(outDir, { recursive: true });
    for (const [i, file] of files.slice(0, MAX).entries()) {
      const img = sharp(path.join(dir, file)).rotate(); // respect phone EXIF rotation
      const { width = 1, height = 1 } = await img.metadata();
      const ratio = width / height;
      // Near-square photos are cropped around the product; tall or wide ones are
      // padded onto white so nothing important is cut off.
      const sized =
        ratio > 0.8 && ratio < 1.25
          ? img.resize(SIZE, SIZE, { fit: "cover", position: sharp.strategy.attention })
          : img.resize(SIZE, SIZE, { fit: "contain", background: "#ffffff" });
      await sized.webp({ quality: 82 }).toFile(path.join(outDir, `${i + 1}.webp`));
    }

    const sourceFile = path.join(dir, "source.txt");
    const source = fs.existsSync(sourceFile) ? fs.readFileSync(sourceFile, "utf8").trim().replace(/\s+/g, " ") : "Supplied for the demo";
    updateCredits(key, Math.min(files.length, MAX), source);
    done.push(`${key} (${Math.min(files.length, MAX)})`);
  }

  writeManifest();
  console.log(done.length ? `Processed: ${done.join(", ")}` : "Inbox empty; manifest refreshed.");
  console.log("Next: pnpm seed");
}

/** Every item's photos, in order, from what is on disk. */
function writeManifest() {
  const manifest: Record<string, string[]> = {};
  for (const key of keys) {
    const dir = path.join(OUT, key);
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".webp")).sort((a, b) => parseInt(a) - parseInt(b)) : [];
    if (!files.length) throw new Error(`No photos for "${key}" in ${dir}`);
    manifest[key] = files.map((f) => `/demo/items/${key}/${f}`);
  }
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
}

/** Replace the item's credit rows with one row for the new photos. */
function updateCredits(key: string, count: number, source: string) {
  const lines = fs.readFileSync(CREDITS, "utf8").split("\n").filter((l) => !l.startsWith(`| ${key}/`));
  lines.splice(lines.length - 1, 0, `| ${key}/1-${count}.webp | ${source.replace(/\|/g, "/")} | | |`);
  fs.writeFileSync(CREDITS, lines.join("\n"));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
