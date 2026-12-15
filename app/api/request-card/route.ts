import { getOrCreateBuyer } from "@/lib/auth/guest";
import { buildRequestCard, type CardInput } from "@/lib/ai/request-card";

// AI calls (Gemini) can take 10-20 s when busy; allow up to 60 s on Vercel.
export const maxDuration = 60;


// POST multipart form with any mix of `text`, one `audio` voice note and up
// to MAX_PHOTOS `photos`. Returns the AI request card as JSON.
// A route handler (not a server action) because it takes file uploads.

const MAX_BYTES = 4 * 1024 * 1024; // all files together; stays under Vercel's 4.5 MB request limit
const MAX_TEXT = 1000;
const MAX_PHOTOS = 4;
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

  const text = String(form.get("text") ?? "").trim();
  if (text.length > MAX_TEXT) return fail(400, `Keep it under ${MAX_TEXT} characters.`);

  const audioFile = form.get("audio");
  const photoFiles = form.getAll("photos");
  if (audioFile !== null && !(audioFile instanceof File)) return fail(400, "Could not read the voice note.");
  if (photoFiles.some((f) => !(f instanceof File))) return fail(400, "Could not read the photos.");
  const audio = audioFile instanceof File && audioFile.size > 0 ? audioFile : null;
  const photos = (photoFiles as File[]).filter((f) => f.size > 0);

  if (!text && !audio && photos.length === 0) return fail(400, "Tell us what you want to buy.");
  if (photos.length > MAX_PHOTOS) return fail(400, `Send at most ${MAX_PHOTOS} photos.`);
  const total = (audio?.size ?? 0) + photos.reduce((sum, f) => sum + f.size, 0);
  if (total > MAX_BYTES) return fail(413, "That's too much to upload. Use fewer photos or a shorter voice note.");

  // "audio/webm;codecs=opus" -> "audio/webm"
  const typeOf = (f: File) => f.type.split(";")[0].trim().toLowerCase();
  if (audio && !AUDIO_TYPES.includes(typeOf(audio))) return fail(415, "That audio format isn't supported.");
  if (photos.some((f) => !IMAGE_TYPES.includes(typeOf(f)))) return fail(415, "That image format isn't supported.");

  const media = async (f: File) => ({ mimeType: typeOf(f), base64: Buffer.from(await f.arrayBuffer()).toString("base64") });
  const input: CardInput = {
    text: text || undefined,
    audio: audio ? await media(audio) : undefined,
    photos: await Promise.all(photos.map(media)),
  };

  try {
    const card = await buildRequestCard(input);
    return Response.json({ card });
  } catch (err) {
    console.error("request-card failed:", err);
    return fail(502, "The AI couldn't read that just now. Please try again.");
  }
}
