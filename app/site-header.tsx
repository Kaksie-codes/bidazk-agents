import type { ReactNode } from "react";
import Link from "next/link";
import Logo from "./logo";
import styles from "./site.module.css";

/* Header for inner pages. Same links, sizes and button as the landing
   page's nav, so moving between pages never changes the chrome. The
   landing page's own header is fixed over its hero; this one is sticky. */

type Page = "buyers" | "shops" | "brands" | "why" | "faq";

const LINKS: { key: Page; href: string; label: string }[] = [
  /* Buyers' page is how-it-works: asking, bids and escrow are their journey. */
  { key: "buyers", href: "/how-it-works", label: "For buyers" },
  { key: "shops", href: "/shops", label: "For shops" },
  { key: "brands", href: "/brands", label: "For brands" },
  { key: "why", href: "/why-bidazk", label: "Why Bidazk" },
  { key: "faq", href: "/faq", label: "FAQ" },
];

export default function SiteHeader({ current, actions }: { current?: Page; actions?: ReactNode }) {
  return (
    <header className={styles.header}>
      <div className={`${styles.inner} ${styles.headerInner}`}>
        <Link className={styles.brand} href="/" aria-label="Bidazk home">
          <Logo size={30} />
        </Link>
        <nav className={styles.links}>
          {LINKS.map((l) => (
            <Link
              key={l.key}
              className={styles.link}
              href={l.href}
              aria-current={current === l.key ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <span className={styles.spacer} />
        <div className={styles.actions}>
          {actions ?? (
            <>
              <Link className={`${styles.ctaGhost} ${styles.hideNarrow}`} href="/login">
                Log in to your shop
              </Link>
              <Link className={styles.cta} href="/buyer">
                Find a product
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
