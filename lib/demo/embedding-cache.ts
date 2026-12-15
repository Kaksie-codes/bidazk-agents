import { createHash } from "node:crypto";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL, embedTexts } from "@/lib/ai/embed";
import cache from "./seed-embeddings.json";

/**
 * Saved Gemini embeddings for the seed products, so "Reset demo" and
 * `pnpm seed` don't spend 62 embedding calls on text that never changes.
 *
 * Each entry is keyed by a hash of the model, size and the exact text that is
 * embedded. Edit a product's name, description or details and its key changes,
 * so it is simply a miss: that one product is embedded fresh. Rebuild the file
 * with `pnpm embeddings` (a test fails if it falls behind the seed data).
 *
 * Vectors are stored as float32 in base64: about 4 KB each instead of ~15 KB
 * as JSON numbers. The precision lost is far below what cosine similarity
 * can notice.
 */
export type EmbeddingCacheFile = { model: string; dimensions: number; vectors: Record<string, string> };

export const SEED_EMBEDDINGS = cache as EmbeddingCacheFile;

export function embeddingKey(text: string): string {
  return createHash("sha256").update(`${EMBEDDING_MODEL}|${EMBEDDING_DIMENSIONS}|document|${text}`).digest("hex").slice(0, 24);
}

export function encodeVector(values: number[]): string {
  return Buffer.from(new Float32Array(values).buffer).toString("base64");
}

export function decodeVector(b64: string): number[] {
  const buf = Buffer.from(b64, "base64");
  return Array.from(new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4));
}

/** Vectors for these document texts: from the file where possible, Gemini for the rest. */
export async function seedVectors(texts: string[]): Promise<{ vectors: number[][]; embedded: number }> {
  const vectors: (number[] | undefined)[] = texts.map((t) => {
    const hit = SEED_EMBEDDINGS.vectors[embeddingKey(t)];
    return hit ? decodeVector(hit) : undefined;
  });
  const missing = texts.flatMap((t, i) => (vectors[i] ? [] : [i]));
  if (missing.length) {
    const fresh = await embedTexts(missing.map((i) => texts[i]), "document");
    missing.forEach((i, j) => (vectors[i] = fresh[j]));
  }
  return { vectors: vectors as number[][], embedded: missing.length };
}
