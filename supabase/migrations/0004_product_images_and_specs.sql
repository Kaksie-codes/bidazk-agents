-- Every product shows a photo, and carries the details buyers ask about
-- (size, colour, storage, capacity...). Run `pnpm seed` right after this so
-- the demo rows get their photos and details.

-- Path under /public (seed photos) or a Supabase Storage URL (seller uploads).
alter table products add column image_url text;

-- Ordered label/value pairs, e.g. [{"label":"Sizes","value":"40, 41, 42"}].
-- A list rather than fixed columns: a phone, a freezer and a shirt have
-- different details, and buyers only ever read them, never filter by SQL.
alter table products add column specs jsonb not null default '[]'::jsonb
  check (jsonb_typeof(specs) = 'array');

-- Every product needs a photo. NOT VALID so this migration doesn't fail on the
-- rows that exist now; `pnpm seed` replaces them, and new or edited rows are
-- checked from here on.
alter table products add constraint products_image_required
  check (image_url is not null and image_url <> '') not valid;

-- Bucket for photos sellers upload with "Add an item". Public read so the
-- browser can show them; only the server (secret key) can upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
