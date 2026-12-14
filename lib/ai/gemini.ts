import "server-only";
import { GoogleGenAI } from "@google/genai";

// Shared Gemini client and model fallback for the text tasks (request cards,
// match checks). Fast "lite" models with minimal thinking: measured ~1-2 s per
// call, against 30-90 s for the full models with thinking on. If the first
// model is overloaded (503/429) or times out, the next one is tried.
export const FAST_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"] as const;
export const CALL_TIMEOUT_MS = 20_000;

let client: GoogleGenAI | null = null;
export function gemini(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

/** Errors worth trying the next model for: overload, rate limit, timeout. */
function isRetryable(err: unknown): boolean {
  const msg = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return /\b(429|500|503|504)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|Abort|Timeout/i.test(msg);
}

export async function withFallback<T>(call: (model: string) => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (const model of FAST_MODELS) {
    try {
      return await call(model);
    } catch (err) {
      lastError = err;
      if (!isRetryable(err)) throw err;
    }
  }
  throw lastError;
}
