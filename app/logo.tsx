/* The Bidazk logo, with every option still on the table.

   green  the original Market Stall in green (archived)
   amber  the same stall: amber awning on an ink frame (the logo)
   tag    D: a tilted price tag, amber hole
   canopy E: a solid amber canopy over an ink counter
   pin    F: a map pin holding a small canopy ("shops near you")

   Every option pairs the symbol with the same "Bidazk." wordmark.

   In development every option is rendered and CSS shows the one picked in
   the Brand lab (html[data-logo]). In production only DEFAULT_LOGO is
   rendered. When one is chosen, delete the others and their files.

   Wordmark proportions follow the horizontal lockup: about 0.81 of the
   mark's height, with a gap of about a quarter of it. */

/* eslint-disable @next/next/no-img-element -- static SVG files from
   /public: next/image adds nothing for vector logos. */

import type { CSSProperties } from "react";

export const LOGO_VARIANTS = ["green", "amber", "tag", "canopy", "pin"] as const;
export type LogoVariant = (typeof LOGO_VARIANTS)[number];
export const DEFAULT_LOGO: LogoVariant = "amber";

const WORDMARK_RATIO = 358.6 / 77.9;
const INK = "#202021";

type Props = { onDark?: boolean; size?: number; variant?: LogoVariant };

export default function Logo({ onDark = false, size = 30, variant }: Props) {
  // A forced variant (the brand-lab page) renders alone.
  if (variant) return <Lockup variant={variant} onDark={onDark} size={size} />;
  if (process.env.NODE_ENV === "production") return <Lockup variant={DEFAULT_LOGO} onDark={onDark} size={size} />;
  return (
    <>
      {LOGO_VARIANTS.map((v) => (
        <span key={v} data-logo-variant={v} style={{ alignItems: "center" }}>
          <Lockup variant={v} onDark={onDark} size={size} />
        </span>
      ))}
    </>
  );
}

function Lockup({ variant, onDark, size }: { variant: LogoVariant; onDark: boolean; size: number }) {
  const wordmarkHeight = Math.round(size * 0.81);
  const wordmark =
    variant === "green"
      ? onDark ? "/brand/wordmark-green-on-ink.svg" : "/brand/wordmark-green.svg"
      : onDark ? "/brand/wordmark-on-ink.svg" : "/brand/wordmark.svg";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: Math.round(size * 0.27), flex: "none" }}>
      <Mark variant={variant} onDark={onDark} size={size} />
      <img
        src={wordmark}
        alt="Bidazk"
        width={Math.round(wordmarkHeight * WORDMARK_RATIO)}
        height={wordmarkHeight}
        style={{ display: "block" }}
      />
    </span>
  );
}

/** The symbol on its own, for app icons and tight spaces. */
export function Mark({ variant, onDark = false, size }: { variant: LogoVariant; onDark?: boolean; size: number }) {
  const box: CSSProperties = { display: "block", flex: "none" };
  if (variant === "green" || variant === "amber") {
    const file = variant === "green" ? "mark-green" : "mark";
    return <img src={`/brand/${file}${onDark ? "-on-ink" : ""}.svg`} alt="" width={size} height={size} style={box} />;
  }
  if (variant === "tag") return <TagMark onDark={onDark} size={size} style={box} />;
  if (variant === "canopy") return <CanopyMark onDark={onDark} size={size} style={box} />;
  return <PinMark onDark={onDark} size={size} style={box} />;
}

/* D: a price tag, tilted like one hanging off a stall. Bids are about
   price; a tag reads as "shopping" at any size. Amber hole, ink tag. */
function TagMark({ onDark, size, style }: { onDark: boolean; size: number; style: CSSProperties }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={style} aria-hidden="true">
      <g transform="rotate(-45 32 32)">
        <path
          fill={onDark ? "#ffffff" : INK}
          d="M23 13H53Q59 13 59 19V45Q59 51 53 51H23Q20.5 51 18.7 49.2L6.6 36.2Q3 32 6.6 27.8L18.7 14.8Q20.5 13 23 13Z"
        />
        <circle cx="22" cy="32" r="6" fill="var(--signature)" />
      </g>
    </svg>
  );
}

/* E: the stall in two bold shapes: a solid canopy with a scalloped edge and
   the counter under it. */
function CanopyMark({ onDark, size, style }: { onDark: boolean; size: number; style: CSSProperties }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={style} aria-hidden="true">
      <path
        fill="var(--signature)"
        d="M5 15Q5 9 11 9H53Q59 9 59 15V30A6.75 6.75 0 0 1 45.5 30A6.75 6.75 0 0 1 32 30A6.75 6.75 0 0 1 18.5 30A6.75 6.75 0 0 1 5 30Z"
      />
      <rect x="9" y="46" width="46" height="9" rx="4.5" fill={onDark ? "#ffffff" : INK} />
    </svg>
  );
}

/* F: a map pin holding a small canopy: shops near you. */
function PinMark({ onDark, size, style }: { onDark: boolean; size: number; style: CSSProperties }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={style} aria-hidden="true">
      <path
        fill={onDark ? "#ffffff" : INK}
        d="M32 3C18.7 3 9 12.9 9 25.6C9 41.8 32 61 32 61S55 41.8 55 25.6C55 12.9 45.3 3 32 3Z"
      />
      <path
        fill="var(--signature)"
        d="M19 27Q19 15 32 15Q45 15 45 27V28A4.33 4.33 0 0 1 36.33 28A4.33 4.33 0 0 1 27.67 28A4.33 4.33 0 0 1 19 28Z"
      />
    </svg>
  );
}
