import type { Spec } from "@/lib/catalog";
import styles from "./product-photo.module.css";

/** The item's details as a compact label/value list. */
export function SpecList({ specs, limit }: { specs: Spec[]; limit?: number }) {
  const shown = limit ? specs.slice(0, limit) : specs;
  if (!shown.length) return null;
  return (
    <dl className={styles.specs}>
      {shown.map((s) => (
        <div key={s.label}>
          <dt>{s.label}</dt>
          <dd>{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
