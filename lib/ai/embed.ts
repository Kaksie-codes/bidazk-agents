import { GoogleGenAI } from "@google/genai";

// Gemini embeddings, cut to 768 numbers: small enough for a fast pgvector
// index, still accurate for short product descriptions.
export const EMBEDDING_MODEL = "gemini-embedding-001";
export const EMBEDDING_DIMENSIONS = 768;

// Gemini embeds documents (things being searched) and queries (the search)
// slightly differently, which improves matching.
type EmbedKind = "document" | "query";

const BATCH_SIZE = 100;

let client: GoogleGenAI | null = null;
function gemini(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

export async function embedTexts(texts: string[], kind: EmbedKind): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const res = await gemini().models.embedContent({
      model: EMBEDDING_MODEL,
      contents: batch,
      config: {
        outputDimensionality: EMBEDDING_DIMENSIONS,
        taskType: kind === "document" ? "RETRIEVAL_DOCUMENT" : "RETRIEVAL_QUERY",
      },
    });
    const vectors = res.embeddings?.map((e) => e.values ?? []) ?? [];
    if (vectors.length !== batch.length || vectors.some((v) => v.length !== EMBEDDING_DIMENSIONS)) {
      throw new Error(`Gemini returned ${vectors.length} embeddings for ${batch.length} texts`);
    }
    out.push(...vectors);
  }
  return out;
}

/** pgvector accepts vectors as text like "[0.1,0.2,...]". */
export function toPgVector(values: number[]): string {
  return `[${values.join(",")}]`;
}
