import SiteHeader from "../../../site-header";
import ui from "../../../app-ui.module.css";
import styles from "./offers.module.css";
import sk from "./skeleton.module.css";

/* Shown the instant the buyer lands on a request, while the server renders
   it. Same layout as the real page (request left, offers right), so it
   fills in rather than jumps. */
export default function Loading() {
  return (
    <>
      <SiteHeader actions={<span className={sk.block} style={{ width: 200, height: 36 }} />} />
      <main className={ui.main} aria-busy="true" aria-label="Loading your request">
        <div className={`${ui.inner} ${styles.layout}`}>
          <aside className={styles.side}>
            <div className={styles.sideInner}>
              <span className={sk.block} style={{ width: 196, height: 34, borderRadius: 999, marginBottom: "0.6rem" }} />
              <div className={styles.titleRow}>
                <span className={sk.block} style={{ width: 140, height: 30 }} />
                <span className={sk.block} style={{ width: 120, height: 28, borderRadius: 999 }} />
              </div>
              <span className={sk.block} style={{ width: "75%", height: "clamp(2.2rem, 3.6vw, 3rem)" }} />
              <div className={`${styles.ticket} ${sk.card}`}>
                <span className={sk.block} style={{ width: 70, height: 12 }} />
                <span className={sk.block} style={{ width: "90%", height: 22 }} />
                <div className={sk.row}>
                  <span className={sk.block} style={{ width: 110, height: 28, borderRadius: 999 }} />
                  <span className={sk.block} style={{ width: 130, height: 28, borderRadius: 999 }} />
                </div>
              </div>
            </div>
          </aside>

          <section className={styles.main}>
            <div className={styles.mainHead}>
              <span className={sk.block} style={{ width: 170, height: 30 }} />
              <span className={sk.block} style={{ width: 150, height: 20 }} />
            </div>
            <div className={styles.offers}>
              {[0, 1, 2].map((i) => (
                <div key={i} className={`${ui.card} ${styles.offer} ${sk.card}`}>
                  <div className={styles.card}>
                    <span className={`${sk.block} ${styles.thumb}`} />
                    <div className={styles.cardMain}>
                      <div className={styles.cardTop}>
                        <div className={sk.stack}>
                          <span className={sk.block} style={{ width: 180, height: 20 }} />
                          <span className={sk.block} style={{ width: 140, height: 14 }} />
                        </div>
                        <span className={sk.block} style={{ width: 120, height: 30 }} />
                      </div>
                      <span className={sk.block} style={{ width: "55%", height: 16 }} />
                      <div className={sk.row}>
                        <span className={sk.block} style={{ width: 80, height: 24, borderRadius: 999 }} />
                        <span className={sk.block} style={{ width: 110, height: 24, borderRadius: 999 }} />
                      </div>
                      <span className={sk.block} style={{ width: "85%", height: 14 }} />
                    </div>
                  </div>
                  <div className={styles.cardFoot}>
                    <span className={sk.block} style={{ width: 100, height: 18 }} />
                    <span className={sk.block} style={{ width: 140, height: 44, borderRadius: 12 }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
