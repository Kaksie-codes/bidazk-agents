"use client";

/* "Sell from the counter": a POS on a tablet. The network drops, the sale
   still goes through and waits on the phone, then everything syncs when the
   data comes back. Illustrative product screen. */

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { usd, useLoopClock } from "./use-loop-clock";
import d from "./devices.module.css";
import s from "./product-scenes.module.css";

const LOOP = 11500;
const T = { tap1: 900, offline: 1900, tap2: 2900, charge: 4200, saved: 4500, online: 6600, synced: 8200 };

const ITEMS = [
  { id: "airpods", name: "AirPods Pro", price: 160, img: "/demo/products/airpods-pro.jpg" },
  { id: "jbl", name: "JBL Charge 4", price: 100, img: "/demo/products/jbl-speaker.jpg" },
  { id: "watch", name: "GPS smartwatch", price: 230, img: "/demo/products/smartwatch.jpg" },
  { id: "iphone", name: "iPhone X", price: 200, img: "/demo/products/iphone-x.jpg" },
];

export default function PosScene() {
  const { ref, t } = useLoopClock(LOOP, T.saved + 400);

  const cart = ITEMS.filter((i) => (i.id === "airpods" && t >= T.tap1) || (i.id === "jbl" && t >= T.tap2));
  const total = cart.reduce((n, i) => n + i.price, 0);
  const net = t < T.offline ? "online" : t < T.online ? "offline" : t < T.synced ? "syncing" : "synced";
  const queue = net === "online" || net === "synced" ? 0 : t >= T.saved ? 3 : 2;
  const saved = t >= T.saved;

  const pill = {
    online: "Online",
    offline: "Offline · sales saved on this tablet",
    syncing: `Syncing ${3} sales…`,
    synced: "All synced",
  }[net];

  return (
    <div ref={ref} className={d.tablet} aria-label="A shop POS keeps selling while offline, then syncs">
      <div className={d.tabletScreen}>
        <div className={s.posBar}>
          <span className={s.posShop}>
            <span className={s.posLogo}>AG</span>
            Ade Gadgets · Counter 1
          </span>
          <motion.span
            key={net}
            className={`${s.netPill} ${s[`net_${net}`]}`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <span className={s.netDot} />
            {pill}
            {net === "synced" && " ✓"}
          </motion.span>
        </div>

        <div className={s.posBody}>
          <div className={s.posTiles}>
            {ITEMS.map((i) => {
              const tapAt = i.id === "airpods" ? T.tap1 : i.id === "jbl" ? T.tap2 : -1;
              const pressed = tapAt > 0 && t >= tapAt && t < tapAt + 500;
              return (
                <div key={i.id} className={`${s.posTile} ${pressed ? s.posTilePressed : ""}`}>
                  <Image src={i.img} alt="" width={160} height={120} sizes="110px" className={s.posImg} />
                  <span className={s.posName}>{i.name}</span>
                  <span className={s.posPrice}>{usd(i.price)}</span>
                  {pressed && <span className={d.tap} style={{ left: "50%", top: "40%" }} />}
                </div>
              );
            })}
          </div>

          <div className={s.posCart}>
            <div className={s.posCartHead}>Current sale</div>
            <ul className={s.posLines}>
              <AnimatePresence initial={false}>
                {cart.map((i) => (
                  <motion.li
                    key={i.id}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <span>{i.name}</span>
                    <span className={s.fig}>{usd(i.price)}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
              {cart.length === 0 && <li className={s.posEmpty}>Tap an item to add it</li>}
            </ul>
            <div className={s.posTotal}>
              <span>Total</span>
              <span className={s.fig}>{usd(total)}</span>
            </div>
            <span className={`${s.posCharge} ${saved ? s.posChargeDone : ""}`}>
              {saved ? "✓ Paid · receipt sent" : `Charge ${usd(total)}`}
              {t >= T.charge && t < T.charge + 500 && <span className={d.tap} style={{ left: "50%", top: "50%" }} />}
            </span>
            <AnimatePresence>
              {queue > 0 && (
                <motion.span
                  className={s.posQueue}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <span>Sales waiting to sync</span>
                  <motion.b key={queue} initial={{ scale: 1.5 }} animate={{ scale: 1 }}>
                    {queue}
                  </motion.b>
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
