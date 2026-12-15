import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "../site-header";
import SiteFooter from "../site-footer";
import Faq from "../faq-list";
import styles from "../how-it-works/how.module.css";
import SectionLabel from "../section-label";

export const metadata: Metadata = {
  title: "Questions | Bidazk",
  description:
    "Everything buyers, shops and brands ask about Bidazk: bids, free shop tools, demand data, and escrow.",
};

/* Every question in one place. Same component as the landing page FAQ,
   opened on "All" instead of "Buyers". */
/* ?topic=brands (etc.) opens the list on that topic, so other pages can
   link straight to the questions they are about. The site is a static
   export, so the list reads it in the browser (readTopicFromUrl). */
export default function FaqPage() {
  return (
    <>
      <SiteHeader current="faq" />
      <main>
        <section className={`${styles.inner} ${styles.hero}`}>
          <SectionLabel icon="question" tone="sky" block>Questions</SectionLabel>
          <h1 className={styles.h1}>
            Everything people ask, <em>answered.</em>
          </h1>
          <p className={styles.lede}>
            For buyers, shops and brands, plus how escrow keeps everyone&apos;s
            money safe. Pick a topic, or read them all.
          </p>
        </section>
        <section
          className={styles.inner}
          style={{ paddingBottom: "clamp(3rem, 7vw, 5rem)" }}
        >
          <Faq initialTopic="all" readTopicFromUrl />
          <p style={{ marginTop: "2.5rem", textAlign: "center" }}>
            <Link href="/" style={{ fontWeight: 600, color: "var(--green-700)" }}>
              ← Back to the home page
            </Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
