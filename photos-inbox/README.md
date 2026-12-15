# Product photo inbox

Drop photos here to give demo items a better gallery, then run `pnpm photos`.

1. Make a folder named after the item's photo key, e.g. `photos-inbox/iphone-12/`.
   The keys are the `image:` values in `lib/demo/seed-data.ts`
   (run `pnpm photos --keys` to list them).
2. Put 1 to 6 photos in it (jpg, png, webp or avif). They are used in file-name
   order, and the first one is the cover, so name them `1.jpg`, `2.jpg`…
3. Optional: add `source.txt` saying where they came from (e.g. "Unsplash,
   photographer name, link"). It goes into the credits.
4. Run `pnpm photos`, then `pnpm seed`.

The photos replace that item's current ones. Raw files here are not committed
(the repo is public); only the resized copies in `public/demo/items` are.
Prefer Unsplash or Pexels photos: shop and brand photos are usually copyrighted.
