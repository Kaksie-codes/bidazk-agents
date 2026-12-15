"use client";

/* "Shops bid while they are closed": a mint panel like the shop panels
   above it, with the shop owner's phone showing what the agent did
   overnight. Entries arrive one by one and push older ones up, as a real
   chat does. Illustrative product screen. */

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLoopClock } from "./use-loop-clock";
import d from "./devices.module.css";
import s from "./agent-section.module.css";

const LOOP = 11500;
const STILL = 9000;

type Item =
  | { at: number; kind: "divider"; time: string; text: string }
  | { at: number; kind: "msg"; time: string; text: ReactNode; status?: { label: string; tone: "sent" | "skip" | "sale" } };

const LOG: Item[] = [
  { at: 300, kind: "divider", time: "9:00 pm", text: "Shop closed. Agent on." },
  {
    at: 1300,
    kind: "msg",
    time: "11:42 pm",
    text: (
      <>
        New request 3.1 km away: <b>Air Force 1, size 43, white.</b> Budget $55.
      </>
    ),
  },
  {
    at: 2400,
    kind: "msg",
    time: "11:42 pm",
    text: (
      <>
        I bid <b>$53</b>. Two shops are at $54 and $56, and your lowest is $50.
      </>
    ),
    status: { label: "Bid sent", tone: "sent" },
  },
  {
    at: 4300,
    kind: "msg",
    time: "2:10 am",
    text: (
      <>
        <b>Air Force 1, size 44</b>, budget $45. I didn&apos;t bid: that is under your $50.
      </>
    ),
    status: { label: "Skipped", tone: "skip" },
  },
  {
    at: 6300,
    kind: "msg",
    time: "7:55 am",
    text: (
      <>
        Tolu accepted your <b>$53</b> bid. The money is held in escrow until Tolu has the shoes.
      </>
    ),
    status: { label: "Sale", tone: "sale" },
  },
  { at: 7900, kind: "divider", time: "8:00 am", text: "Shop open. 1 sale waiting." },
];

const RULES = [
  { title: "Never below your lowest price", body: "You set it once per item. The agent can bid above it, never under." },
  { title: "Never accepts for the buyer", body: "Buyers choose. The agent only sends bids." },
  { title: "Never touches the money", body: "Payment waits in escrow until the buyer has the item." },
];

function AgentMark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M10 6H54Q58 6 58 10V20A6.5 6.5 0 0 1 45 20A6.5 6.5 0 0 1 32 20A6.5 6.5 0 0 1 19 20A6.5 6.5 0 0 1 6 20V10Q6 6 10 6ZM9 30H14V58H9ZM50 30H55V58H50ZM14 44H50V50H14Z"
      />
    </svg>
  );
}

/* Also used on /shops, so both pages show the same overnight log. */
export function AgentPhone() {
  const { ref, t } = useLoopClock(LOOP, STILL);
  const shown = LOG.filter((i) => t >= i.at);

  return (
    <div ref={ref} className={d.phone} aria-label="The agent's overnight log: one bid sent, one request skipped, one sale accepted">
      <div className={d.phoneScreen}>
        <div className={d.statusBar}>
          <span>8:01</span>
          <span className={d.notch} />
          <span className={d.bars}>
            <i />
            <i />
            <i />
          </span>
        </div>

        <div className={s.chatHead}>
          <span className={s.agentIcon}>
            <AgentMark />
          </span>
          <span className={s.who}>
            <b>Your agent</b>
            <small>Bidding for Kunle Sports, Yaba</small>
          </span>
        </div>

        <div className={s.log}>
          <AnimatePresence initial={false}>
            {shown.map((i) =>
              i.kind === "divider" ? (
                <motion.div
                  key={i.at}
                  layout
                  className={s.divider}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <b>{i.time}</b> {i.text}
                </motion.div>
              ) : (
                <motion.div
                  key={i.at}
                  layout
                  className={`${s.msg} ${i.status?.tone === "sale" ? s.msgSale : ""}`}
                  initial={{ opacity: 0, y: 14, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 28 }}
                >
                  <p>{i.text}</p>
                  <span className={s.msgFoot}>
                    {i.status && <span className={`${s.status} ${s[i.status.tone]}`}>{i.status.label}</span>}
                    <time>{i.time}</time>
                  </span>
                </motion.div>
              ),
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default function AgentSection() {
  return (
    <section className={s.section} id="agent" aria-labelledby="agent-title">
      <div className={s.inner}>
        <div className={s.panel}>
          <div className={s.copy}>
            <h2 id="agent-title" className={s.title}>
              Shops bid while they are closed
            </h2>
            <p className={s.lede}>
              Set the lowest price you will take for each item, once. When a
              request comes in after you lock up, your agent bids inside that
              price and tells you why it chose it.
            </p>

            <ul className={s.rules}>
              {RULES.map((r) => (
                <li key={r.title}>
                  <b>{r.title}</b>
                  <span>{r.body}</span>
                </li>
              ))}
            </ul>
            <p className={s.off}>You can switch the agent off at any time.</p>
          </div>

          <div className={s.visual}>
            <AgentPhone />
          </div>
        </div>
      </div>
    </section>
  );
}
