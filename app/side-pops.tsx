/* Labelled chips that pop in from the sides of a product screen, one after
   another, hold, then slide back out and loop. They sit in the gutters left
   and right of the device so they never cover its screen. With reduced
   motion they just show. */

import styles from "./side-pops.module.css";

export type SidePop = { label: string; icon: string };

/* Alternate sides, stepping down the device. */
const SLOTS = [
  { side: "left", top: "18%" },
  { side: "right", top: "40%" },
  { side: "left", top: "62%" },
  { side: "right", top: "78%" },
] as const;

export default function SidePops({ items }: { items: SidePop[] }) {
  return (
    <div className={styles.pops} aria-hidden="true">
      {items.slice(0, SLOTS.length).map((it, i) => {
        const slot = SLOTS[i];
        return (
          <span
            key={it.label}
            className={`${styles.chip} ${slot.side === "left" ? styles.left : styles.right}`}
            style={{ top: slot.top, animationDelay: `${i * 0.6}s` }}
          >
            <span className={styles.icon}>
              <svg viewBox="0 0 24 24">
                <path d={it.icon} fill="currentColor" fillRule="evenodd" />
              </svg>
            </span>
            {it.label}
          </span>
        );
      })}
    </div>
  );
}
