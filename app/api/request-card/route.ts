import { getOrCreateBuyer } from "@/lib/auth/guest";
import { buildRequestCard, type CardInput } from "@/lib/ai/request-card";

// AI calls (Gemini) can take 10-20 s when busy; allow up to 60 s on Vercel.
export const maxDuration = 60;


// POST multipart form: kind = text | voice | photo, plus `text` or `file`
// (and an optional `caption` for photos). Returns the AI request card as JSON.
// A route handler (not a server action) because it takes file uploads.

const MAX_BYTES = 4 * 1024 * 1024; // stays under Vercel's 4.5 MB request limit
const MAX_TEXT = 1000;
const AUDIO_TYPES = ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/aac"];
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Light per-account limit so a public demo can't burn the Gemini quota.
// In memory, so it's per server instance: fine for a demo, not for production.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const recent = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const hits = (recent.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(key, hits);
  return hits.length > MAX_PER_WINDOW;
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Visitors become guest buyers on their first request; shops are refused.
  const who = await getOrCreateBuyer();
  if (!who.ok) return fail(403, who.error);
  const account = who.buyer;
  if (rateLimited(account.username)) return fail(429, "Too many requests. Wait a minute and try again.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "Could not read the upload.");
  }

  const kind = form.get("kind");
  let input: CardInput;

  if (kind === "text") {
    const text = String(form.get("text") ?? "").trim();
    if (!text) return fail(400, "Type what you want to buy.");
    if (text.length > MAX_TEXT) return fail(400, `Keep it under ${MAX_TEXT} characters.`);
    input = { kind: "text", text };
  } else if (kind === "voice" || kind === "photo") {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return fail(400, "No file received.");
    if (file.size > MAX_BYTES) return fail(413, "That file is too big. Keep voice notes under a minute.");

    // "audio/webm;codecs=opus" -> "audio/webm"
    const mimeType = file.type.split(";")[0].trim().toLowerCase();
    const allowed = kind === "voice" ? AUDIO_TYPES : IMAGE_TYPES;
    if (!allowed.includes(mimeType)) return fail(415, `That ${kind === "voice" ? "audio" : "image"} format isn't supported.`);

    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const caption = String(form.get("caption") ?? "").trim().slice(0, MAX_TEXT) || undefined;
    input = kind === "voice" ? { kind, mimeType, base64 } : { kind, mimeType, base64, caption };
  } else {
    return fail(400, "Unknown request type.");
  }

  try {
    const card = await buildRequestCard(input);
    return Response.json({ card });
  } catch (err) {
    console.error("request-card failed:", err);
    return fail(502, "The AI couldn't read that just now. Please try again.");
  }
}
