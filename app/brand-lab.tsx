"use client";

/* Brand lab: a development-only panel for trying palettes and logos on the
   real pages. The choice is kept in localStorage and applied to <html> as
   data-palette / data-logo (see palettes.css and the logo CSS in
   globals.css). BRAND_LAB_BOOT runs before first paint so there is no flash.
   Never rendered in production. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { LOGO_VARIANTS, type LogoVariant } from "./logo";
import s from "./brand-lab.module.css";

const KEY = "bidazk-brand-lab";

const PALETTES = [
  { id: "solo", label: "Amber only", note: "current" },
  { id: "amber", label: "Amber + green", note: "v5, archived" },
  { id: "green", label: "Green", note: "v4, archived" },
  { id: "marigold", label: "Marigold", note: "yellow + black" },
] as const;
type Palette = (typeof PALETTES)[number]["id"];

const LOGO_LABELS: Record<LogoVariant, string> = {
  green: "Green stall",
  amber: "Amber stall (logo)",
  tag: "D · Price tag",
  canopy: "E · Canopy",
  pin: "F · Pin",
};

type Choice = { palette: Palette; logo: LogoVariant };
const DEFAULTS: Choice = { palette: "solo", logo: "amber" };

/** Inline script for <head>: applies the saved choice before first paint. */
export const BRAND_LAB_BOOT = `try{var c=JSON.parse(localStorage.getItem("${KEY}")||"{}");var d=document.documentElement;if(c.palette&&c.palette!=="solo")d.dataset.palette=c.palette;if(c.logo&&c.logo!=="amber"&&${JSON.stringify(LOGO_VARIANTS)}.indexOf(c.logo)>=0)d.dataset.logo=c.logo;}catch(e){}`;

function apply(c: Choice) {
  const d = document.documentElement;
  if (c.palette === "solo") delete d.dataset.palette;
  else d.dataset.palette = c.palette;
  if (c.logo === "amber") delete d.dataset.logo;
  else d.dataset.logo = c.logo;
  localStorage.setItem(KEY, JSON.stringify(c));
}

function saved(): Choice {
  try {
    const c = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    // A logo option that has since been removed falls back to the default.
    if (!(LOGO_VARIANTS as readonly string[]).includes(c.logo)) c.logo = DEFAULTS.logo;
    return c;
  } catch {
    return DEFAULTS;
  }
}

export function BrandLab() {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Choice>(DEFAULTS);

  // Read the saved choice after mount (the boot script already applied it).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from localStorage
    setChoice(saved());
  }, []);

  function pick(next: Partial<Choice>) {
    const c = { ...choice, ...next };
    setChoice(c);
    apply(c);
  }

  return (
    <div className={s.lab}>
      {open && (
        <div className={s.panel} role="dialog" aria-label="Brand lab">
          <div className={s.head}>
            <strong>Brand lab</strong>
            <span className={s.dev}>dev only</span>
          </div>

          <p className={s.group}>Palette</p>
          <div className={s.options}>
            {PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`${s.option} ${choice.palette === p.id ? s.on : ""}`}
                onClick={() => pick({ palette: p.id })}
                aria-pressed={choice.palette === p.id}
              >
                <span className={s.swatch} data-swatch={p.id} aria-hidden="true" />
                <span>
                  {p.label}
                  <small>{p.note}</small>
                </span>
              </button>
            ))}
          </div>

          <p className={s.group}>Logo</p>
          <div className={s.options}>
            {LOGO_VARIANTS.map((v) => (
              <button
                key={v}
                type="button"
                className={`${s.option} ${choice.logo === v ? s.on : ""}`}
                onClick={() => pick({ logo: v })}
                aria-pressed={choice.logo === v}
              >
                {LOGO_LABELS[v]}
              </button>
            ))}
          </div>

          <div className={s.foot}>
            <Link href="/brand-lab" className={s.link} onClick={() => setOpen(false)}>
              Compare all logos →
            </Link>
            <button type="button" className={s.reset} onClick={() => pick(DEFAULTS)}>
              Reset
            </button>
          </div>
        </div>
      )}
      <button type="button" className={s.toggle} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className={s.swatch} data-swatch={choice.palette} aria-hidden="true" />
        Brand lab
      </button>
    </div>
  );
}
