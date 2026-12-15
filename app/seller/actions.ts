"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSeller } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { embedTexts, toPgVector } from "@/lib/ai/embed";
import { PRODUCT_IMAGE_BUCKET, productEmbeddingText } from "@/lib/demo/reset";
import { CATEGORIES, SPEC_FIELDS, type Spec } from "@/lib/catalog";

export type FormState = { ok: boolean; message: string } | null;

const naira = z.coerce.number().int("Use whole naira.").positive("Must be more than 0.").max(100_000_000);
const toKobo = (n: number) => n * 100;

// ---------------------------------------------------------------- agent settings

const SettingsSchema = z.object({
  agentEnabled: z.boolean(),
  maxDiscountPct: z.coerce.number().min(0, "0 to 50%.").max(50, "0 to 50%."),
});

export async function saveAgentSettings(_prev: FormState, form: FormData): Promise<FormState> {
  const seller = await requireSeller();
  const parsed = SettingsSchema.safeParse({
    agentEnabled: form.get("agentEnabled") === "on",
    maxDiscountPct: form.get("maxDiscountPct"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { error } = await createAdminClient()
    .from("shops")
    .update({ agent_enabled: parsed.data.agentEnabled, max_discount_pct: parsed.data.maxDiscountPct })
    .eq("id", seller.shop.id); // only your own shop
  if (error) return { ok: false, message: "Couldn't save. Try again." };

  revalidatePath("/seller", "layout");
  return { ok: true, message: parsed.data.agentEnabled ? "Saved. Your agent is answering buyers." : "Saved. Your agent is paused." };
}

// ---------------------------------------------------------------- edit a product

const UpdateSchema = z
  .object({
    productId: z.uuid(),
    price: naira,
    floor: naira,
    stock: z.coerce.number().int().min(0, "Stock can't be negative.").max(100_000),
  })
  .refine((v) => v.floor <= v.price, { message: "The floor can't be higher than the price." });

export async function updateProduct(_prev: FormState, form: FormData): Promise<FormState> {
  const seller = await requireSeller();
  const parsed = UpdateSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const v = parsed.data;

  const { data, error } = await createAdminClient()
    .from("products")
    .update({ price_kobo: toKobo(v.price), floor_price_kobo: toKobo(v.floor), stock_qty: v.stock, updated_at: new Date().toISOString() })
    .eq("id", v.productId)
    .eq("shop_id", seller.shop.id) // a seller can only edit their own stock
    .select("id");
  if (error) return { ok: false, message: "Couldn't save. Try again." };
  if (!data?.length) return { ok: false, message: "Product not found." };

  revalidatePath("/seller", "layout");
  return { ok: true, message: "Saved." };
}

// ---------------------------------------------------------------- add a product

const AddSchema = z
  .object({
    name: z.string().trim().min(3, "Give the item a name.").max(150),
    description: z.string().trim().min(5, "Add a short description.").max(500),
    category: z.enum(CATEGORIES),
    condition: z.enum(["new", "fairly_used"]),
    price: naira,
    floor: naira,
    stock: z.coerce.number().int().min(0).max(100_000),
  })
  .refine((v) => v.floor <= v.price, { message: "The floor can't be higher than the price." });

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 6;

/** Trust the file's first bytes, not the type the browser claims. */
function photoType(bytes: Uint8Array): { mime: string; ext: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { mime: "image/png", ext: "png" };
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

type CheckedPhoto = { bytes: Uint8Array; mime: string; ext: string };

/** Every file in the form's `photos` field, checked. Nothing is stored yet. */
async function readPhotos(form: FormData): Promise<CheckedPhoto[] | string> {
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return "Add at least one photo.";
  const photos: CheckedPhoto[] = [];
  for (const file of files) {
    if (file.size > MAX_PHOTO_BYTES) return "A photo is too big (max 5 MB each).";
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = photoType(bytes);
    if (!type) return "Use JPG, PNG or WebP photos.";
    photos.push({ bytes, ...type });
  }
  return photos;
}

/** Upload checked photos under the shop's folder. All or nothing. */
async function uploadPhotos(shopId: string, photos: CheckedPhoto[]): Promise<{ urls: string[]; paths: string[] } | null> {
  const bucket = createAdminClient().storage.from(PRODUCT_IMAGE_BUCKET);
  const paths: string[] = [];
  for (const p of photos) {
    // Random name under the shop's folder: nobody can guess or overwrite another shop's photo.
    const path = `${shopId}/${crypto.randomUUID()}.${p.ext}`;
    const { error } = await bucket.upload(path, p.bytes, { contentType: p.mime, upsert: false });
    if (error) {
      console.error("photo upload failed:", error.message);
      if (paths.length) await bucket.remove(paths);
      return null;
    }
    paths.push(path);
  }
  return { paths, urls: paths.map((path) => bucket.getPublicUrl(path).data.publicUrl) };
}

/** Storage path of a photo we uploaded; null for seed photos under /demo. */
function storagePath(url: string): string | null {
  const marker = `/object/public/${PRODUCT_IMAGE_BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : url.slice(i + marker.length);
}

/** The detail fields for the chosen category, e.g. spec:Sizes = "40, 41, 42". */
function readSpecs(form: FormData, category: (typeof CATEGORIES)[number]): Spec[] {
  return SPEC_FIELDS[category]
    .map((f) => ({ label: f.label, value: String(form.get(`spec:${f.label}`) ?? "").trim().slice(0, 120) }))
    .filter((s) => s.value);
}

export async function addProduct(_prev: FormState, form: FormData): Promise<FormState> {
  const seller = await requireSeller();
  const parsed = AddSchema.safeParse(Object.fromEntries([...form].filter(([k]) => !k.startsWith("spec:") && k !== "photos")));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const v = parsed.data;
  const specs = readSpecs(form, v.category);

  const photos = await readPhotos(form);
  if (typeof photos === "string") return { ok: false, message: photos };
  if (photos.length > MAX_PHOTOS) return { ok: false, message: `Up to ${MAX_PHOTOS} photos.` };

  // Embed now, so buyers' requests can find the item straight away.
  let embedding: number[];
  try {
    [embedding] = await embedTexts([productEmbeddingText({ ...v, specs })], "document");
  } catch (err) {
    console.error("embedding failed:", err);
    return { ok: false, message: "Couldn't add it just now. Try again." };
  }

  const uploaded = await uploadPhotos(seller.shop.id, photos);
  if (!uploaded) return { ok: false, message: "Couldn't upload the photos. Try again." };

  const db = createAdminClient();
  const { error } = await db.from("products").insert({
    shop_id: seller.shop.id,
    name: v.name,
    description: v.description,
    category: v.category,
    condition: v.condition,
    price_kobo: toKobo(v.price),
    floor_price_kobo: toKobo(v.floor),
    stock_qty: v.stock,
    images: uploaded.urls,
    specs,
    embedding: toPgVector(embedding),
  });
  if (error) {
    await db.storage.from(PRODUCT_IMAGE_BUCKET).remove(uploaded.paths); // no orphan photos
    return { ok: false, message: "Couldn't add it. Try again." };
  }

  revalidatePath("/seller", "layout");
  return { ok: true, message: `Added “${v.name}”. Your agent can now offer it.` };
}

// ---------------------------------------------------------------- manage photos
//
// Each change reads the gallery, edits it, and writes it back only if it is
// still what was read (`.eq("images", before)`): a compare-and-swap, so two
// tabs editing at once can't silently drop each other's photos. The database
// check (1 to 6 photos) is the last line if anything slips through.

async function loadGallery(productId: string, shopId: string) {
  const { data } = await createAdminClient()
    .from("products")
    .select("images")
    .eq("id", productId)
    .eq("shop_id", shopId) // only your own stock
    .maybeSingle<{ images: string[] }>();
  return data?.images ?? null;
}

async function swapGallery(productId: string, shopId: string, before: string[], after: string[]) {
  const { data, error } = await createAdminClient()
    .from("products")
    .update({ images: after, updated_at: new Date().toISOString() })
    .eq("id", productId)
    .eq("shop_id", shopId)
    .eq("images", `{${before.map((u) => `"${u}"`).join(",")}}`)
    .select("id");
  return !error && !!data?.length;
}

const PhotoTarget = z.object({ productId: z.uuid(), url: z.string().min(1).max(1000) });

export async function addPhotos(_prev: FormState, form: FormData): Promise<FormState> {
  const seller = await requireSeller();
  const productId = z.uuid().safeParse(form.get("productId"));
  if (!productId.success) return { ok: false, message: "Product not found." };

  const before = await loadGallery(productId.data, seller.shop.id);
  if (!before) return { ok: false, message: "Product not found." };
  const photos = await readPhotos(form);
  if (typeof photos === "string") return { ok: false, message: photos };
  if (before.length + photos.length > MAX_PHOTOS) {
    return { ok: false, message: `Up to ${MAX_PHOTOS} photos per item; there's room for ${MAX_PHOTOS - before.length} more.` };
  }

  const uploaded = await uploadPhotos(seller.shop.id, photos);
  if (!uploaded) return { ok: false, message: "Couldn't upload the photos. Try again." };
  if (!(await swapGallery(productId.data, seller.shop.id, before, [...before, ...uploaded.urls]))) {
    await createAdminClient().storage.from(PRODUCT_IMAGE_BUCKET).remove(uploaded.paths);
    return { ok: false, message: "The photos changed while you were uploading. Try again." };
  }
  revalidatePath("/seller", "layout");
  return { ok: true, message: photos.length === 1 ? "Photo added." : `${photos.length} photos added.` };
}

export async function removePhoto(form: FormData): Promise<FormState> {
  const seller = await requireSeller();
  const t = PhotoTarget.safeParse(Object.fromEntries(form));
  if (!t.success) return { ok: false, message: "Photo not found." };

  const before = await loadGallery(t.data.productId, seller.shop.id);
  if (!before?.includes(t.data.url)) return { ok: false, message: "Photo not found." };
  if (before.length === 1) return { ok: false, message: "An item needs at least one photo." };

  const after = before.filter((u) => u !== t.data.url);
  if (!(await swapGallery(t.data.productId, seller.shop.id, before, after))) {
    return { ok: false, message: "The photos changed. Refresh and try again." };
  }
  const path = storagePath(t.data.url);
  if (path) await createAdminClient().storage.from(PRODUCT_IMAGE_BUCKET).remove([path]);
  revalidatePath("/seller", "layout");
  return { ok: true, message: "Photo removed." };
}

export async function makeCover(form: FormData): Promise<FormState> {
  const seller = await requireSeller();
  const t = PhotoTarget.safeParse(Object.fromEntries(form));
  if (!t.success) return { ok: false, message: "Photo not found." };

  const before = await loadGallery(t.data.productId, seller.shop.id);
  if (!before?.includes(t.data.url)) return { ok: false, message: "Photo not found." };
  const after = [t.data.url, ...before.filter((u) => u !== t.data.url)];
  if (!(await swapGallery(t.data.productId, seller.shop.id, before, after))) {
    return { ok: false, message: "The photos changed. Refresh and try again." };
  }
  revalidatePath("/seller", "layout");
  return { ok: true, message: "Cover photo set." };
}
