/* The brands data product, as three illustrative Insights screens: unmet
   demand by area, the prices people really pay, and rising stock gaps.
   Used on /brands. Every figure here is illustrative and labelled so. */

import Link from "next/link";
import InsightsScreen from "./insights-screen";
import { Stagger, StaggerItem } from "./motion";
import styles from "./page.module.css";

/* Illustrative demand report for the brands section. Labelled as such on the
   page: it shows the shape of the data product, not real figures. */
const demand = [
  { item: "Generator 3.5KVA", area: "Ajah", asked: 31, supplied: 4, median: "$200" },
  { item: "Gas cylinder 12.5kg", area: "Surulere", asked: 26, supplied: 9, median: "$18" },
  { item: "Rechargeable fan 18\"", area: "Ojota", asked: 22, supplied: 9, median: "$30" },
  { item: "Air Force 1, size 43", area: "Yaba", asked: 17, supplied: 0, median: "$55" },
  { item: "Baby cot with mattress", area: "Ikorodu", asked: 12, supplied: 5, median: "$77" },
];

/* Illustrative budgets for one item, counted into nine equal buckets from $140
   to $260. 31 in all, clustered round the $200 median. */
const budgetBins = [1, 2, 2, 5, 10, 5, 3, 2, 1];
const BIN_MAX = 10;

/* Illustrative weekly request counts, oldest first. */
const trends = [
  { item: "Solar panel 200W", city: "Abuja", weeks: [9, 11, 14, 18, 26, 34], change: 31 },
  { item: "Inverter battery", city: "Port Harcourt", weeks: [12, 13, 15, 16, 20, 24], change: 20 },
  { item: "Chest freezer", city: "Ibadan", weeks: [7, 8, 8, 10, 11, 14], change: 27 },
];
const TREND_MAX = Math.max(...trends.flatMap((t) => t.weeks));

const brandValues = [
  {
    title: "Unmet demand, by area",
    icon: "M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
    body: "What people asked for and could not find, mapped to the area they asked from. The gap sales reports never show.",
  },
  {
    title: "The price people will really pay",
    icon: "M3 12 12 3h8v8l-9 9-8-8zm13-6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
    body: "Budgets come from real requests and winning bids, not surveys. Know where your product sits before you ship it.",
  },
  {
    title: "Stock gaps before your rivals see them",
    icon: "M12 2 3 6.5v11L12 22l9-4.5v-11L12 2zm0 2.2 6.4 3.2L12 10.6 5.6 7.4 12 4.2z",
    body: "Weekly signals on what is running short and where, so importers order the right thing for the right city.",
  },
];

export default function BrandsInsights() {
  return (
    <>
      <Stagger className={styles.panelGrid}>
        {/* Wide panel: the report itself, pinned to the panel's bottom
            edge like the phone scenes in the groups above. */}
        <StaggerItem className={`${styles.panel} ${styles.panelWide} ${styles.panelReport} ${styles.screenPanel} ${styles.tintSand}`}>
          <div>
            <h3 className={styles.h3}>{brandValues[0].title}</h3>
            <p className={styles.body}>{brandValues[0].body}</p>
            <div className={styles.demandCallout}>
              <span className={`${styles.demandCalloutNum} figure`}>27</span>
              <p>
                people near Ajah asked for a 3.5KVA generator last week
                and found no shop that had one.
              </p>
            </div>
            <Link className={styles.panelLink} href="/faq?topic=brands">
              How the demand data works →
            </Link>
          </div>

          <InsightsScreen tab="Demand" label="Illustrative Insights screen: unmet demand in Lagos by area">
            <div className={styles.dashTop}>
              <div>
                <div className={styles.dashTitle}>Unmet demand</div>
                <div className={styles.dashSub}>Requests no shop could fill, by area</div>
              </div>
              <div className={styles.dashFilters} aria-hidden="true">
                <span className={styles.dashSelect}>Lagos</span>
                <span className={styles.dashSelect}>Last 7 days</span>
              </div>
            </div>

            <table className={styles.dashTable}>
              <thead>
                <tr>
                  <th>Item</th>
                  <th className={styles.num}>Requests</th>
                  <th className={`${styles.num} ${styles.dashFilled}`}>Filled</th>
                  <th className={styles.dashSorted}>Unmet</th>
                  <th className={`${styles.num} ${styles.dashMedian}`}>Median budget</th>
                </tr>
              </thead>
              <tbody>
                {demand.map((d) => {
                  const gap = Math.round(((d.asked - d.supplied) / d.asked) * 100);
                  return (
                    <tr key={d.item}>
                      <td>
                        <span className={styles.dashItem}>{d.item}</span>
                        <span className={styles.dashArea}>{d.area}</span>
                      </td>
                      <td className={`${styles.num} figure`}>{d.asked}</td>
                      <td className={`${styles.num} ${styles.dashFilled} figure`}>{d.supplied}</td>
                      <td>
                        <span className={styles.dashGap}>
                          <span className={styles.dashTrack} aria-hidden="true">
                            <span style={{ width: `${gap}%` }} />
                          </span>
                          <span className="figure">{gap}%</span>
                        </span>
                      </td>
                      <td className={`${styles.num} ${styles.dashMedian} figure`}>{d.median}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className={styles.dashFoot}>
              <span>5 of 214 items</span>
              <span>Illustrative data</span>
            </div>
          </InsightsScreen>
        </StaggerItem>

        <div className={`${styles.panelGrid} ${styles.panelGrid2}`}>
          {/* Prices tab: how one item's budgets spread, and where the
              winning bids landed. A histogram, as a pricing tool would. */}
          <StaggerItem className={`${styles.panel} ${styles.screenPanel} ${styles.tintGreen}`}>
            <div>
              <h3 className={styles.h3}>{brandValues[1].title}</h3>
              <p className={styles.body}>{brandValues[1].body}</p>
            </div>
            <InsightsScreen tab="Prices" label="Illustrative Insights screen: budgets for a 3.5KVA generator in Ajah">
              <div className={styles.dashTop}>
                <div>
                  <div className={styles.dashTitle}>Generator 3.5KVA</div>
                  <div className={styles.dashSub}>31 budgets from Ajah, last 30 days</div>
                </div>
              </div>

              <div className={styles.dashStats}>
                <div>
                  <span className={styles.dashStatLabel}>Median budget</span>
                  <span className={`${styles.dashStatValue} figure`}>$200</span>
                </div>
                <div>
                  <span className={styles.dashStatLabel}>Winning bids</span>
                  <span className={`${styles.dashStatValue} figure`}>$185–$220</span>
                </div>
              </div>

              <div className={styles.histo} aria-hidden="true">
                {budgetBins.map((n, i) => (
                  <span
                    key={i}
                    className={i >= 3 && i <= 5 ? styles.histoWin : undefined}
                    style={{ height: `${(n / BIN_MAX) * 100}%` }}
                  />
                ))}
                <i className={styles.histoMedian} style={{ left: "50%" }} />
              </div>
              <div className={`${styles.histoAxis} figure`}>
                <span>$140</span>
                <span>$200</span>
                <span>$260</span>
              </div>

              <div className={styles.dashFoot}>
                <span className={styles.histoKey}><i /> Budgets with a winning bid</span>
                <span>Illustrative data</span>
              </div>
            </InsightsScreen>
          </StaggerItem>

          {/* Stock gaps tab: requests climbing week on week, by city */}
          <StaggerItem className={`${styles.panel} ${styles.screenPanel} ${styles.tintSky}`}>
            <div>
              <h3 className={styles.h3}>{brandValues[2].title}</h3>
              <p className={styles.body}>{brandValues[2].body}</p>
            </div>
            <InsightsScreen tab="Stock gaps" label="Illustrative Insights screen: items with rising requests by city">
              <div className={styles.dashTop}>
                <div>
                  <div className={styles.dashTitle}>Rising requests</div>
                  <div className={styles.dashSub}>Week on week, items shops are short of</div>
                </div>
                <div className={styles.dashFilters} aria-hidden="true">
                  <span className={styles.dashSelect}>All cities</span>
                </div>
              </div>

              <table className={styles.dashTable}>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>6 weeks</th>
                    <th className={styles.num}>This week</th>
                    <th className={`${styles.num} ${styles.dashSorted}`}>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {trends.map((t) => (
                    <tr key={t.item}>
                      <td>
                        <span className={styles.dashItem}>{t.item}</span>
                        <span className={styles.dashArea}>{t.city}</span>
                      </td>
                      <td>
                        {/* Weekly requests as columns on one shared scale, so rows
                            compare with each other; this week is the dark bar. */}
                        <svg className={styles.trendSpark} viewBox="0 0 66 24" aria-hidden="true">
                          {t.weeks.map((v, i) => {
                            const h = Math.max(2, (v / TREND_MAX) * 22);
                            return (
                              <rect
                                key={i}
                                x={i * 11}
                                y={23 - h}
                                width={8}
                                height={h}
                                rx={1.5}
                                className={i === t.weeks.length - 1 ? styles.trendNow : undefined}
                              />
                            );
                          })}
                          <line x1={0} x2={63} y1={23.5} y2={23.5} />
                        </svg>
                      </td>
                      <td className={`${styles.num} figure`}>{t.weeks[t.weeks.length - 1]}</td>
                      <td className={`${styles.num} ${styles.trendChange} figure`}>+{t.change}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className={styles.dashFoot}>
                <span>3 of 58 items</span>
                <span>Illustrative data</span>
              </div>
            </InsightsScreen>
          </StaggerItem>
        </div>
      </Stagger>

      <p className={styles.brandPrivacy}>
        Only ever aggregated and anonymised. No report can be traced back
        to a person.
      </p>
    </>
  );
}
