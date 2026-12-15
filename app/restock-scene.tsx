"use client";

/* "Know what to stock": the shop owner gets a restock alert built from
   unmet requests nearby, opens it, and adds stock; the agent will now bid
   on those requests. Illustrative product screen. */

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { usd, useLoopClock } from "./use-loop-clock";
import d from "./devices.module.css";
import s from "./product-scenes.module.css";

const LOOP = 10000;
const T = { notify: 700, tapNotif: 2600, open: 3000, tapAdd: 5200, added: 5500, toast: 6000 };

export default function RestockScene() {
  const { ref, t } = useLoopClock(LOOP, T.toast + 300);
  const opened = t >= T.open;
  const stock = t >= T.added ? 5 : 0;

  return (
    <div ref={ref} className={d.phone} aria-label="A restock alert shows unmet demand nearby; the shop adds stock">
      <div className={d.phoneScreen}>
        {/* On the lock screen the bar is see-through, white on the wallpaper,
            with the carrier where the time usually sits. */}
        <div className={`${d.statusBar} ${!opened ? s.lockStatus : ""}`}>
          <span>{opened ? "08:15" : "MTN NG"}</span>
          <span className={d.notch} />
          <span className={d.bars}>
            <i />
            <i />
            <i />
          </span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {!opened ? (
            <motion.div
              key="lock"
              className={s.lock}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.04 }}
              transition={{ duration: 0.3 }}
            >
              <svg className={s.lockPadlock} viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  fillRule="evenodd"
                  d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1Zm2 0h6V7a3 3 0 0 0-6 0v3Z"
                />
              </svg>
              <div className={s.lockDate}>Saturday 28 November</div>
              <div className={s.lockTime}>8:15</div>
              <AnimatePresence>
                {t >= T.notify && (
                  <motion.div
                    className={s.notif}
                    initial={{ opacity: 0, y: -30, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 22 }}
                  >
                    <span className={s.notifIcon}>
                      <svg viewBox="0 0 64 64" aria-hidden="true">
                        <path
                          fill="currentColor"
                          fillRule="evenodd"
                          d="M10 6H54Q58 6 58 10V20A6.5 6.5 0 0 1 45 20A6.5 6.5 0 0 1 32 20A6.5 6.5 0 0 1 19 20A6.5 6.5 0 0 1 6 20V10Q6 6 10 6ZM9 30H14V58H9ZM50 30H55V58H50ZM14 44H50V50H14Z"
                        />
                      </svg>
                    </span>
                    <span className={s.notifBody}>
                      <span className={s.notifHead}>
                        <b>Restock alert</b>
                        <small>now</small>
                      </span>
                      <span>23 people near Yaba asked for AirPods Pro this week. You have 0.</span>
                    </span>
                    {t >= T.tapNotif && t < T.tapNotif + 450 && <span className={d.tap} style={{ left: "50%", top: "50%" }} />}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className={s.lockDock} aria-hidden="true">
                <span className={s.lockBtn}>
                  <svg viewBox="0 0 24 24">
                    <path fill="currentColor" d="M8 2h8v4l-2 3v12a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V9L8 6V2Zm4 9a1 1 0 0 0-1 1v2a1 1 0 0 0 2 0v-2a1 1 0 0 0-1-1Z" />
                  </svg>
                </span>
                <span className={s.lockBtn}>
                  <svg viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      fillRule="evenodd"
                      d="M9 4h6l1.5 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.5L9 4Zm3 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z"
                    />
                  </svg>
                </span>
              </div>
              <span className={s.homeBar} aria-hidden="true" />
            </motion.div>
          ) : (
            <motion.div
              key="app"
              className={s.app}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className={s.appTop}>
                <span className={s.chatBack}>‹</span>
                <b>Restock alert</b>
              </div>
              <div className={s.restockItem}>
                <Image src="/demo/products/airpods-pro.jpg" alt="" width={120} height={120} sizes="56px" className={s.restockImg} />
                <span>
                  <b>AirPods Pro</b>
                  <small>Near Yaba · last 7 days</small>
                </span>
              </div>

              <div className={s.restockStats}>
                <div>
                  <b>23</b>
                  <small>asked for it</small>
                </div>
                <div>
                  <b>4</b>
                  <small>shops had it</small>
                </div>
                <div>
                  <b>{usd(160)}</b>
                  <small>median budget</small>
                </div>
              </div>

              <div className={s.restockBar}>
                <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8, delay: 0.2 }} />
              </div>
              <small className={s.restockNote}>83% of these requests went unanswered</small>

              <div className={s.stockRow}>
                <span>In stock</span>
                <motion.b key={stock} initial={{ scale: 1.6, color: "#00844a" }} animate={{ scale: 1, color: "#202021" }}>
                  {stock}
                </motion.b>
              </div>

              <span className={`${s.cta} ${stock ? s.ctaDone : ""}`}>
                {stock ? "✓ 5 added to stock" : "Add 5 to stock"}
                {t >= T.tapAdd && t < T.tapAdd + 450 && <span className={d.tap} style={{ left: "50%", top: "50%" }} />}
              </span>

              <AnimatePresence>
                {t >= T.toast && (
                  <motion.span
                    className={s.toast}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    Your agent will bid on the next AirPods Pro requests near you.
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
