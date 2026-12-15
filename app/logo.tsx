/* The Bidazk logo: the Market Stall mark beside the outlined "Bidazk."
   wordmark, from the design system (docs/brand/design-system/01-logo.md).

   Proportions follow the system's horizontal lockup: the wordmark is about
   0.81 of the mark's height and the gap about a quarter of it. On dark
   grounds the green steps up to green-400 (#32B36E) and the letters go
   white, as in the system's "reversed on ink" files. */

/* eslint-disable @next/next/no-img-element -- static SVG files from
   /public: next/image adds nothing for vector logos. */

const WORDMARK_RATIO = 358.6 / 77.9;

export default function Logo({ onDark = false, size = 30 }: { onDark?: boolean; size?: number }) {
  const wordmarkHeight = Math.round(size * 0.81);
  return (
    <span
      style={{ display: "inline-flex", alignItems: "center", gap: Math.round(size * 0.27), flex: "none" }}
    >
      <img
        src={onDark ? "/brand/mark-on-ink.svg" : "/brand/mark.svg"}
        alt=""
        width={size}
        height={size}
        style={{ display: "block" }}
      />
      <img
        src={onDark ? "/brand/wordmark-on-ink.svg" : "/brand/wordmark.svg"}
        alt="Bidazk"
        width={Math.round(wordmarkHeight * WORDMARK_RATIO)}
        height={wordmarkHeight}
        style={{ display: "block" }}
      />
    </span>
  );
}
