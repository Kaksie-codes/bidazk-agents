import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "../site-header";
import SiteFooter from "../site-footer";
import styles from "./how.module.css";
import SectionLabel from "../section-label";

export const metadata: Metadata = {
  title: "How Bidazk escrow works | Bidazk",
  description:
    "Buyers ask, shops bid, escrow holds the money. Neither side has to trust the other, or us.",
};

const flow = [
  {
    n: "01",
    title: "Buyer posts what they want",
    body: "“iPhone 13, 128GB, clean, under $340, delivered within 3 days.” No browsing, no haggling in DMs.",
  },
  {
    n: "02",
    title: "Shops bid to supply it",
    body: "Nearby merchants, or their automated agents, compete on price, delivery time and rating. Bidding costs them nothing.",
  },
  {
    n: "03",
    title: "Buyer accepts a bid and pays into escrow",
    body: "The money leaves the buyer but does not reach the seller. It waits in escrow until the item arrives.",
  },
  {
    n: "04",
    title: "Delivery, then release",
    body: "The seller delivers and marks it. The buyer inspects. Confirm, and the seller is paid instantly. The clock covers anyone who goes quiet.",
  },
];

const protections = [
  {
    who: "Seller never delivers",
    what: "After the delivery deadline, the buyer gets a full refund. Anyone can trigger it, so it never depends on the seller cooperating.",
    side: "Buyer protected",
  },
  {
    who: "Seller runs out of stock",
    what: "The seller cancels and the buyer is refunded on the spot. No waiting, no support ticket.",
    side: "Buyer protected",
  },
  {
    who: "Wrong or damaged item",
    what: "The buyer disputes during inspection. The money freezes until the Bidazk referee splits it fairly, say 70% back for a cracked screen.",
    side: "Buyer protected",
  },
  {
    who: "Buyer receives it and goes silent",
    what: "When the inspection window closes with no dispute, the seller is paid automatically. A silent buyer cannot hold a seller's money hostage.",
    side: "Seller protected",
  },
  {
    who: "Buyer cancels while the rider is on the way",
    what: "Not possible. Before the deadline, only the seller can trigger a refund, so a delivery in progress is never pulled out from under them.",
    side: "Seller protected",
  },
  {
    who: "Buyer says “never delivered” after delivery",
    what: "Once the seller marks delivery, the refund path closes. The only route left is a dispute, which a human referee judges.",
    side: "Seller protected",
  },
];

const states = [
  { name: "Payment held", note: "Buyer paid. Seller must deliver before the deadline." },
  { name: "Buyer inspecting", note: "Seller marked delivery. Buyer confirms, disputes, or stays silent." },
  { name: "Disputed", note: "Money frozen. Only the referee can settle it." },
  { name: "Settled", note: "Seller paid, buyer refunded, or split. Final. Nothing can reopen it." },
];

const guarantees = [
  "Money can only ever go to that deal's buyer or that deal's seller. There is no function that sends it anywhere else.",
  "Every deal pays out exactly once. A settled deal rejects every action, so double payments are impossible.",
  "Money can never be stuck forever. Whichever side goes silent, the clock settles the deal.",
  "Only the buyer can confirm. Only the seller can mark delivery or cancel.",
  "The referee can only touch disputed deals, and can only split between that buyer and that seller.",
];

export default function HowItWorksPage() {
  return (
    <>
      <SiteHeader current="buyers" />
      <main>
        <section className={`${styles.inner} ${styles.hero}`}>
          <SectionLabel icon="route" block>How Bidazk works</SectionLabel>
          <h1 className={styles.h1}>
            Buyers fear paying first. Sellers fear delivering first.{" "}
            <em>Escrow ends the standoff.</em>
          </h1>
          <p className={styles.lede}>
            Bidazk is a reverse marketplace: instead of scrolling endlessly
            through shopping sites for the right product, buyers say what they
            want and shops bid to supply it. When a bid is accepted, the payment
            goes into escrow. The seller knows the money is real. The buyer
            knows it only moves when the item arrives.
          </p>
          <div className={styles.heroActions}>
            <a className={styles.btnPrimary} href="#rules">
              See the rules
            </a>
          </div>
        </section>

        <section className={`${styles.inner} ${styles.section}`}>
          <h2 className={styles.h2}>From request to paid, in four steps</h2>
          {/* A real sequence: numbered stops on one line, in one panel. */}
          <ol className={styles.flow}>
            {flow.map((f, i) => (
              <li key={f.n} className={styles.flowItem}>
                <span className={styles.flowN}>{i + 1}</span>
                <h3 className={styles.h3}>{f.title}</h3>
                <p className={styles.body}>{f.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.band}>
          <div className={`${styles.inner} ${styles.section}`}>
            <h2 className={styles.h2}>The life of one payment</h2>
            <p className={`${styles.body} ${styles.sectionLede}`}>
              Every deal is in exactly one of these states. Each arrow is a
              rule the escrow follows, not a promise made case by case.
            </p>

            {/* State diagram. Desktop places each piece on a grid; on phones
                it reads top to bottom in source order. */}
            <div className={styles.machine}>
              <div className={`${styles.state} ${styles.sHeld}`}>
                <strong>{states[0].name}</strong>
                <span>{states[0].note}</span>
              </div>
              <div className={`${styles.edge} ${styles.eDeliver}`}>
                <span>Seller marks delivery</span>
                <i className={styles.arrowRight} aria-hidden="true" />
              </div>
              <div className={`${styles.state} ${styles.sInspect}`}>
                <strong>{states[1].name}</strong>
                <span>{states[1].note}</span>
              </div>
              <div className={`${styles.edge} ${styles.eConfirm}`}>
                <span>Buyer confirms, or the window closes</span>
                <i className={styles.arrowRight} aria-hidden="true" />
              </div>
              <div className={`${styles.edge} ${styles.edgeDown} ${styles.eDispute}`}>
                <i className={styles.arrowDown} aria-hidden="true" />
                <span>Buyer disputes</span>
              </div>
              <div className={`${styles.state} ${styles.sDisputed}`}>
                <strong>{states[2].name}</strong>
                <span>{states[2].note}</span>
              </div>
              <div className={`${styles.edge} ${styles.eSplit}`}>
                <span>Referee splits</span>
                <i className={styles.arrowRight} aria-hidden="true" />
              </div>
              <div className={`${styles.state} ${styles.sSettled}`}>
                <strong>{states[3].name}</strong>
                <span>{states[3].note}</span>
              </div>
            </div>
            <p className={styles.machineNote}>
              Two shortcuts also end in Settled, both refunding the buyer: the
              seller cancels, or the delivery deadline passes.
            </p>
          </div>
        </section>

        <section id="rules" className={`${styles.inner} ${styles.section}`}>
          <h2 className={styles.h2}>What happens when something goes wrong</h2>
          <p className={`${styles.body} ${styles.sectionLede}`}>
            Escrow is only as good as its edge cases. These are the ones that
            break trust when strangers trade online, and how each one ends.
          </p>
          <div className={styles.sides}>
            <div className={`${styles.sidePanel} ${styles.tintGreen}`}>
              <SectionLabel icon="buyers" block>When the buyer needs protecting</SectionLabel>
              <ul className={styles.caseList}>
                {protections.filter((p) => p.side.startsWith("Buyer")).map((p) => (
                  <li key={p.who}>
                    <h3 className={styles.caseTitle}>{p.who}</h3>
                    <p className={styles.body}>{p.what}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${styles.sidePanel} ${styles.tintSky}`}>
              <SectionLabel icon="shops" tone="sky" block>When the seller needs protecting</SectionLabel>
              <ul className={styles.caseList}>
                {protections.filter((p) => p.side.startsWith("Seller")).map((p) => (
                  <li key={p.who}>
                    <h3 className={styles.caseTitle}>{p.who}</h3>
                    <p className={styles.body}>{p.what}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className={styles.inverse}>
          <div className={`${styles.inner} ${styles.section}`}>
            <h2 className={styles.h2}>The rules every payment follows</h2>
            <p className={`${styles.bodyInverse} ${styles.sectionLede}`}>
              Escrow is only worth trusting if its rules never bend for one
              side. These hold for every deal, from a $5 phone case to a
              generator.
            </p>
            <ul className={styles.guarantees}>
              {guarantees.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className={`${styles.inner} ${styles.section}`}>
          <h2 className={styles.h2}>Coming next</h2>
          <div className={`${styles.road} ${styles.tintSand}`}>
            <SectionLabel icon="planned" tone="sand" block>Planned</SectionLabel>
            <ul>
              <li>Delivery PIN: the rider collects a code at handover as proof of delivery</li>
              <li>Escrow payment links, so a sale agreed in a WhatsApp or Instagram chat is paid into escrow too</li>
              <li>A “Pay with Bidazk escrow” button any online shop can add to its own website</li>
              <li>Buyers abroad paying for goods for family at home, held in escrow until delivery is confirmed</li>
              <li>Verified shops, and reviews only buyers with a completed escrow deal can leave</li>
              <li>Requests posted by AI shopping assistants on a person&apos;s behalf, with shops bidding as usual</li>
            </ul>
          </div>
        </section>

        <section className={`${styles.inner} ${styles.closer}`}>
          <h2 className={styles.h2}>Pay first without trusting first</h2>
          <p className={styles.body}>
            Bidazk is launching soon.
          </p>
          <Link className={styles.btnPrimary} href="/why-bidazk">
            Why Bidazk
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
