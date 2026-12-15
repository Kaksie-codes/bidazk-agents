"use client";

/* FAQ with audience filters. One answer open at a time, answers slide open,
   and the open question is marked in brand green. Answers repeat what the
   Why Bidazk page already says; nothing here is a new claim. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import styles from "./faq-list.module.css";

type Topic = "buyers" | "shops" | "brands" | "escrow";

const TOPICS: { id: Topic | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "buyers", label: "Buyers" },
  { id: "shops", label: "Shops" },
  { id: "brands", label: "Brands" },
  { id: "escrow", label: "Escrow" },
];

const FAQS: { topic: Topic; q: string; a: string }[] = [
  {
    topic: "buyers",
    q: "Is Bidazk a marketplace like Jumia or Jiji?",
    a: "The other way round. There, shops list what they have and you scroll endlessly to find the right product. On Bidazk you post what you want once, and shops that have it come to you with prices.",
  },
  {
    topic: "buyers",
    q: "How is my money protected?",
    a: "Your payment goes into escrow the moment you accept a bid, not to the shop. The shop is paid only after you confirm you received the item. If the shop misses the delivery deadline, you are refunded automatically. If something is wrong, you dispute and a referee decides.",
  },
  {
    topic: "buyers",
    q: "Do I have to accept the cheapest bid?",
    a: "No. You see price, distance, delivery time and the shop's rating, and you pick whichever suits you. Cheapest is not always closest or fastest.",
  },
  {
    topic: "buyers",
    q: "Which areas do you cover?",
    a: "We launch city by city, starting with one and adding more as shops join. Shops inside the distance you set hear about your request first. Shops farther away can still bid, and each offer shows how far away the shop is, so you decide whether the trip is worth it.",
  },
  {
    topic: "buyers",
    q: "Is there a mobile app?",
    a: "Not yet. The iOS and Android app is coming soon, for buyers and shops on the same account. Until it launches, everything works on the web: post a request, compare offers, pay into escrow and confirm pickup. You can try that today in the live demo.",
  },
  {
    topic: "shops",
    q: "What does it cost a shop?",
    a: "Nothing. The stock list, the POS, receipts and your own store link are free, with no monthly fee and no card. The marketplace is what you get on top.",
  },
  {
    topic: "shops",
    q: "What is automated bidding, exactly?",
    a: "You set your minimum price once. When a request matches something in your stock, your agent bids inside that limit, even at 2am with the shop closed. It can never bid below your floor, never accept for the buyer and never move money, and you can switch it off at any time.",
  },
  {
    topic: "shops",
    q: "Does the agent work on WhatsApp or Telegram?",
    a: "Not yet. Today your Sales Agent works on Bidazk: it answers buyers' requests with offers, and when a buyer counters, it answers inside your floor. Next, the same agent will answer your own WhatsApp and Telegram customers from your stock and close the sale with an escrow payment link.",
  },
  {
    topic: "shops",
    q: "What stops a buyer lying that it never arrived?",
    a: "Once you mark the item delivered, the buyer's refund path closes. They can only dispute, inside a time limit, and a referee decides. Courier proof of delivery and a handover PIN come next.",
  },
  {
    topic: "shops",
    q: "What is coming next for shops?",
    a: "Your Sales Agent in WhatsApp and Telegram chats, escrow payment links for sales you agree in WhatsApp or Instagram chats, ordering on WhatsApp from your store link, a QR code for your counter, the Bidazk app with alerts, an order board and customer list, bulk upload, coupons and influencer links, and verified shops with reviews. None of it is live yet; the full list is on the For shops page.",
  },
  {
    topic: "brands",
    q: "What do brands and importers get?",
    a: "Anonymous, aggregated reports on what people asked for, at what budget, where, and whether any shop had it. Unmet demand is the signal sales figures never show, because the sale never happened.",
  },
  {
    topic: "brands",
    q: "Can a report be traced back to a person?",
    a: "No. Demand data is only ever shared aggregated and anonymised. A report says how many people near Ajah asked for a generator, never who.",
  },
  {
    topic: "escrow",
    q: "Where does my money wait?",
    a: "In escrow. It leaves you when you accept a bid, but the shop only receives it after you confirm you got the item, or after the inspection window closes with no complaint. If the shop misses its delivery deadline, you are refunded automatically.",
  },
  {
    topic: "escrow",
    q: "What happens if I get the wrong item?",
    a: "Dispute it during the inspection window. The money freezes and a referee decides, for example 70% back for a cracked screen.",
  },
  {
    topic: "escrow",
    q: "What stops the referee taking the money?",
    a: "The referee can only split a disputed payment between that buyer and that shop. It can never send the money anywhere else.",
  },
];

const TOPIC_LABEL: Record<Topic, string> = {
  buyers: "Buyers",
  shops: "Shops",
  brands: "Brands",
  escrow: "Escrow",
};

/* The question opened first. For buyers and "all" it is the escrow answer. */
function firstOf(t: Topic | "all") {
  return t === "all" || t === "buyers" ? FAQS[1] : FAQS.find((f) => f.topic === t);
}

/* `initialTopic` is "buyers" on the landing page (short list) and "all" on
   /faq. `linkToAll` adds the "See all questions" link back to /faq. */
export default function Faq({
  initialTopic = "buyers",
  readTopicFromUrl = false,
  linkToAll = false,
}: {
  initialTopic?: Topic | "all";
  /* Open on ?topic= from the address bar (the /faq page). */
  readTopicFromUrl?: boolean;
  linkToAll?: boolean;
}) {
  const reduced = useReducedMotion();
  const [topic, setTopic] = useState<Topic | "all">(initialTopic);
  const [open, setOpen] = useState<string | null>(firstOf(initialTopic)?.q ?? null);

  useEffect(() => {
    if (!readTopicFromUrl) return;
    const t = new URLSearchParams(window.location.search).get("topic");
    const valid = TOPICS.find((x) => x.id === t)?.id;
    if (!valid) return;
    /* Read once on arrival; afterwards the tabs are in charge. */
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTopic(valid);
    setOpen(firstOf(valid)?.q ?? null);
  }, [readTopicFromUrl]);

  const shown = topic === "all" ? FAQS : FAQS.filter((f) => f.topic === topic);

  function pick(t: Topic | "all") {
    setTopic(t);
    setOpen(firstOf(t)?.q ?? null);
  }

  return (
    <div className={styles.faq}>
      <LayoutGroup>
        <div className={styles.chips} role="group" aria-label="Filter questions">
          {TOPICS.map((t) => {
            const on = t.id === topic;
            const count = t.id === "all" ? FAQS.length : FAQS.filter((f) => f.topic === t.id).length;
            return (
              <button
                key={t.id}
                type="button"
                className={`${styles.chip} ${on ? styles.chipOn : ""}`}
                onClick={() => pick(t.id)}
                aria-pressed={on}
              >
                {on && (
                  <motion.span
                    layoutId="faq-chip"
                    className={styles.chipFill}
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
                <span className={styles.chipLabel}>
                  {t.label}
                  <span className={styles.chipCount}>{count}</span>
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <ul className={styles.list}>
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((f) => {
            const isOpen = open === f.q;
            const id = `faq-${FAQS.indexOf(f)}`;
            return (
              <motion.li
                key={f.q}
                layout={!reduced}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: reduced ? 0 : 0.22 }}
                className={`${styles.item} ${isOpen ? styles.itemOpen : ""}`}
              >
                <button
                  type="button"
                  className={styles.q}
                  aria-expanded={isOpen}
                  aria-controls={id}
                  onClick={() => setOpen(isOpen ? null : f.q)}
                >
                  <span className={styles.qText}>
                    {topic === "all" && <span className={styles.qTopic}>{TOPIC_LABEL[f.topic]}</span>}
                    {f.q}
                  </span>
                  <span className={styles.icon} aria-hidden="true">
                    <span />
                    <span />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={id}
                      key="a"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: reduced ? 0 : 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                      className={styles.aWrap}
                    >
                      <p className={styles.a}>{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      {linkToAll && (
        <p className={styles.allLink}>
          <Link href="/faq">See all {FAQS.length} questions →</Link>
        </p>
      )}

      <p className={styles.more}>
        Still have a question? Read{" "}
        <Link href="/how-it-works">how escrow works</Link>.
      </p>
    </div>
  );
}
