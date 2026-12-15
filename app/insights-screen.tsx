/* A screen from the Bidazk Insights dashboard for brands, shown on a desktop
   monitor that the panel crops at its right and bottom edges. The three
   brands panels each show a different tab of the same app. Illustrative. */

import Image from "next/image";
import type { ReactNode } from "react";
import styles from "./page.module.css";

const TABS = ["Demand", "Prices", "Stock gaps"] as const;
type Tab = (typeof TABS)[number];

const PATH: Record<Tab, string> = {
  Demand: "demand",
  Prices: "prices",
  "Stock gaps": "stock-gaps",
};

export default function InsightsScreen({
  tab,
  label,
  children,
}: {
  tab: Tab;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.panelVisual}>
      <div className={styles.monitorWrap} role="figure" aria-label={label}>
        <div className={styles.monitor}>
          <div className={styles.monitorScreen}>
            <div className={styles.browserBar} aria-hidden="true">
              <span className={styles.browserDots}>
                <i />
                <i />
                <i />
              </span>
              <span className={styles.browserUrl}>insights.bidazk.com/{PATH[tab]}</span>
            </div>
            <div className={styles.dash}>
              <div className={styles.dashBar}>
                <Image src="/brand/mark.svg" alt="" width={18} height={18} />
                <span className={styles.dashApp}>Insights</span>
                <nav className={styles.dashTabs} aria-hidden="true">
                  {TABS.map((t) => (
                    <span key={t} className={t === tab ? styles.dashTabOn : undefined}>
                      {t}
                    </span>
                  ))}
                </nav>
                <span className={styles.dashUser} aria-hidden="true">BP</span>
              </div>
              <div className={styles.dashBody}>{children}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
