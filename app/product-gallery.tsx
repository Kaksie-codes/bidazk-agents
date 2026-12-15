"use client";

import { useState } from "react";
import styles from "./product-gallery.module.css";

/* A product's photos: the chosen one large, the rest as thumbnails to switch.
   Plain <img>: photos are pre-sized (seed webp, or shrunk on upload) and
   uploads come from Supabase's domain, so the image optimizer adds nothing. */
export function ProductGallery({ images, alt, size = "lg" }: { images: string[]; alt: string; size?: "lg" | "md" }) {
  const [current, setCurrent] = useState(0);
  const shown = images[Math.min(current, images.length - 1)];
  if (!shown) return <div className={`${styles.main} ${styles[size]} ${styles.empty}`}>No photo</div>;

  return (
    <div className={`${styles.gallery} ${styles[size]}`}>
      <div className={styles.main}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shown} alt={alt} />
        {images.length > 1 && (
          <span className={styles.count}>
            {current + 1} / {images.length}
          </span>
        )}
      </div>
      {images.length > 1 && (
        <div className={styles.thumbs}>
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              className={styles.thumb}
              aria-label={`Show photo ${i + 1} of ${images.length}`}
              aria-pressed={i === current}
              onClick={() => setCurrent(i)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
