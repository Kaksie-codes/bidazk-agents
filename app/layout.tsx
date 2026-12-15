import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { MotionProvider } from "./motion";
import { Highlighter } from "./highlighter";
import { BrandLab, BRAND_LAB_BOOT } from "./brand-lab";
import "./globals.css";

/* Two fonts, one job each.
   Bricolage Grotesque carries the headlines: punchy, a little hand-cut, like
   a painted shop sign. It is bundled in app/fonts and declared in
   globals.css as --font-display.
   Archivo runs everything else, prices included, with tabular figures. */
const archivo = Archivo({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Bidazk",
  description:
    "Buyers say what they want. Shops bid to supply it. Free tools for merchants, escrow for everyone.",
};

// The palette and logo switcher: development only.
const LAB = process.env.NODE_ENV !== "production";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: in development the Brand lab sets
    // data-palette / data-logo on <html> before React hydrates.
    <html lang="en" className={archivo.variable} suppressHydrationWarning={LAB}>
      {LAB && (
        <head>
          <script dangerouslySetInnerHTML={{ __html: BRAND_LAB_BOOT }} />
        </head>
      )}
      <body>
        <MotionProvider>{children}</MotionProvider>
        <Highlighter />
        {LAB && <BrandLab />}
      </body>
    </html>
  );
}
