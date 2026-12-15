"use client";

/* "Your money waits in escrow": the buyer's order screen, following the
   $160 from payment to the shop. Paid, held in escrow with a delivery
   deadline, delivered, the buyer confirms, and only then is the shop paid.
   Illustrative screen. */

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { CATALOG } from "./catalog";
import { usd, useLoopClock } from "./use-loop-clock";
import d from "./devices.module.css";
import s from "./escrow-journey-scene.module.css";

const LOOP = 12500;
const T = { paid: 500, held: 1500, delivered: 4300, confirmReady: 5000, tap: 6400, released: 6800 };
const AIRPODS = CATALOG.find((i) => i.id === 5)!;

function Tap({ at, t }: { at: number; t: number }) {
  return t >= at && t < at + 450 ? <span className={d.tap} style={{ left: "50%", top: "50%" }} /> : null;
}

const LOCK =
  "M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1zm2 0h6V7a3 3 0 0 0-6 0v3z";

export default function EscrowJourneyScene() {
  const { ref, t } = useLoopClock(LOOP, T.delivered + 300);

  const steps = [
    { key: "paid", at: T.paid, title: "You paid $160", sub: "Card · 2:05 pm" },
    { key: "held", at: T.held, title: "Held in escrow", sub: "The shop can see it is there, but cannot touch it" },
    { key: "delivered", at: T.delivered, title: "Ade Gadgets marked it delivered", sub: "4:12 pm · you have 2 hours to check it" },
    { key: "released", at: T.released, title: "Paid to Ade Gadgets", sub: "Released when you confirmed" },
  ];
  const done = steps.filter((st) => t >= st.at).length;
  const released = t >= T.released;
  /* Countdown to the delivery deadline while the money is held. */
  const minutesLeft = Math.max(0, 134 - Math.floor(Math.max(0, t - T.held) / 60));

  return (
    <div ref={ref} className={`${d.phone} ${d.phoneFull}`} aria-label="A payment is held in escrow until the buyer confirms delivery">
      <div className={`${d.phoneScreen} ${s.screen}`}>
        <div className={d.statusBar}>
          <span>14:05</span>
          <span className={d.notch} />
          <span className={d.bars}>
            <i />
            <i />
            <i />
          </span>
        </div>

        <div className={s.app}>
          <div className={s.top}>
            <span className={s.back}>‹</span>
            <b>Order #1042</b>
          </div>

          <div className={s.item}>
            <Image src={AIRPODS.image} alt="" width={96} height={96} sizes="44px" className={s.itemImg} />
            <span className={s.itemText}>
              <b>AirPods Pro</b>
              <small>from Ade Gadgets · Computer Village</small>
            </span>
            <b className={s.price}>{usd(AIRPODS.usd)}</b>
          </div>

          {/* Where the money is right now */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={released ? "released" : done >= 2 ? "held" : "paying"}
              className={`${s.banner} ${released ? s.bannerDone : ""}`}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.25 }}
            >
              <span className={s.bannerIcon}>
                {released ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5 10 17l9-10" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={LOCK} fill="currentColor" />
                  </svg>
                )}
              </span>
              <span>
                <b>
                  {released ? "$160 sent to Ade Gadgets" : done >= 2 ? "$160 held in escrow" : "Paying…"}
                </b>
                <small>
                  {released
                    ? "Deal closed. Thanks for buying safely."
                    : t >= T.delivered
                      ? "Check the AirPods, then confirm."
                      : `Delivery due in ${Math.floor(minutesLeft / 60)}h ${String(minutesLeft % 60).padStart(2, "0")}m · or you are refunded`}
                </small>
              </span>
            </motion.div>
          </AnimatePresence>

          {/* Timeline */}
          <ol className={s.steps}>
            {steps.map((st, i) => {
              const isDone = t >= st.at;
              const isNext = !isDone && i === done;
              return (
                <li key={st.key} className={`${s.step} ${isDone ? s.stepDone : ""} ${isNext ? s.stepNext : ""}`}>
                  <span className={s.rail}>
                    <motion.span
                      className={s.dot}
                      animate={isDone ? { scale: [0.6, 1.2, 1] } : { scale: 1 }}
                      transition={{ duration: 0.4 }}
                    >
                      {isDone && (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M5 12.5 10 17l9-10" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </motion.span>
                    {i < steps.length - 1 && (
                      <span className={s.line}>
                        <motion.span
                          className={s.lineFill}
                          initial={false}
                          animate={{ scaleY: t >= steps[i + 1].at ? 1 : 0 }}
                          transition={{ duration: 0.5 }}
                        />
                      </span>
                    )}
                  </span>
                  <span className={s.stepText}>
                    <b>{st.title}</b>
                    <small>{st.sub}</small>
                  </span>
                </li>
              );
            })}
          </ol>

          <div className={s.actions}>
            <span
              className={`${s.confirm} ${t >= T.confirmReady && !released ? s.confirmReady : ""} ${released ? s.confirmDone : ""}`}
            >
              {released ? "✓ Confirmed" : "Confirm I got it"}
              <Tap at={T.tap} t={t} />
            </span>
            <small className={s.dispute}>Not right? Open a dispute instead.</small>
          </div>
        </div>

        <span className={s.homeBar} />
      </div>
    </div>
  );
}
