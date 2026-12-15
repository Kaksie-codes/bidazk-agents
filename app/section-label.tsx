/* The site's one label style: an icon on a tinted tile, then the words in
   sentence case. No pill, no letter-spacing, no capitals. Used for section
   eyebrows and for status (live, designed, planned) on every page.

   The home page's audience labels (GroupLabel in page.tsx) follow the same
   look; this is the shared version for everything else. */

import type { ReactNode } from "react";
import styles from "./section-label.module.css";

const STALL =
  "M10 6H54Q58 6 58 10V20A6.5 6.5 0 0 1 45 20A6.5 6.5 0 0 1 32 20A6.5 6.5 0 0 1 19 20A6.5 6.5 0 0 1 6 20V10Q6 6 10 6ZM9 30H14V58H9ZM50 30H55V58H50ZM14 44H50V50H14Z";

/* 24x24 paths unless the entry says otherwise. */
const ICONS = {
  shops: { viewBox: "0 0 64 64", d: STALL },
  buyers: { d: "M7 8V7a5 5 0 0 1 10 0v1h2.2l-1 13H5.8l-1-13H7zm2 0h6V7a3 3 0 0 0-6 0v1z" },
  brands: { d: "M4 20V10h3.5v10H4zm6.25 0V4h3.5v16h-3.5zM16.5 20v-7H20v7h-3.5z" },
  live: { d: "M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10z" },
  designed: { d: "M15.2 3.8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L9.5 19.5 4 20l.5-5.5L15.2 3.8zM6.4 15.3l-.2 2.5 2.5-.2 8.6-8.6-2.3-2.3-8.6 8.6z" },
  planned: { d: "M5 3h2v1.2C8.6 3.4 10.4 3 12 3.6c2 .8 3.8 1.6 7 .4v9c-3.2 1.2-5 .4-7-.4-1.6-.6-3.4-.2-5 .6V21H5V3z" },
  question: { d: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 14a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm.1-10C9.8 6 8.2 7.4 8 9.4h2.1c.1-.9.8-1.5 1.9-1.5 1.1 0 1.8.6 1.8 1.5 0 .7-.3 1.1-1.3 1.7-1.2.7-1.7 1.5-1.6 2.9v.5h2.1v-.4c0-.9.3-1.3 1.3-1.9 1.1-.7 1.8-1.6 1.8-2.9C16.1 7.4 14.5 6 12.1 6z" },
  route: { d: "M6 3a3 3 0 0 1 1 5.8V11h7a4 4 0 0 1 4 4v.2a3 3 0 1 1-2 0V15a2 2 0 0 0-2-2H7v2.2a3 3 0 1 1-2 0V8.8A3 3 0 0 1 6 3z" },
  pitch: { d: "M3 4h18v2h-1v9a2 2 0 0 1-2 2h-5v1.6l3.3 2.5-1.2 1.6L12 20.3l-3.1 2.4-1.2-1.6L11 18.6V17H6a2 2 0 0 1-2-2V6H3V4zm3 2v9h12V6H6zm2 6 3-3 2 2 3-3 1.4 1.4L13 13.8l-2-2-1.6 1.6L8 12z" },
  alert: { d: "M12 2 1.6 20h20.8L12 2zm-1 7h2v6h-2V9zm1 7.5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z" },
  spark: { d: "M12 2l2.2 6.3L20.5 10.5l-6.3 2.2L12 19l-2.2-6.3L3.5 10.5l6.3-2.2L12 2zM19 15l1 2.6 2.6 1-2.6 1L19 22.2l-1-2.6-2.6-1 2.6-1L19 15z" },
  trend: { d: "M3 17.6 9 11.6l4 4 5.6-5.6H15V8h7v7h-2v-3.6l-7 7-4-4-4.6 4.6L3 17.6z" },
  chain: { d: "M10.6 13.4a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.1 1.1 1.4 1.4 1.1-1.1a2 2 0 0 1 2.9 2.9l-3 3a2 2 0 0 1-2.9 0l-1.4 1.4zm2.8-2.8a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.1-1.1-1.4-1.4-1.1 1.1a2 2 0 0 1-2.9-2.9l3-3a2 2 0 0 1 2.9 0l1.4-1.4z" },
  usd: { d: "M11 2h2v2.1c2.3.3 4 1.7 4.4 3.9h-2.3c-.3-1.1-1.4-1.9-3.1-1.9-1.9 0-3 .8-3 2 0 1.1.9 1.6 3.3 2.1 3 .6 5.2 1.5 5.2 4.2 0 2.2-1.8 3.7-4.5 4V20h-2v-1.6c-2.6-.3-4.4-1.8-4.7-4.2h2.3c.3 1.3 1.5 2.2 3.4 2.2 2 0 3.2-.8 3.2-2 0-1.2-1-1.7-3.5-2.2-2.8-.6-5-1.5-5-4 0-2.1 1.7-3.6 4.3-4V2z" },
  pin: { d: "M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" },
  list: { d: "M4 5h3v3H4V5zm5 .5h11v2H9v-2zM4 10.5h3v3H4v-3zm5 .5h11v2H9v-2zM4 16h3v3H4v-3zm5 .5h11v2H9v-2z" },
} as const;

export type LabelIcon = keyof typeof ICONS;
export type LabelTone = "green" | "sky" | "sand" | "blush";

export default function SectionLabel({
  icon,
  tone = "green",
  onDark = false,
  block = false,
  className,
  children,
}: {
  icon: LabelIcon;
  tone?: LabelTone;
  onDark?: boolean;
  /* Space below, for an eyebrow above a heading. */
  block?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ic = ICONS[icon];
  return (
    <span className={`${styles.label} ${onDark ? styles.onDark : ""} ${block ? styles.block : ""} ${className ?? ""}`}>
      <span className={`${styles.icon} ${styles[tone]} ${icon === "live" ? styles.live : ""}`} aria-hidden="true">
        <svg viewBox={"viewBox" in ic ? ic.viewBox : "0 0 24 24"}>
          <path d={ic.d} fill="currentColor" fillRule="evenodd" />
        </svg>
      </span>
      {children}
    </span>
  );
}
