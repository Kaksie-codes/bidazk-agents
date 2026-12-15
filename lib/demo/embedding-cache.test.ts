import assert from "node:assert/strict";
import { test } from "node:test";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from "@/lib/ai/embed";
import { SEED_EMBEDDINGS, decodeVector, embeddingKey, encodeVector } from "./embedding-cache";
import { productEmbeddingText } from "./reset";
import { SEED_SHOPS } from "./seed-data";

test("a vector survives encode and decode (to float32 precision)", () => {
  const v = Array.from({ length: EMBEDDING_DIMENSIONS }, (_, i) => Math.sin(i) / 3);
  const back = decodeVector(encodeVector(v));
  assert.equal(back.length, v.length);
  back.forEach((x, i) => assert.ok(Math.abs(x - v[i]) < 1e-6));
});

test("the key changes when the text does", () => {
  assert.notEqual(embeddingKey("iPhone 12, 128GB"), embeddingKey("iPhone 12, 256GB"));
});

// If this fails you edited seed products: run `pnpm embeddings` and commit the file.
test("every seed product has a saved embedding", () => {
  assert.equal(SEED_EMBEDDINGS.model, EMBEDDING_MODEL);
  assert.equal(SEED_EMBEDDINGS.dimensions, EMBEDDING_DIMENSIONS);
  const missing = SEED_SHOPS.flatMap((s) =>
    s.products.filter((p) => !SEED_EMBEDDINGS.vectors[embeddingKey(productEmbeddingText(p))]).map((p) => `${s.slug}: ${p.name}`),
  );
  assert.deepEqual(missing, []);
  for (const b64 of Object.values(SEED_EMBEDDINGS.vectors)) assert.equal(decodeVector(b64).length, EMBEDDING_DIMENSIONS);
});
