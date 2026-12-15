import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "../site-header";
import SiteFooter from "../site-footer";
import Chapters, { type Chapter } from "./chapters";
import styles from "./why.module.css";

export const metadata: Metadata = {
  title: "Why Bidazk | Bidazk",
  description:
    "Bidazk is a reverse marketplace for physical goods with free merchant tools and escrow. Buyers ask, shops bid, escrow holds the money.",
};

/* Why Bidazk: what is broken about buying and selling today, and how Bidazk
   fixes it. One white page, a chapter list that tracks where you are, and
   one argument in order. */

const CHAPTERS: Chapter[] = [
  { id: "problem", label: "The problem" },
  { id: "how", label: "How it works" },
  { id: "wins", label: "What makes it different" },
  { id: "escrow", label: "Why escrow" },
  { id: "questions", label: "Questions" },
];

const problems = [
  {
    who: "Buyers",
    text: "Finding one specific phone means scrolling endlessly through shopping sites and messaging ten vendors, and paying first is a gamble: wrong item, fake, or nothing at all.",
  },
  {
    who: "Shops",
    text: "Their stock is invisible to a buyer two streets away. They miss every request that comes in after closing, and delivering first risks a fake transfer alert.",
  },
  {
    who: "Manufacturers",
    text: "They know what sold. They cannot see what people asked for and could not find, which is exactly what tells them what to make next.",
  },
];

const steps = [
  { who: "Buyer", text: "Posts what they want, a budget and how far they will travel." },
  { who: "Shops", text: "Those that have it in stock bid, by hand or through their Sales Agent while closed." },
  { who: "Escrow", text: "The buyer accepts a bid and pays. The money waits in escrow, not with the shop." },
  { who: "Delivered", text: "The buyer confirms and the shop is paid. A missed deadline refunds the buyer; a dispute goes to a referee." },
];

const compare = [
  { name: "Listing marketplaces", ex: "Jumia, Jiji", has: "Buyers", lacks: "You still search, and shops have no reason to keep stock accurate" },
  { name: "Merchant tools", ex: "Bumpa and similar", has: "Software for shops", lacks: "No buyers come with it" },
  { name: "Social commerce", ex: "Instagram, WhatsApp vendors", has: "Reach", lacks: "No escrow, no price competition" },
  { name: "Bidazk", ex: "", has: "Buyers, free shop tools and escrow in one loop", lacks: "", us: true },
];

const rules = [
  "The money can only go to that deal's buyer or that deal's seller.",
  "The shop is paid only when the buyer confirms, or when the inspection window closes with no complaint.",
  "Miss the delivery deadline, and the buyer is refunded without asking anyone.",
  "The referee can only split a disputed payment between those two people.",
];

const faqs = [
  {
    q: "How is this different from Jiji or Jumia?",
    a: "They make you search. Bidazk makes shops compete for you, and holds the money in escrow until the item arrives.",
  },
  {
    q: "Why would shops join before there are buyers?",
    a: "Because the tools are free and useful on day one: stock list, POS, receipts, a store link. The buyers are what they get on top.",
  },
  {
    q: "What stops a buyer lying that it never arrived?",
    a: "Once the shop marks it delivered, the refund path closes. The buyer can only dispute, inside a time limit, and a referee decides. A handover PIN comes next.",
  },
  {
    q: "What stops the referee taking the money?",
    a: "The referee can only split a disputed payment between that buyer and that shop. It can never send the money anywhere else.",
  },
];

export default function WhyBidazkPage() {
  return (
    <>
      <SiteHeader current="why" />
      <main>
        <header className={`${styles.inner} ${styles.hero}`}>
          <p className={styles.eyebrow}>Why Bidazk</p>
          <h1 className={styles.h1}>Buyers ask. Shops bid. Escrow holds the money.</h1>
          <p className={styles.lede}>
            Bidazk is a reverse marketplace for physical goods. Buyers say what
            they want, nearby shops bid to supply it, and the payment waits in
            escrow until the item arrives. Shops get free software
            that runs their counter, and that software is what brings them
            buyers.
          </p>
          <div className={styles.heroActions}>
            <Link className={styles.btnPrimary} href="/how-it-works">
              How escrow works
            </Link>
          </div>
        </header>

        <div className={`${styles.inner} ${styles.memo}`}>
          <Chapters chapters={CHAPTERS} />

          <div className={styles.text}>
            {/* ------------------------------------------------ problem */}
            <section id="problem" className={styles.chapter}>
              <h2 className={styles.h2}>Nobody trusts anybody, and nobody can see demand</h2>
              <dl className={styles.defs}>
                {problems.map((p) => (
                  <div key={p.who}>
                    <dt>{p.who}</dt>
                    <dd>{p.text}</dd>
                  </div>
                ))}
              </dl>
              <p className={styles.pull}>
                Buyers will not pay first. Shops will not deliver first. And
                demand is invisible until it has already gone somewhere else.
              </p>
            </section>

            {/* ------------------------------------------------ how */}
            <section id="how" className={styles.chapter}>
              <h2 className={styles.h2}>A marketplace turned the other way round</h2>
              <p className={styles.body}>
                Every marketplace you know is supply-first: shops list, you
                search. Bidazk is demand-first. A request goes to every shop
                that has the item and can reach the buyer, and they compete on
                price, distance and rating.
              </p>
              <ol className={styles.steps}>
                {steps.map((s) => (
                  <li key={s.who}>
                    <b>{s.who}</b>
                    <span>{s.text}</span>
                  </li>
                ))}
              </ol>
              <p className={styles.note}>
                The Sales Agent bids for a shop while it is closed, always
                inside the lowest price the shop set. It can never accept for
                the buyer or move money, and every bid records why it was made.
                It is a paid add-on; the shop tools are free.
              </p>
            </section>

            {/* ------------------------------------------------ wins */}
            <section id="wins" className={styles.chapter}>
              <h2 className={styles.h2}>The tool a shop needs is the thing that brings it buyers</h2>
              <p className={styles.body}>
                Small shops publish their stock nowhere. Bidazk gets it by
                giving away the tools they use every day. Each sale on the POS
                updates a live map of what is in stock, and where, so the next
                request is matched faster. More shops bring more buyers, more
                buyers bring more demand data, and the data is a product
                manufacturers and importers pay for.
              </p>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th>Has</th>
                      <th>Missing</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compare.map((c) => (
                      <tr key={c.name} className={c.us ? styles.rowUs : undefined}>
                        <td>
                          <strong>{c.name}</strong>
                          {c.ex && <span className={styles.ex}>{c.ex}</span>}
                        </td>
                        <td>{c.has}</td>
                        <td>{c.lacks || "Nothing on this list"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* ------------------------------------------------ escrow */}
            <section id="escrow" className={styles.chapter}>
              <h2 className={styles.h2}>Escrow ends the standoff</h2>
              <p className={styles.body}>
                The buyer will not pay first and the shop will not deliver
                first, so the money waits in between. It leaves the buyer when
                they accept a bid, and reaches the shop only when the deal is
                done. These rules hold for every order paid through Bidazk:
              </p>
              <ul className={styles.rules}>
                {rules.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>

            {/* ------------------------------------------------ questions */}
            <section id="questions" className={styles.chapter}>
              <h2 className={styles.h2}>What people usually ask</h2>
              <div className={styles.faqs}>
                {faqs.map((f) => (
                  <details key={f.q} className={styles.faq}>
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
              <p className={styles.note}>
                More answers, for buyers, shops and brands, are on the{" "}
                <Link href="/faq">questions page</Link>.
              </p>
            </section>
          </div>
        </div>

        <section className={`${styles.inner} ${styles.closer}`}>
          <h2 className={styles.h2}>Pay first without trusting first.</h2>
          <p className={styles.body}>
            Bidazk is launching soon.
          </p>
          <Link className={styles.btnPrimary} href="/how-it-works">
            How escrow works
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
