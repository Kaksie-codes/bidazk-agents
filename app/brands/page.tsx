import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "../site-header";
import SiteFooter from "../site-footer";
import DemandBurst from "../demand-burst";
import BrandsInsights from "../brands-insights";
import SectionLabel from "../section-label";
import styles from "../page.module.css";

export const metadata: Metadata = {
  title: "For brands and importers | Bidazk",
  description:
    "See what buyers ask for and cannot find, by area and by price: unmet demand, real budgets and rising stock gaps, from real requests rather than surveys.",
};

/* The brands audience page. It opens with the same flying demand cards the
   home page uses as its teaser, then shows the data product in full. The
   .page wrapper brings the landing page's layout variables; this page uses
   the sticky inner-page header, so it needs none of .page's header offset. */

export default function BrandsPage() {
  return (
    <div className={styles.page} style={{ paddingTop: 0 }}>
      <SiteHeader current="brands" />
      <main>
        <section className={styles.brands}>
          <div className={styles.inner}>
            <DemandBurst>
              <SectionLabel icon="brands" tone="sand" block>
                For brands and importers
              </SectionLabel>
              <h1 className={styles.h2}>See what every market asks for and cannot find.</h1>
              <p className={`${styles.headSub} ${styles.brandSub}`}>
                Every request on Bidazk is demand with a budget attached. Most of
                it never shows up in anyone&apos;s sales figures, because the sale
                never happened. Manufacturers and importers can finally see it.
              </p>
            </DemandBurst>

            <BrandsInsights />
          </div>
        </section>

        <section className={`${styles.inner} ${styles.section} ${styles.brandsCloser}`}>
          <h2 className={styles.h2}>Questions about the data?</h2>
          <p className={styles.headSub}>
            How it is collected, what a report contains, and why no report can be
            traced back to a person.
          </p>
          <div className={styles.brandsCloserActions}>
            <Link className={styles.btnPrimary} href="/faq?topic=brands">
              Read the brands FAQ
            </Link>
            <Link className={styles.btnGhost} href="/why-bidazk">
              Why Bidazk
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
