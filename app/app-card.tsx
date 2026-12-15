"use client";

/* "Coming soon" app card: store badges beside the back of a tilted phone.
   Ported from the Splenex marketing site's AppCard, in Bidazk colours: an
   ink card with a green glow, and the Bidazk mark on the phone's back.

   The motion is copied exactly. The card fades, un-blurs and rises 50px
   as it scrolls in. The phone carries the `float` keyframe on the same
   element as its tilt transform, so each 6s cycle the keyframe takes over
   the transform: the phone grows, swoops toward the bottom-right (the card
   clips it) and settles back. That swoop is intended. */

import Image from "next/image";
import { motion, type Variants } from "motion/react";
import s from "./app-card.module.css";

const EASE = [0.22, 1, 0.36, 1] as const;

/* Splenex's Reveal with distance 50: fade, un-blur, rise. The filter is
   cleared afterwards so nothing inside is stuck on a filtered layer. */
const REVEAL: Variants = {
  hidden: { opacity: 0, filter: "blur(10px)", y: 50 },
  shown: {
    opacity: 1,
    filter: "blur(0px)",
    y: 0,
    transition: { duration: 0.8, ease: EASE },
    transitionEnd: { filter: "none" },
  },
};

function Lens({ className }: { className: string }) {
  return (
    <span className={`${s.lens} ${className}`}>
      <span className={s.lensGlass}>
        <span className={s.lensElement} />
        <span className={s.lensGlint} />
        <span className={s.lensGlintSmall} />
      </span>
    </span>
  );
}

function PhoneBack() {
  return (
    <div className={s.phoneRim}>
      <div className={s.phoneGlass}>
        <div className={s.phoneSheen} />

        {/* Camera plateau: raised, same glass, soft edge */}
        <div className={s.plateau}>
          <Lens className={s.lensTopLeft} />
          <Lens className={s.lensBottomLeft} />
          <Lens className={s.lensRight} />
          <span className={s.flash} />
          <span className={s.lidar} />
          <span className={s.mic} />
        </div>

        {/* Bidazk mark */}
        <div className={s.markWrap}>
          <Image className={s.mark} src="/brand/mark-on-ink.svg" alt="" width={96} height={96} />
        </div>
        <p className={s.engraving}>bidazk</p>
      </div>
    </div>
  );
}

function StoreBadge({ store }: { store: "apple" | "google" }) {
  return (
    <span className={s.badge}>
      {store === "apple" ? (
        <svg viewBox="0 0 24 24" className={s.badgeIcon} aria-hidden="true">
          <path
            fill="#ffffff"
            d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.5 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.6-1-2.6-4.2zM13.9 5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className={s.badgeIcon} aria-hidden="true">
          <path d="M4 3l10 9-10 9c-.4-.2-.6-.6-.6-1.1V4.1c0-.5.2-.9.6-1.1z" fill="#2fd681" />
          <path d="M17.3 9L14 12l3.3 3 3.3-1.9c.9-.5.9-1.7 0-2.2z" fill="#fed402" />
          <path d="M4 3c.3-.2.8-.2 1.2 0L17.3 9 14 12z" fill="#5ab0ff" />
          <path d="M4 21c.3.2.8.2 1.2 0l12.1-6L14 12z" fill="#ff5d73" />
        </svg>
      )}
      <span className={s.badgeText}>
        <span className={s.badgeSmall}>Coming soon {store === "apple" ? "to the" : "on"}</span>
        <span className={s.badgeStore}>{store === "apple" ? "App Store" : "Google Play"}</span>
      </span>
    </span>
  );
}

export default function AppCard() {
  return (
    <section id="app" className={s.section}>
      <motion.div variants={REVEAL} initial="hidden" whileInView="shown" viewport={{ once: true, margin: "0px 0px -12% 0px" }}>
        <div className={s.card}>
          <div className={s.copy}>
            <p className={s.label}>Mobile app</p>
            <h2 className={s.title}>The Bidazk app is coming soon.</h2>
            <p className={s.body}>
              We are building it for iOS and Android now, for buyers and shops
              on the same account.
            </p>
            <div className={s.actions}>
              <div className={s.badges} aria-label="Coming soon to the App Store and Google Play">
                <StoreBadge store="apple" />
                <StoreBadge store="google" />
              </div>
            </div>
          </div>

          {/* Back of the phone, tilted, as the visual */}
          <div className={s.stage} aria-hidden="true">
            <span className={s.glow} />
            <div
              className={s.float}
              style={{ transform: "translate(-50%, -50%) scale(0.42) rotateY(-22deg) rotateX(8deg) rotateZ(-6deg)" }}
            >
              <PhoneBack />
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
