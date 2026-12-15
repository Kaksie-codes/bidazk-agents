/* The whole platform in one moving strip. Chips are text, not links, so
   there is nothing to click by mistake. Pauses on hover; with reduced
   motion it becomes a still, wrapped row. */

import styles from "./feature-marquee.module.css";

type Tint = "green" | "amber" | "blue" | "violet" | "rose";

const FEATURES: { label: string; icon: string; tint: Tint }[] = [
  { label: "Escrow on online orders", tint: "green", icon: "M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1zm2 0h6V7a3 3 0 0 0-6 0v3z" },
  { label: "Wanted posts", tint: "blue", icon: "M10.5 3a7.5 7.5 0 0 1 6 12l4.3 4.3-1.4 1.4-4.3-4.3A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z" },
  { label: "Bids from nearby shops", tint: "amber", icon: "M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" },
  { label: "Delivery deadlines and auto-refunds", tint: "green", icon: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm1 3v5.2l3.6 2.1-1 1.7L11 13.4V7h2z" },
  { label: "Free store link", tint: "violet", icon: "M10.6 13.4a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.1 1.1 1.4 1.4 1.1-1.1a2 2 0 0 1 2.9 2.9l-3 3a2 2 0 0 1-2.9 0l-1.4 1.4zm2.8-2.8a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.1-1.1-1.4-1.4-1.1 1.1a2 2 0 0 1-2.9-2.9l3-3a2 2 0 0 1 2.9 0l1.4-1.4z" },
  { label: "Offline POS and receipts", tint: "blue", icon: "M4 3h16v18l-2.7-1.6L14.7 21 12 19.4 9.3 21l-2.6-1.6L4 21V3zm4 5v2h8V8H8zm0 4v2h5v-2H8z" },
  { label: "Disputes and referee split", tint: "green", icon: "M11 3h2v2.1l5.5 1.4-.5 1.9-.6-.1L20 14a4 4 0 0 1-7 0l2.4-5.4L13 8v11h4v2H7v-2h4V8l-2.4.6L11 14a4 4 0 0 1-7 0l2.6-5.8-.6.1-.5-1.9L11 5.1V3zM7.5 9.5 6 13h3L7.5 9.5zm9 0L15 13h3l-1.5-3.5z" },
  { label: "Stock that counts itself", tint: "amber", icon: "M12 2 3 6.5v11L12 22l9-4.5v-11L12 2zm0 2.2 6.4 3.2L12 10.6 5.6 7.4 12 4.2zM5 9l6 3v7.6l-6-3V9zm8 10.6V12l6-3v7.6l-6 3z" },
  { label: "Sales Agent auto-bidding", tint: "violet", icon: "M12 2a2 2 0 0 1 1 3.7V7h4a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3h4V5.7A2 2 0 0 1 12 2zM9 11.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" },
  { label: "Scan-to-Pay", tint: "rose", icon: "M3 3h7v7H3V3zm2 2v3h3V5H5zm9-2h7v7h-7V3zm2 2v3h3V5h-3zM3 14h7v7H3v-7zm2 2v3h3v-3H5zm9-2h2v2h-2v-2zm4 0h3v2h-3v-2zm-4 4h2v3h-2v-3zm4 0h3v3h-3v-3z" },
  { label: "Demand reports for brands", tint: "blue", icon: "M4 20V10h3.5v10H4zm6.25 0V4h3.5v16h-3.5zM16.5 20v-7H20v7h-3.5z" },
];

function Chip({ f }: { f: (typeof FEATURES)[number] }) {
  return (
    <span className={styles.chip}>
      <span className={`${styles.icon} ${styles[f.tint]}`} aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d={f.icon} fill="currentColor" fillRule="evenodd" />
        </svg>
      </span>
      {f.label}
    </span>
  );
}

export default function FeatureMarquee() {
  return (
    <section className={styles.wrap} aria-label="What Bidazk does">
      <ul className={styles.srList}>
        {FEATURES.map((f) => (
          <li key={f.label}>
            {f.label}
          </li>
        ))}
      </ul>
      <div className={styles.viewport} aria-hidden="true">
        <div className={styles.track}>
          {/* Two copies; the track moves exactly -50% so the loop is seamless. */}
          {[0, 1].map((copy) => (
            <div className={styles.set} key={copy}>
              {FEATURES.map((f) => (
                <Chip key={`${copy}-${f.label}`} f={f} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
