// Rebuilds lib/demo/seed-embeddings.json: pnpm embeddings
//
// Keeps every saved vector whose seed text is unchanged, embeds the rest with
// Gemini, and drops entries no seed product uses any more.
//
//   --from-db   take missing vectors from the products already in Supabase
//               instead of Gemini (matched by shop and product name). Only
//               correct if the database was last seeded from the current text.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL, embedTexts } from "@/lib/ai/embed";
import { SEED_EMBEDDINGS, embeddingKey, encodeVector, type EmbeddingCacheFile } from "@/lib/demo/embedding-cache";
import { productEmbeddingText } from "@/lib/demo/reset";
import { SEED_SHOPS } from "@/lib/demo/seed-data";
import { createAdminClient } from "@/lib/supabase/admin";

const FILE = join(process.cwd(), "lib/demo/seed-embeddings.json");

async function fromDatabase(): Promise<Map<string, number[]>> {
  const { data, error } = await createAdminClient().from("products").select("name, embedding, shops(slug)");
  if (error) throw new Error(`read products: ${error.message}`);
  const out = new Map<string, number[]>();
  for (const row of data as unknown as { name: string; embedding: string | null; shops: { slug: string } | null }[]) {
    if (row.embedding && row.shops) out.set(`${row.shops.slug}/${row.name}`, JSON.parse(row.embedding));
  }
  return out;
}

async function main() {
  const fromDb = process.argv.includes("--from-db");
  const sameModel = SEED_EMBEDDINGS.model === EMBEDDING_MODEL && SEED_EMBEDDINGS.dimensions === EMBEDDING_DIMENSIONS;
  const old = sameModel ? SEED_EMBEDDINGS.vectors : {};

  const items = SEED_SHOPS.flatMap((s) =>
    s.products.map((p) => {
      const text = productEmbeddingText(p);
      return { id: `${s.slug}/${p.name}`, text, key: embeddingKey(text) };
    }),
  );

  const vectors: Record<string, string> = {};
  const missing = items.filter((it) => {
    if (old[it.key]) vectors[it.key] = old[it.key];
    return !old[it.key];
  });

  if (missing.length) {
    let fresh: number[][];
    if (fromDb) {
      const db = await fromDatabase();
      fresh = missing.map((it) => {
        const v = db.get(it.id);
        if (!v || v.length !== EMBEDDING_DIMENSIONS) throw new Error(`no ${EMBEDDING_DIMENSIONS}-number embedding in the database for ${it.id}`);
        return v;
      });
    } else {
      fresh = await embedTexts(missing.map((it) => it.text), "document");
    }
    missing.forEach((it, i) => (vectors[it.key] = encodeVector(fresh[i])));
  }

  const sorted = Object.fromEntries(Object.entries(vectors).sort(([a], [b]) => a.localeCompare(b)));
  const file: EmbeddingCacheFile = { model: EMBEDDING_MODEL, dimensions: EMBEDDING_DIMENSIONS, vectors: sorted };
  writeFileSync(FILE, JSON.stringify(file, null, 2) + "\n");

  const dropped = Object.keys(old).filter((k) => !vectors[k]).length;
  console.log(
    `${items.length} seed products: ${items.length - missing.length} kept, ${missing.length} added` +
      `${missing.length ? (fromDb ? " from the database" : " from Gemini") : ""}, ${dropped} dropped.`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
