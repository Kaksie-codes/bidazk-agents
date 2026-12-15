"use client";

/* The hero's three audiences under one fixed headline. The tabs rotate every
   few seconds, a lighter sweep across the green pill showing the timer. They
   pause while the visitor hovers or focuses them, so nobody loses a line
   mid-sentence, and stop for good once a tab is clicked.
   Buyers come first: that is where the live escrow is. Every button goes
   somewhere real. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import styles from "./hero-tabs.module.css";

const ROTATE_MS = 6500;

/* One small mark per audience, so people spot their tab at a glance. */
const ICONS = {
  buyers: "M7 8V7a5 5 0 0 1 10 0v1h2.2l-1 13H5.8l-1-13H7zm2 0h6V7a3 3 0 0 0-6 0v1z",
  shops: "M4 4h16l1.5 5a3 3 0 0 1-5.5 1.7A3 3 0 0 1 12 12a3 3 0 0 1-4-1.3A3 3 0 0 1 2.5 9L4 4zm1 9.5V20h5v-4h4v4h5v-6.5a5 5 0 0 1-3-.6 5 5 0 0 1-4 .9 5 5 0 0 1-4-.9 5 5 0 0 1-3 .6z",
  brands: "M4 20V10h3.5v10H4zm6.25 0V4h3.5v16h-3.5zM16.5 20v-7H20v7h-3.5z",
} as const;

const TABS = [
  {
    id: "buyers",
    label: "For buyers",
    line: "Post what you want once. Shops near you compete on price, and your money waits in escrow until the item arrives.",
    primary: { label: "Find a product", href: "/buyer" },
    secondary: { label: "How escrow works", href: "/how-it-works" },
    note: "Live demo. Ask by voice, photo or text. No sign-up.",
  },
  {
    id: "shops",
    label: "For shops",
    line: "Run your shop on free tools: stock list, POS and your own store link. Your stock brings buyers to you, and your agent bids while you sleep.",
    primary: { label: "Log in to your shop", href: "/login" },
    secondary: { label: "See the free tools", href: "/shops" },
    note: "Free for good. No monthly fee, no card.",
  },
  {
    id: "brands",
    label: "For brands",
    line: "See what buyers in every market ask for and cannot find, by area and by price. Real demand from real requests, not surveys.",
    primary: { label: "See the demand data", href: "/brands" },
    secondary: { label: "Why Bidazk", href: "/why-bidazk" },
    note: "Only ever aggregated and anonymised.",
  },
] as const;

export default function HeroTabs() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  /* Choosing a tab stops the rotation for the rest of the visit. Hover and
     keyboard focus only pause it: after a refresh the cursor is often
     already resting over the hero, and that alone must not end it. */
  const [held, setHeld] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const rotating = !held && !hovered && !focused && !reduced;

  useEffect(() => {
    if (!rotating) return;
    const t = setTimeout(() => setActive((i) => (i + 1) % TABS.length), ROTATE_MS);
    return () => clearTimeout(t);
  }, [active, rotating]);

  const tab = TABS[active];

  return (
    <div
      className={styles.wrap}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <LayoutGroup>
        <div className={styles.tabs} role="tablist" aria-label="Who Bidazk is for">
          {TABS.map((t, i) => {
            const on = i === active;
            return (
              <button
                key={t.id}
                id={`hero-tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="hero-tab-panel"
                className={`${styles.tab} ${on ? styles.tabOn : ""}`}
                onClick={() => {
                  setHeld(true);
                  setActive(i);
                }}
              >
                {on && (
                  <motion.span
                    layoutId="hero-tab-pill"
                    className={styles.pill}
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  >
                    {/* The timer: a lighter sweep across the active pill. */}
                    <span
                      key={`${active}-${rotating}`}
                      className={`${styles.sweep} ${rotating ? styles.sweepRun : ""}`}
                      style={{ animationDuration: `${ROTATE_MS}ms` }}
                      aria-hidden="true"
                    />
                  </motion.span>
                )}
                <span className={styles.tabLabel}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.tabIcon}>
                    <path d={ICONS[t.id]} fill="currentColor" fillRule="evenodd" />
                  </svg>
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <div id="hero-tab-panel" role="tabpanel" aria-labelledby={`hero-tab-${tab.id}`} className={styles.panel}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: reduced ? 0 : 0.28, ease: "easeOut" }}
          >
            <p className={styles.line}>{tab.line}</p>
            <div className={styles.actions}>
              <Link className={styles.primary} href={tab.primary.href}>
                {tab.primary.label}
              </Link>
              <Link className={styles.secondary} href={tab.secondary.href}>
                {tab.secondary.label}
              </Link>
            </div>
            <p className={styles.note}>{tab.note}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
