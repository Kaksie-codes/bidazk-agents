import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Logo, { LOGO_VARIANTS, Mark, type LogoVariant } from "../logo";
import s from "./brand-lab.module.css";

/* Development only: every logo option side by side, at the sizes it has to
   survive (favicon, header, app icon), on white and on ink. Colours follow
   the palette picked in the Brand lab panel. */

export const metadata: Metadata = { title: "Brand lab · Bidazk" };

const NOTES: Record<LogoVariant, { name: string; idea: string }> = {
  green: { name: "Green stall", idea: "The original stall in green. Archived." },
  amber: { name: "Amber stall", idea: "The logo: the original stall with an amber awning on an ink frame." },
  tag: { name: "D · Price tag", idea: "A tilted price tag with an amber hole. Bids are about price; a tag says shopping at any size." },
  canopy: { name: "E · Canopy", idea: "The stall in two bold shapes: a solid amber canopy over an ink counter." },
  pin: { name: "F · Pin", idea: "A map pin holding a small amber canopy: shops near you." },
};

const SIZES = [16, 32, 64, 120];

export default function BrandLabPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className={s.page}>
      <header className={s.intro}>
        <h1 className={s.title}>Logo options</h1>
        <p className={s.lede}>
          Each option at the sizes it has to work at, on white and on ink. Switch the palette in the Brand lab panel
          (bottom right) and every option recolours. Pick one by its letter.
        </p>
      </header>

      {LOGO_VARIANTS.map((v) => (
        <section key={v} className={s.row}>
          <div className={s.label}>
            <h2>{NOTES[v].name}</h2>
            <p>{NOTES[v].idea}</p>
          </div>

          <div className={s.light}>
            <div className={s.lockup}>
              <Logo variant={v} size={44} />
            </div>
            <div className={s.sizes}>
              {SIZES.map((px) => (
                <figure key={px}>
                  <Mark variant={v} size={px} />
                  <figcaption>{px}px</figcaption>
                </figure>
              ))}
            </div>
          </div>

          <div className={s.dark}>
            <div className={s.lockup}>
              <Logo variant={v} size={44} onDark />
            </div>
            <div className={s.sizes}>
              {SIZES.map((px) => (
                <figure key={px}>
                  <Mark variant={v} size={px} onDark />
                  <figcaption>{px}px</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      ))}
    </main>
  );
}
