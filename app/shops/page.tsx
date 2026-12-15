import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "../site-header";
import SiteFooter from "../site-footer";
import AppCard from "../app-card";
import PosScene from "../pos-scene";
import StoreLinkScene from "../store-link-scene";
import RestockScene from "../restock-scene";
import { AgentPhone } from "../agent-section";
import how from "../how-it-works/how.module.css";
import s from "./shops.module.css";
import SectionLabel from "../section-label";

export const metadata: Metadata = {
  title: "For shops | Bidazk",
  description:
    "Free tools that run your shop and bring buyers to you: an offline POS, your own store link and restock alerts, plus a paid Sales Agent that bids while you are closed.",
};

/* The detail behind the landing page's shop cards. Each "Learn more" link
   lands on its section here. */

const NAV = [
  { href: "#pos", label: "Offline POS" },
  { href: "#store-link", label: "Store link" },
  { href: "#restock-alerts", label: "Restock alerts" },
  { href: "#agent", label: "Sales Agent" },
  { href: "#next", label: "Coming next" },
  { href: "#pricing", label: "What it costs" },
];

/* What we have planned beyond the four tools above, grouped by the job it
   does for a shop. Nothing here is built yet, and the page says so. */
const NEXT = [
  {
    group: "Sell in your chats",
    items: [
      {
        title: "Your Sales Agent in WhatsApp and Telegram",
        body: "The same agent answers your customers' messages from your stock, haggles inside your floor and closes the sale with an escrow payment link.",
      },
      { title: "Escrow payment links", body: "Selling on WhatsApp or Instagram? Send a link. The buyer pays into escrow and you deliver knowing the money is real." },
      { title: "Order on WhatsApp", body: "Customers pick items on your store link and send you one complete order with the total already worked out." },
      { title: "QR code for your counter", body: "Print your store link as a QR code for your shop front, flyers and packaging." },
    ],
  },
  {
    group: "Run the shop",
    items: [
      { title: "Bidazk app with alerts", body: "Your phone tells you the moment a bid wins, an order arrives or escrow releases your money." },
      { title: "Order board", body: "Every order moves from New to Packed to Delivered, with downloads for your books." },
      { title: "Customer list", body: "See each customer's past orders and how much they have spent, so you can sell to your regulars again." },
      { title: "Bulk upload, or we set it up", body: "Add your whole stock from a spreadsheet, or have our team photograph and list it for you." },
    ],
  },
  {
    group: "Grow your sales",
    items: [
      { title: "Coupons, influencer links and points", body: "Discount codes for a sale, links that pay creators a commission, and points that bring buyers back." },
      { title: "Verified shops and reviews", body: "A verified badge once we have checked your business, and reviews that only buyers with a completed escrow deal can leave." },
      { title: "Follow-ups on open offers", body: "When a buyer hasn't picked an offer yet, your agent sends a friendly reminder. It never lowers your price on its own." },
    ],
  },
];

function Steps({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ol className={s.steps}>
      {items.map((it, i) => (
        <li key={it.title}>
          <span className={s.stepN}>{i + 1}</span>
          <span>
            <b>{it.title}</b>
            <span className={s.stepBody}>{it.body}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/* A real photo filling the panel, with the product screen in front of it,
   as on merchant sites: the photo says who it is for, the screen says what
   it does. Photos are free Pexels stock (credits in public/shops/CREDITS.md);
   swap in our own merchants, with permission, before launch.

   fit: "wide" for the tablet, "full" for a complete phone (kept off the
   bottom edge), "crop" for a phone cut off by the bottom edge, "none" when
   the child is an overlay card. */
export default function ShopsPage() {
  return (
    <>
      <SiteHeader current="shops" />
      <main>
        <section className={`${how.inner} ${how.hero}`}>
          <SectionLabel icon="shops" tone="sky" block>For shops</SectionLabel>
          <h1 className={how.h1}>
            Run your shop. <em>Bidazk brings the buyers.</em>
          </h1>
          <p className={how.lede}>
            Free tools for the counter, a store page you can share anywhere, and
            a heads-up when people near you want something you do not stock.
            Every sale you record tells Bidazk what you have, so matching
            requests come to you.
          </p>
          <nav className={s.nav} aria-label="On this page">
            {NAV.map((n) => (
              <a key={n.href} href={n.href}>
                {n.label}
              </a>
            ))}
          </nav>
        </section>

        {/* ------------------------------------------------ POS */}
        <section id="pos" className={`${how.inner} ${s.feature}`}>
          <div className={s.text}>
            <h2 className={how.h2}>An offline POS for the counter</h2>
            <p className={how.lede}>
              Sell from your phone or a tablet. Scan a barcode or tap an item,
              take cash, transfer or card, and send the receipt. When the network
              drops, nothing stops: sales are saved on the device and sync the
              moment your data comes back.
            </p>
            <Steps
              items={[
                { title: "Ring up the sale", body: "Scan or tap items. The total and change are worked out for you." },
                { title: "Record how they paid", body: "Cash, bank transfer or card. A receipt goes out by SMS." },
                { title: "Keep selling offline", body: "No network? Sales queue on the device and you keep serving customers." },
                { title: "Sync and stay in stock", body: "When data returns, everything uploads and your stock count updates itself." },
              ]}
            />
          </div>
          {/* The app alone, no photo: in Nigeria "POS" means the card machine,
              and a photo of one read as "Bidazk sells POS terminals". */}
          <div className={`${s.visual} ${s.sky}`}>
            <PosScene />
          </div>
        </section>

        {/* ------------------------------------------------ Store link */}
        <section id="store-link" className={`${how.inner} ${s.feature} ${s.flip}`}>
          <div className={s.text}>
            <h2 className={how.h2}>Your own store link, free</h2>
            <p className={how.lede}>
              Everything in your stock shows up on your own page at
              store.bidazk.com/your-shop, with photos and prices, and it updates
              itself as you sell. Drop the link in a chat, your bio or print it
              on your signage.
            </p>
            <Steps
              items={[
                { title: "Built from your stock", body: "No website to design. Add an item once and it appears on your page." },
                { title: "Share it anywhere", body: "Answer “do you have it?” with one link instead of forty pictures." },
                { title: "Customers order and pay into escrow", body: "Payment waits in escrow until they confirm they got the item, so you never fall for a fake transfer alert." },
              ]}
            />
            <p className={s.note}>
              See a real one: <Link href="/store/ita-tokunbo">Ita Tokunbo Store</Link>, built from its stock.
            </p>
          </div>
          {/* The chat phone alone: a photo of someone holding their own phone
              behind it read as two phones telling two different stories. */}
          <div className={`${s.visual} ${s.blush}`}>
            <StoreLinkScene />
          </div>
        </section>

        {/* ------------------------------------------------ Restock alerts */}
        <section id="restock-alerts" className={`${how.inner} ${s.feature}`}>
          <div className={s.text}>
            <h2 className={how.h2}>Restock alerts: know what to stock before you buy it</h2>
            <p className={how.lede}>
              Bidazk sees every request in your area, including the ones no shop
              could fill. When people near you keep asking for something you do
              not have, you get an alert with the numbers, before you spend money
              on stock.
            </p>
            <Steps
              items={[
                { title: "Built from unmet requests", body: "How many people within your radius asked for an item this week, and how many shops had it." },
                { title: "With the price people pay", body: "The median budget on those requests, so you know your margin before you buy." },
                { title: "Add it and start winning", body: "Add the item to your stock and your Sales Agent bids on the next matching requests." },
              ]}
            />
            <p className={s.note}>
              Alerts only ever use counts for your area. No buyer is ever named.
            </p>
          </div>
          {/* The alert phone alone, like the POS and store link above. */}
          <div className={`${s.visual} ${s.sand}`}>
            <RestockScene />
          </div>
        </section>

        {/* ------------------------------------------------ Sales Agent */}
        <section id="agent" className={`${how.inner} ${s.block}`}>
          <div className={`${s.feature} ${s.flip} ${s.featureTight}`}>
            <div className={s.text}>
              <h2 className={how.h2}>A Sales Agent that bids while you are closed</h2>
              <p className={how.lede}>
                Set your minimum price for an item once. When a matching request
                comes in, your agent places a bid inside that limit, at 2am with
                the shop locked if it has to, and tells you why it chose that
                number.
              </p>
            </div>
            {/* The agent's overnight log, the same one the home page shows. */}
            <div className={`${s.visual} ${s.mint}`}>
              <AgentPhone />
            </div>
          </div>
          <div className={s.rules}>
            <div>
              <b>Never below your floor</b>
              <span>It cannot bid under the minimum you set, ever.</span>
            </div>
            <div>
              <b>Only what you have</b>
              <span>It bids on items your stock says you have, inside your delivery radius.</span>
            </div>
            <div>
              <b>Never touches money</b>
              <span>It cannot accept for the buyer or move funds. Orders paid online always go through escrow.</span>
            </div>
            <div>
              <b>Always explained</b>
              <span>Every bid records its reason, and you can switch the agent off at any time.</span>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ Coming next */}
        <section id="next" className={`${how.inner} ${s.block}`}>
          <SectionLabel icon="planned" tone="sand">Planned</SectionLabel>
          <h2 className={how.h2}>Coming next for shops</h2>
          <p className={`${how.lede} ${s.narrow}`}>
            Today your Sales Agent works on Bidazk: it answers buyers&apos;
            requests with offers while you serve customers. Next, it works in
            your own chats. None of the items below is live yet.
          </p>
          <div className={s.nextGrid}>
            {NEXT.map((g) => (
              <div key={g.group} className={s.nextGroup}>
                <h3 className={s.nextGroupTitle}>{g.group}</h3>
                <ul>
                  {g.items.map((it) => (
                    <li key={it.title}>
                      <b>{it.title}</b>
                      <span>{it.body}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------ Pricing */}
        <section id="pricing" className={`${how.inner} ${s.block}`}>
          <h2 className={how.h2}>What it costs a shop</h2>
          {/* The price as the thing a shop knows best: a receipt, each tool a
              line at $0. The one bold element of the section. */}
          <div className={s.pricing}>
            <div>
            <figure className={s.receipt} aria-label="Monthly cost of the free Bidazk tools for a shop: total $0. The Sales Agent is a paid add-on.">
              <div className={s.receiptHead}>
                <b>Bidazk tools</b>
                <span>Your shop, every month</span>
              </div>
              <ul className={s.receiptLines}>
                {[
                  "Offline POS and SMS receipts",
                  "Stock list that counts itself",
                  "Your own store link",
                  "Restock alerts",
                ].map((tool) => (
                  <li key={tool}>
                    <span>{tool}</span>
                    <span className={s.receiptAmount}>$0.00</span>
                  </li>
                ))}
              </ul>
              <div className={s.receiptTotal}>
                <span>Total this month</span>
                <b>$0.00</b>
              </div>
              <p className={s.receiptFoot}>No card on file. Nothing to cancel.</p>
            </figure>
            {/* Below the torn edge, off the receipt: the one tool that is not free. */}
            <p className={s.receiptAddOn}>
              <b>Sales Agent</b> is a paid add-on. Pricing comes with launch.
            </p>
            </div>

            <div className={s.priceText}>
              <h3 className={how.h3}>So how does Bidazk make money?</h3>
              <p className={how.body}>
                Mostly from the Sales Agent, the paid add-on that bids on
                buyers&apos; requests for you. Then from a small fee on orders
                paid online through escrow, and from demand reports for brands
                and importers. Those reports only ever use counts for an area,
                never a buyer&apos;s name.
              </p>
              <p className={how.body}>
                The tools stay free because every shop that uses them makes the
                matching better for everyone. And a buyer who would rather come
                to your shop and pay at the counter can: that sale is all yours.
              </p>
              <h3 className={`${how.h3} ${s.priceSecond}`}>And the escrow?</h3>
              <p className={how.body}>
                Every order paid online goes into escrow. The money waits until
                the buyer confirms delivery, and a missed deadline refunds the
                buyer automatically.
              </p>
            </div>
          </div>
        </section>

        {/* Closing card: shop owners are the app's main users. */}
        <AppCard />
      </main>
      <SiteFooter />
    </>
  );
}
