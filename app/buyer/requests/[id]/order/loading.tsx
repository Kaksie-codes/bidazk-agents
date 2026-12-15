import SiteHeader from "../../../../site-header";
import ui from "../../../../app-ui.module.css";
import offers from "../offers.module.css";
import sk from "../skeleton.module.css";
import styles from "./order.module.css";

/* Shown while the order renders (its own boundary, so the offers skeleton
   does not flash on the way from the offers to the order). */
export default function Loading() {
  return (
    <>
      <SiteHeader actions={<span className={sk.block} style={{ width: 200, height: 36 }} />} />
      <main className={ui.main} aria-busy="true" aria-label="Loading your order">
        <div className={`${ui.inner} ${offers.layout}`}>
          <aside className={offers.side}>
            <div className={offers.sideInner}>
              <span className={sk.block} style={{ width: 120, height: 34, borderRadius: 999, marginBottom: "0.6rem" }} />
              <div className={offers.titleRow}>
                <span className={sk.block} style={{ width: 130, height: 30 }} />
                <span className={sk.block} style={{ width: 150, height: 28, borderRadius: 999 }} />
              </div>
              <span className={sk.block} style={{ width: "70%", height: "clamp(2.2rem, 3.6vw, 3rem)" }} />
              <div className={`${ui.card} ${styles.summary} ${sk.card}`}>
                <span className={sk.block} style={{ width: "100%", aspectRatio: "4 / 3", borderRadius: 16 }} />
                <span className={sk.block} style={{ width: "60%", height: 20 }} />
                <span className={sk.block} style={{ width: "80%", height: 16 }} />
                <span className={sk.block} style={{ width: "100%", height: 70 }} />
              </div>
            </div>
          </aside>
          <section className={offers.main}>
            <span className={sk.block} style={{ width: "100%", height: 64, marginBottom: "1.25rem" }} />
            <span className={sk.block} style={{ width: "100%", height: 300, borderRadius: 20 }} />
          </section>
        </div>
      </main>
    </>
  );
}
