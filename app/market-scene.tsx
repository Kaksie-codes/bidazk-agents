"use client";

/* "Buyers ask. Shops bid." as one looping scene under the hero. It shows
   reach: a buyer posts one request, the shops within 10 km hear first, a
   farther shop can still bid, and every bid lands on the map as a price
   bubble. Distance is the buyer's preference, not a wall: they can still
   buy from a shop outside it. Choosing an offer and
   paying into escrow is the next panel's job, so this scene stops at
   "4 offers, lowest $150".

   The phone overlaps the map's left edge, like a ride-hailing product shot.
   One clock drives both, so they always agree.

   Illustrative: an unnamed city and invented shops, shown as monograms. */

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useLoopClock } from "./use-loop-clock";
import d from "./devices.module.css";
import rs from "./request-scene.module.css";
import s from "./market-scene.module.css";

const QUERY = "iPhone 8 Plus, 64GB";
const TYPE_MS = 70;
const LOOP = 13500;

/* Milestones on the clock, in ms. */
const T = {
  typeStart: 500,
  tapPost: 2400,
  sent: 2700,
  /* Nearby shops hear first; the far one a moment later. */
  pins: [3300, 3650, 4000, 4700],
  bids: [4900, 5800, 6700, 7600],
  lowest: 8500,
};
/* Reduced motion: every bid in, the lowest marked. */
const STILL = 9500;

/* Map space is an 800 x 480 box; everything on it is placed in that box. */
const W = 800;
const H = 480;
const YOU = { x: 440, y: 236 };
const RADIUS = 150;

type Shop = {
  id: string;
  name: string;
  initials: string;
  x: number;
  y: number;
  price: number;
  agent?: boolean;
  /* Outside the buyer's radius: hears later, can still bid and still win. */
  away?: string;
};

/* In range, in the order they are notified and bid. */
const SHOPS: Shop[] = [
  { id: "palace", name: "Phone Palace", initials: "PP", x: 536, y: 150, price: 152 },
  { id: "bimbo", name: "Bimbo Stores", initials: "BS", x: 338, y: 160, price: 155, agent: true },
  { id: "ade", name: "Ade Gadgets", initials: "AG", x: 506, y: 318, price: 150 },
  { id: "kola", name: "Kola Phones", initials: "KP", x: 690, y: 92, price: 154, away: "12 km away" },
];
const NEARBY = SHOPS.filter((shop) => !shop.away).length;
const LOWEST = SHOPS[2];

/* Other shops that do not stock this model: background pins only. */
const FAR = [
  { x: 214, y: 120 },
  { x: 250, y: 396 },
  { x: 726, y: 360 },
  { x: 640, y: 440 },
];

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const px = (v: number) => `${(v / W) * 100}%`;
const py = (v: number) => `${(v / H) * 100}%`;

function Tap({ at, t }: { at: number; t: number }) {
  return t >= at && t < at + 450 ? <span className={d.tap} style={{ left: "50%", top: "50%" }} /> : null;
}

function Check({ on }: { on: boolean }) {
  return (
    <span className={`${s.check} ${on ? s.checkOn : ""}`} aria-hidden="true">
      {on && (
        <svg viewBox="0 0 24 24">
          <path d="M5 12.5 10 17l9-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

export default function MarketScene() {
  const { ref, t, reduced } = useLoopClock(LOOP, STILL);

  const typed = Math.max(0, Math.min(QUERY.length, Math.floor((t - T.typeStart) / TYPE_MS)));
  const composing = t < T.sent;
  const notified = T.pins.filter((at) => t >= at).length;
  const bids = T.bids.filter((at) => t >= at).length;
  const lowestShown = t >= T.lowest;
  const offersIn = SHOPS.slice(0, bids);
  const lowestSoFar = offersIn.length ? Math.min(...offersIn.map((o) => o.price)) : 0;

  const farBid = bids === SHOPS.length;

  const caption = composing
    ? "A buyer asks once."
    : bids === 0
      ? "Shops within 10 km hear first."
      : farBid && !lowestShown
        ? "A shop 12 km away bids too. The buyer can still pick it."
        : !lowestShown
          ? "They bid against each other. One shop is closed; its agent bids anyway."
          : "Four offers in seconds. The buyer picks next.";

  return (
    <div ref={ref} className={s.scene} aria-label="A buyer posts one request; nearby shops and one farther shop bid on it">
      {/* ------------------------------------------------ map */}
      {/* The frame crops; the map inside keeps its 5:3 shape so pins stay on
          their streets. On phones the frame zooms in on the search circle. */}
      <div className={s.mapFrame}>
      <div className={s.map}>
        <svg className={s.mapArt} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <defs>
            <pattern id="ms-blocks" width="38" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(-6)">
              <rect x="3" y="3" width="14" height="10" rx="1.5" className={s.block} />
              <rect x="21" y="3" width="14" height="10" rx="1.5" className={s.block} />
              <rect x="3" y="17" width="9" height="10" rx="1.5" className={s.block} />
              <rect x="16" y="17" width="19" height="10" rx="1.5" className={s.block} />
            </pattern>
            <path id="ms-ring" d="M-10 360 C 160 330, 300 280, 430 236 S 650 150, 810 110" />
            <path id="ms-market" d="M300 -10 C 318 120, 340 300, 372 490" />
            <path id="ms-station" d="M-10 196 C 200 210, 420 190, 810 214" />
          </defs>

          {/* Land, buildings, parks, water */}
          <rect width={W} height={H} className={s.land} />
          <rect width={W} height={H} fill="url(#ms-blocks)" />
          <path d="M560 40 c 40 -20 104 -6 112 30 c 8 34 -30 56 -74 52 c -44 -4 -72 -56 -38 -82z" className={s.park} />
          <path d="M140 260 c 26 -18 74 -10 80 14 c 6 24 -22 42 -52 38 c -30 -4 -48 -36 -28 -52z" className={s.park} />
          <path d="M800 300 C 720 330, 660 380, 640 420 S 600 470, 590 490 L 810 490 Z" className={s.water} />

          {/* Streets: white with a hairline casing, the way map tiles draw them */}
          <g className={s.streetCase}>
            <path d="M0 96 C 200 90, 420 70, 800 60" />
            <path d="M0 290 C 160 300, 300 330, 520 400" />
            <path d="M120 0 C 150 150, 170 330, 190 480" />
            <path d="M470 0 C 476 120, 470 300, 500 480" />
            <path d="M620 0 C 610 140, 640 260, 700 330" />
            <path d="M380 236 C 420 280, 460 300, 560 300 S 700 280, 800 260" />
          </g>
          <g className={s.street}>
            <path d="M0 96 C 200 90, 420 70, 800 60" />
            <path d="M0 290 C 160 300, 300 330, 520 400" />
            <path d="M120 0 C 150 150, 170 330, 190 480" />
            <path d="M470 0 C 476 120, 470 300, 500 480" />
            <path d="M620 0 C 610 140, 640 260, 700 330" />
            <path d="M380 236 C 420 280, 460 300, 560 300 S 700 280, 800 260" />
          </g>

          {/* Main roads, then the ring road in pale yellow like a real map */}
          <use href="#ms-market" className={s.roadCase} />
          <use href="#ms-market" className={s.road} />
          <use href="#ms-station" className={s.roadCase} />
          <use href="#ms-station" className={s.road} />
          <use href="#ms-ring" className={s.arterialCase} />
          <use href="#ms-ring" className={s.arterial} />

          {/* Labels: sentence case, quiet, like map tiles */}
          <text className={s.roadName} dy="-8">
            <textPath href="#ms-ring" startOffset="62%">Ring Road</textPath>
          </text>
          <text className={s.roadName} dy="-6">
            <textPath href="#ms-market" startOffset="70%">Market Street</textPath>
          </text>
          <text className={s.roadName} dy="-6">
            <textPath href="#ms-station" startOffset="74%">Station Road</textPath>
          </text>
          <text x="560" y="250" className={s.district}>Market District</text>
          <text x="232" y="58" className={s.district}>North Hills</text>
          <text x="556" y="130" className={s.district}>Old Town</text>
          <text x="680" y="452" className={s.waterName}>River</text>

          {/* Search radius and the ripple as the request goes out */}
          {t >= T.sent && <circle cx={YOU.x} cy={YOU.y} r={RADIUS} className={s.radius} />}
          {!reduced && t >= T.sent && t < T.pins[2] + 700 && (
            <circle key={`ripple-${Math.floor(t / LOOP)}`} cx={YOU.x} cy={YOU.y} r={RADIUS} className={s.ripple} />
          )}
        </svg>

        {/* Radius label on the circle's edge */}
        {t >= T.sent && (
          <span className={s.radiusLabel} style={{ left: px(YOU.x), top: py(YOU.y + RADIUS) }}>
            10 km
          </span>
        )}

        {/* Shops out of range: plain grey pins that never light up */}
        {FAR.map((f, i) => (
          <span key={i} className={s.farPin} style={{ left: px(f.x), top: py(f.y) }} aria-hidden="true" />
        ))}

        {/* Shops in range: a teardrop pin, replaced by a price bubble when they bid */}
        {SHOPS.map((shop, i) => {
          const lit = i < notified;
          const bid = i < bids;
          const isLowest = lowestShown && shop === LOWEST;
          return (
            <div key={shop.id} className={s.anchor} style={{ left: px(shop.x), top: py(shop.y) }}>
              <AnimatePresence mode="popLayout" initial={false}>
                {!bid ? (
                  <motion.span
                    key="pin"
                    className={`${s.pin} ${lit ? s.pinLit : ""}`}
                    initial={false}
                    animate={lit && !reduced ? { y: [0, -10, 0] } : { y: 0 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ duration: 0.4 }}
                  >
                    <svg viewBox="0 0 28 36" aria-hidden="true">
                      <path d="M14 35C14 35 2 22 2 13.5a12 12 0 0 1 24 0C26 22 14 35 14 35Z" />
                    </svg>
                    <span className={s.pinText}>{shop.initials}</span>
                  </motion.span>
                ) : (
                  <motion.span
                    key="bubble"
                    className={`${s.bubble} ${isLowest ? s.bubbleLowest : ""}`}
                    initial={{ opacity: 0, scale: 0.7, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 380, damping: 24 }}
                  >
                    {shop.agent && <span className={s.agentTag}>Agent</span>}
                    <span className="figure">{usd(shop.price)}</span>
                  </motion.span>
                )}
              </AnimatePresence>
              {bid && (
                <span className={s.bubbleMeta}>
                  {isLowest ? "Lowest" : shop.agent ? "Shop closed" : shop.away ?? shop.name}
                </span>
              )}
            </div>
          );
        })}

        {/* The buyer */}
        <div className={s.you} style={{ left: px(YOU.x), top: py(YOU.y) }}>
          {!reduced && <span className={s.youHalo} aria-hidden="true" />}
          <span className={s.youDot} />
        </div>

      </div>

        <span className={s.caption} aria-live="polite">
          {caption}
        </span>

        <span className={s.attribution}>Illustrative map</span>
      </div>

      {/* ------------------------------------------------ phone */}
      <div className={s.phoneSlot}>
        <div className={`${d.phone} ${d.phoneFull}`}>
          <div className={`${d.phoneScreen} ${rs.screen} ${s.screen}`}>
            <div className={d.statusBar}>
              <span>9:41</span>
              <span className={d.notch} />
              <span className={d.bars}>
                <i />
                <i />
                <i />
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {composing ? (
                <motion.div
                  key="compose"
                  className={rs.page}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.25 }}
                >
                  <div className={rs.appBar}>
                    <span className={rs.appTitle}>New request</span>
                  </div>

                  <label className={rs.fieldLabel}>What do you want?</label>
                  <div className={rs.field}>
                    <Image className={rs.fieldThumb} src="/demo/products/iphone-8-plus.jpg" alt="" width={64} height={64} />
                    <span className={typed ? rs.fieldText : rs.fieldPlaceholder}>
                      {typed ? QUERY.slice(0, typed) : "Item, model, size"}
                      {typed < QUERY.length && <i className={rs.caret} />}
                    </span>
                  </div>

                  <div className={rs.formRow}>
                    <div>
                      <label className={rs.fieldLabel}>Budget</label>
                      <div className={`${rs.field} ${rs.fieldSmall}`}>
                        <span className={rs.fieldText}>$160</span>
                      </div>
                    </div>
                    <div>
                      <label className={rs.fieldLabel}>Within</label>
                      <div className={`${rs.field} ${rs.fieldSmall}`}>
                        <span className={rs.fieldText}>10 km</span>
                      </div>
                    </div>
                  </div>

                  <div className={s.spacer} />
                  <div className={s.foot}>
                    <span className={`${rs.primary} ${typed < QUERY.length ? rs.primaryOff : ""}`}>
                      Post request
                      <Tap at={T.tapPost} t={t} />
                    </span>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="live"
                  className={rs.page}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <div className={rs.appBar}>
                    <span className={rs.appTitle}>Your request</span>
                    <span className={s.liveTag}>Live</span>
                  </div>

                  <div className={rs.request}>
                    <Image className={rs.requestThumb} src="/demo/products/iphone-8-plus.jpg" alt="" width={88} height={88} />
                    <div>
                      <div className={rs.requestTitle}>{QUERY}</div>
                      <div className={rs.requestMeta}>
                        <span>Budget $160</span>
                        <span>Within 10 km</span>
                      </div>
                    </div>
                  </div>

                  {/* Progress: a real sequence, so a checklist */}
                  <ul className={s.progress}>
                    <li>
                      <Check on />
                      Request posted
                    </li>
                    <li className={notified ? undefined : s.pending}>
                      <Check on={notified >= NEARBY} />
                      {notified >= NEARBY ? "Sent to shops nearby" : "Sending to shops nearby"}
                    </li>
                    <li className={bids ? undefined : s.pending}>
                      <Check on={bids > 0} />
                      {bids ? "Shops are bidding" : "Waiting for bids"}
                    </li>
                  </ul>

                  <div className={s.tally}>
                    <div>
                      <span className={s.tallyLabel}>Offers</span>
                      <span className={`${s.tallyValue} figure`}>{bids}</span>
                    </div>
                    <div>
                      <span className={s.tallyLabel}>Lowest so far</span>
                      <span className={`${s.tallyValue} figure`}>{bids ? usd(lowestSoFar) : "–"}</span>
                    </div>
                  </div>

                  <div className={s.spacer} />
                  <div className={s.foot}>
                    <span className={`${rs.primary} ${lowestShown ? "" : rs.primaryOff}`}>Compare offers</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
