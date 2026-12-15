"use client";

/* "Your own store link": the customer's phone, behaving like a real one.
   They tap the message box, the keyboard slides up and keys light as the
   question is typed, send, ticks go sent → delivered → read, the shop is
   "typing…", the reply's link preview loads, a tap opens the store in the
   browser (slide in, progress bar, placeholders, then products), the page
   scrolls, and ordering the AirPods opens a "Pay into escrow" sheet.

   Generic chat styling, no messaging brand. Illustrative product screen. */

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { CATALOG } from "./catalog";
import { usd, useLoopClock } from "./use-loop-clock";
import d from "./devices.module.css";
import s from "./store-link-scene.module.css";

const QUESTION = "Good evening. Do you have AirPods Pro?";
const LOOP = 15500;
const T = {
  tapInput: 500,
  typeStart: 950,
  typeEnd: 950 + QUESTION.length * 45,
  send: 2850,
  delivered: 3300,
  read: 3800,
  typing: 4000,
  reply: 5200,
  previewImage: 5700,
  tapLink: 6700,
  browser: 7000,
  loaded: 7800,
  scrollStart: 8400,
  scrollEnd: 9900,
  tapOrder: 10600,
  sheet: 10900,
};

const STOCK = CATALOG.filter((i) => [1, 2, 5, 6, 7, 8].includes(i.id));
const AIRPODS = CATALOG.find((i) => i.id === 5)!;

const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

function Tap({ at, t, x = "50%", y = "50%" }: { at: number; t: number; x?: string; y?: string }) {
  return t >= at && t < at + 450 ? <span className={d.tap} style={{ left: x, top: y }} /> : null;
}

function Ticks({ t }: { t: number }) {
  const state = t >= T.read ? "read" : t >= T.delivered ? "delivered" : "sent";
  return (
    <span className={`${s.ticks} ${state === "read" ? s.ticksRead : ""}`} aria-hidden="true">
      <svg viewBox="0 0 18 12">
        <path d="M1 6.5 4.5 10 11 2" />
        {state !== "sent" && <path d="M7 10 7.4 10.4 14 2" />}
      </svg>
    </span>
  );
}

export default function StoreLinkScene() {
  const { ref, t, reduced } = useLoopClock(LOOP, T.reply + 700);

  const typing = t >= T.typeStart && t < T.send;
  const typed = Math.max(0, Math.min(QUESTION.length, Math.floor((t - T.typeStart) / 45)));
  const keyboardUp = t >= T.tapInput + 150 && t < T.send + 250;
  const sent = t >= T.send;
  const currentKey = typing && typed > 0 && typed <= QUESTION.length ? QUESTION[typed - 1].toLowerCase() : "";
  const shopTyping = t >= T.typing && t < T.reply;
  const inBrowser = t >= T.browser;
  const loaded = t >= T.loaded;
  const scroll = reduced
    ? 0
    : -150 * ease(Math.min(1, Math.max(0, (t - T.scrollStart) / (T.scrollEnd - T.scrollStart))));
  const progress = Math.min(1, Math.max(0, (t - T.browser) / (T.loaded - T.browser)));

  return (
    <div ref={ref} className={`${d.phone} ${d.phoneFull}`} aria-label="A shop shares its store link in a chat; the store opens">
      <div className={`${d.phoneScreen} ${s.screen}`}>
        <div className={d.statusBar}>
          <span>19:02</span>
          <span className={d.notch} />
          <span className={d.bars}>
            <i />
            <i />
            <i />
          </span>
        </div>

        {/* ------------------------------------------------ chat */}
        <div className={s.chat}>
          <div className={s.head}>
            <span className={s.back}>‹</span>
            <span className={s.avatar}>AG</span>
            <span className={s.who}>
              <b>Ade Gadgets</b>
              <small>{shopTyping ? "typing…" : "online"}</small>
            </span>
          </div>

          <div className={s.thread}>
            <span className={s.day}>Today</span>
            <AnimatePresence>
              {sent && (
                <motion.div
                  key="q"
                  className={`${s.bubble} ${s.me}`}
                  initial={{ opacity: 0, y: 14, scale: 0.92, originX: 1, originY: 1 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 380, damping: 26 }}
                >
                  {QUESTION}
                  <span className={s.meta}>
                    19:02 <Ticks t={t} />
                  </span>
                </motion.div>
              )}
              {shopTyping && (
                <motion.div
                  key="typing"
                  className={`${s.bubble} ${s.them} ${s.dots}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <span />
                  <span />
                  <span />
                </motion.div>
              )}
              {t >= T.reply && (
                <motion.div
                  key="a"
                  className={`${s.bubble} ${s.them}`}
                  initial={{ opacity: 0, y: 14, scale: 0.92, originX: 0, originY: 1 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 380, damping: 26 }}
                >
                  Yes! Everything I have is here, with prices 👇
                  <span className={`${s.link} ${t >= T.tapLink && t < T.browser ? s.linkPressed : ""}`}>
                    <span className={s.linkThumb}>
                      {t >= T.previewImage ? (
                        <Image src={AIRPODS.image} alt="" width={120} height={90} sizes="56px" />
                      ) : (
                        <span className={s.shimmer} />
                      )}
                    </span>
                    <span className={s.linkText}>
                      <b>Ade Gadgets · Computer Village</b>
                      <small>6 items in stock · Open now</small>
                      <small className={s.url}>store.bidazk.com/ade-gadgets</small>
                    </span>
                    <Tap at={T.tapLink} t={t} />
                  </span>
                  <span className={s.meta}>19:03</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Message box and keyboard */}
          <div className={s.composer}>
            <span className={`${s.input} ${keyboardUp ? s.inputFocus : ""}`}>
              {typed > 0 && !sent ? (
                <span className={s.inputText}>{QUESTION.slice(0, typed)}</span>
              ) : (
                <span className={s.placeholder}>Message</span>
              )}
              {keyboardUp && !sent && <span className={s.caret} />}
              <Tap at={T.tapInput} t={t} x="30%" />
            </span>
            <span className={`${s.send} ${typed > 0 && !sent ? s.sendReady : ""}`} aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M3 11.5 20.5 4 14 21l-2.6-7.4L3 11.5z" fill="currentColor" />
              </svg>
              <Tap at={T.send} t={t} />
            </span>
          </div>
          <motion.div
            className={s.keyboard}
            initial={false}
            animate={{ height: keyboardUp ? "auto" : 0 }}
            transition={{ type: "tween", duration: reduced ? 0 : 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            aria-hidden="true"
          >
            {KEY_ROWS.map((row) => (
              <div key={row} className={s.keyRow}>
                {row.split("").map((k) => (
                  <span key={k} className={`${s.key} ${currentKey === k ? s.keyDown : ""}`}>
                    {k}
                  </span>
                ))}
              </div>
            ))}
            <div className={s.keyRow}>
              <span className={`${s.key} ${s.keyWide}`}>123</span>
              <span className={`${s.key} ${s.space} ${currentKey === " " ? s.keyDown : ""}`}>space</span>
              <span className={`${s.key} ${s.keyWide}`}>return</span>
            </div>
          </motion.div>
        </div>

        {/* ------------------------------------------------ browser */}
        <motion.div
          className={s.browser}
          initial={false}
          animate={{ x: inBrowser ? "0%" : "102%" }}
          transition={{ type: "tween", duration: reduced ? 0 : 0.35, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <div className={s.urlBar}>
            <span>🔒 store.bidazk.com/ade-gadgets</span>
            <span className={s.progress} style={{ transform: `scaleX(${progress})`, opacity: loaded ? 0 : 1 }} />
          </div>
          <div className={s.page}>
            {/* Blank while the bar runs, like a real browser; then the whole
                page appears at once. */}
            {loaded && (
              <motion.div
                className={s.pageScroll}
                style={{ y: scroll }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: reduced ? 0 : 0.2 }}
              >
                <div className={s.storeHead}>
                  <span className={s.storeLogo}>AG</span>
                  <span>
                    <b>Ade Gadgets</b>
                    <small>Open now · Computer Village, Ikeja</small>
                  </span>
                </div>
                <div className={s.grid}>
                  {STOCK.map((i) => (
                    <div key={i.id} className={s.item}>
                      <Image src={i.image} alt="" width={200} height={150} sizes="110px" className={s.itemImg} />
                      <span className={s.itemName}>{i.name}</span>
                      <span className={s.itemRow}>
                        <b>{usd(i.usd)}</b>
                        <span className={`${s.order} ${i.id === 5 && t >= T.tapOrder ? s.orderDown : ""}`}>
                          Order
                          {i.id === 5 && <Tap at={T.tapOrder} t={t} />}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Pay into escrow sheet */}
          <AnimatePresence>
            {t >= T.sheet && (
              <>
                <motion.span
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
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                >
                  <span className={s.grabber} />
                  <div className={s.sheetItem}>
                    <Image src={AIRPODS.image} alt="" width={96} height={96} sizes="44px" className={s.sheetImg} />
                    <span>
                      <b>AirPods Pro</b>
                      <small>Ade Gadgets · delivers today</small>
                    </span>
                    <b className={s.sheetPrice}>{usd(AIRPODS.usd)}</b>
                  </div>
                  <span className={s.payBtn}>Pay into escrow</span>
                  <span className={s.sheetNote}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1zm2 0h6V7a3 3 0 0 0-6 0v3z"
                        fill="currentColor"
                      />
                    </svg>
                    Ade Gadgets is paid only after you confirm delivery.
                  </span>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </motion.div>

        <span className={s.homeBar} />
      </div>
    </div>
  );
}
