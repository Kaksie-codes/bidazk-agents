"use client";

/* "Say it once, get real prices back": the buyer app on a phone. The buyer
   types a request and posts it, nearby shops bid, the offers sort by price,
   and the buyer accepts the best one into escrow through a bottom sheet.
   The visitor can tap Accept themselves once the offers are in.

   Illustrative: the shops are invented and shown as monograms (real shops'
   logos would imply they use Bidazk). */

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useLoopClock } from "./use-loop-clock";
import d from "./devices.module.css";
import s from "./request-scene.module.css";

const QUERY = "iPhone 8 Plus, 64GB";
const TYPE_MS = 70;

const T = {
  typeStart: 500,
  tapPost: 2500,
  finding: 2800,
  offers: [4400, 5300, 6200],
  tapAccept: 8000,
  sheet: 8300,
  tapPay: 9900,
  held: 10200,
};
const LOOP = 14000;
/* Reduced motion: one frame that tells the story, the money held. */
const STILL = 11500;

type Offer = {
  shop: string;
  initials: string;
  tint: string;
  rating: string;
  km: string;
  stock: string;
  price: number;
};

/* Arrival order. A real feed is not sorted by price; the list sorts itself. */
const ARRIVALS: Offer[] = [
  { shop: "Phone Palace", initials: "PP", tint: "var(--tint-sky)", rating: "4.6", km: "4.1 km", stock: "In stock", price: 152 },
  { shop: "Ade Gadgets", initials: "AG", tint: "var(--tint-sand)", rating: "4.8", km: "2.4 km", stock: "Pickup today", price: 150 },
  { shop: "Bimbo Stores", initials: "BS", tint: "var(--tint-blush)", rating: "4.5", km: "8.2 km", stock: "In stock", price: 155 },
];
const BEST = ARRIVALS[1];

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

function Tap({ at, t }: { at: number; t: number }) {
  return t >= at && t < at + 450 ? <span className={d.tap} style={{ left: "50%", top: "50%" }} /> : null;
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function RequestScene() {
  const { ref, t, reduced, seek } = useLoopClock(LOOP, STILL);

  const typed = Math.max(0, Math.min(QUERY.length, Math.floor((t - T.typeStart) / TYPE_MS)));
  const composing = t < T.finding;
  const arrived = T.offers.filter((at) => t >= at).length;
  const offers = ARRIVALS.slice(0, arrived).sort((a, b) => a.price - b.price);
  const allIn = arrived === ARRIVALS.length;
  const sheetOpen = t >= T.sheet;
  const held = t >= T.held;

  /* The visitor accepts the best offer themselves. */
  function accept() {
    if (!reduced && allIn && !sheetOpen) seek(T.sheet - 100);
  }

  return (
    <div ref={ref} className={d.phone} aria-label="A buyer posts a request, shops bid, and the buyer accepts the best offer into escrow">
      <div className={`${d.phoneScreen} ${s.screen}`}>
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
            /* ---------------------------------------------- compose */
            <motion.div
              key="compose"
              className={s.page}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
            >
              <div className={s.appBar}>
                <span className={s.back}>
                  <Chevron />
                </span>
                <span className={s.appTitle}>New request</span>
              </div>

              <label className={s.fieldLabel}>What do you want?</label>
              <div className={s.field}>
                <Image className={s.fieldThumb} src="/demo/products/iphone-8-plus.jpg" alt="" width={64} height={64} />
                <span className={typed ? s.fieldText : s.fieldPlaceholder}>
                  {typed ? QUERY.slice(0, typed) : "Item, model, size"}
                  {t >= T.typeStart - 300 && typed < QUERY.length && <i className={s.caret} />}
                </span>
              </div>

              <div className={s.formRow}>
                <div>
                  <label className={s.fieldLabel}>Budget</label>
                  <div className={`${s.field} ${s.fieldSmall}`}>
                    <span className={s.fieldText}>$160</span>
                  </div>
                </div>
                <div>
                  <label className={s.fieldLabel}>Near</label>
                  <div className={`${s.field} ${s.fieldSmall}`}>
                    <span className={s.fieldText}>Ikeja</span>
                  </div>
                </div>
              </div>

              <label className={s.fieldLabel}>How far will you go?</label>
              <div className={s.radius}>
                {["2 km", "5 km", "10 km", "Any"].map((r) => (
                  <span key={r} className={r === "10 km" ? s.radiusOn : undefined}>
                    {r}
                  </span>
                ))}
              </div>

              <span className={`${s.primary} ${typed < QUERY.length ? s.primaryOff : ""}`}>
                Post request
                <Tap at={T.tapPost} t={t} />
              </span>
            </motion.div>
          ) : (
            /* ---------------------------------------------- offers */
            <motion.div
              key="offers"
              className={s.page}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <div className={s.appBar}>
                <span className={s.back}>
                  <Chevron />
                </span>
                <span className={s.appTitle}>Your request</span>
              </div>

              <div className={s.request}>
                <Image className={s.requestThumb} src="/demo/products/iphone-8-plus.jpg" alt="" width={88} height={88} />
                <div>
                  <div className={s.requestTitle}>{QUERY}</div>
                  <div className={s.requestMeta}>
                    <span>Budget $160</span>
                    <span>Within 10 km of Ikeja</span>
                  </div>
                </div>
              </div>

              {arrived === 0 ? (
                <div className={s.finding}>
                  <div className={s.findingTitle}>Asking shops near Ikeja</div>
                  <span className={s.findingTrack}>
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: reduced ? 0 : 1.5, ease: "easeInOut" }}
                    />
                  </span>
                  <div className={s.findingNote}>14 shops stock this model</div>
                </div>
              ) : (
                <>
                  <div className={s.listHead}>
                    <span className={s.listCount}>
                      {arrived} offer{arrived === 1 ? "" : "s"}
                    </span>
                    <span className={s.sort}>
                      Lowest price
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </div>

                  <ul className={s.offers}>
                    <AnimatePresence initial={false}>
                      {offers.map((o) => {
                        const isBest = allIn && o === BEST;
                        const fresh = t - T.offers[ARRIVALS.indexOf(o)] < 1400;
                        return (
                          <motion.li
                            key={o.shop}
                            layout
                            className={`${s.offer} ${isBest ? s.offerBest : ""}`}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ type: "spring", stiffness: 300, damping: 28 }}
                          >
                            <span className={s.mono} style={{ background: o.tint }}>
                              {o.initials}
                            </span>
                            <div className={s.offerMain}>
                              <div className={s.offerTop}>
                                <span className={s.offerShop}>
                                  {o.shop}
                                  {fresh && <span className={s.newDot} aria-label="New offer" />}
                                </span>
                                <span className={`${s.offerPrice} money`}>{usd(o.price)}</span>
                              </div>
                              <div className={s.offerMeta}>
                                <span className={s.star}>★ {o.rating}</span>
                                <span>{o.km}</span>
                                <span>{o.stock}</span>
                              </div>
                            </div>
                            {isBest && (
                              <motion.button
                                type="button"
                                className={s.accept}
                                onClick={accept}
                                tabIndex={sheetOpen ? -1 : 0}
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 32 }}
                                transition={{ duration: 0.25 }}
                              >
                                Accept {usd(o.price)}
                                <Tap at={T.tapAccept} t={t} />
                              </motion.button>
                            )}
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ---------------------------------------------- escrow sheet */}
        <AnimatePresence>
          {sheetOpen && (
            <>
              <motion.div
                key="scrim"
                className={s.scrim}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
              <motion.div
                key="sheet"
                className={s.sheet}
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 320, damping: 34 }}
              >
                <span className={s.grabber} />
                {!held ? (
                  <>
                    <div className={s.sheetTitle}>Pay into escrow</div>
                    <dl className={s.summary}>
                      <div>
                        <dt>Item</dt>
                        <dd>{QUERY}</dd>
                      </div>
                      <div>
                        <dt>Shop</dt>
                        <dd>{BEST.shop}</dd>
                      </div>
                      <div>
                        <dt>Amount</dt>
                        <dd className="money">{usd(BEST.price)}</dd>
                      </div>
                    </dl>
                    <p className={s.sheetNote}>
                      {BEST.shop} is paid only when you confirm pickup. If they
                      miss the deadline, you get it all back.
                    </p>
                    <span className={s.primary}>
                      Pay {usd(BEST.price)}
                      <Tap at={T.tapPay} t={t} />
                    </span>
                  </>
                ) : (
                  <motion.div
                    className={s.held}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <span className={s.heldIcon} aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path
                          fill="currentColor"
                          fillRule="evenodd"
                          d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1Zm2 0h6V7a3 3 0 0 0-6 0v3Z"
                        />
                      </svg>
                    </span>
                    <div className={s.sheetTitle}>{usd(BEST.price)} held in escrow</div>
                    <p className={s.sheetNote}>
                      Collect the phone from {BEST.shop}, then confirm in the
                      app. That is when they get paid.
                    </p>
                    <div className={s.heldSteps}>
                      <span className={s.heldDone}>Paid</span>
                      <span>Pickup</span>
                      <span>Shop paid</span>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
