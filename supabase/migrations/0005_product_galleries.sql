-- Products get a gallery instead of one photo. The first photo is the cover.
--
-- An array on the product rather than a product_images table: a photo here is
-- only an ordered URL that always belongs to one product, so keeping them in
-- the row means one read and one atomic update. A separate table would earn
-- its place once photos need their own fields (alt text, uploader, moderation).

alter table products add column images text[] not null default '{}';

-- Carry every existing cover photo over.
update products set images = array[image_url] where image_url is not null and image_url <> '';

alter table products drop constraint products_image_required;
alter table products drop column image_url;

-- 1 to 6 photos, none empty.
alter table products add constraint products_images_count
  check (cardinality(images) between 1 and 6 and array_position(images, '') is null);
