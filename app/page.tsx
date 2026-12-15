import Link from "next/link";
import styles from "./page.module.css";
import MarketScene from "./market-scene";
import HeroTabs from "./hero-tabs";
import FeatureMarquee from "./feature-marquee";
import PosScene from "./pos-scene";
import StoreLinkScene from "./store-link-scene";
import RestockScene from "./restock-scene";
import SidePops from "./side-pops";
import AgentSection from "./agent-section";
import AppCard from "./app-card";
import SiteFooter from "./site-footer";
import DemandBurst from "./demand-burst";
import Faq from "./faq-list";
import Logo from "./logo";
import RequestScene from "./request-scene";
import EscrowJourneyScene from "./escrow-journey-scene";
import SectionLabel from "./section-label";
import {
  Intro,
  Reveal,
  Stagger,
  StaggerItem,
} from "./motion";

const ICON = {
  wifiOff: "M2.3 3.7 3.7 2.3l18 18-1.4 1.4-6.2-6.2a3 3 0 0 0-4 .8L8.7 14.8a5 5 0 0 1 3-1.6L9.4 10.9a8 8 0 0 0-3.5 2.1L4.5 11.6a10 10 0 0 1 3.4-2.2L5.6 7.1A13 13 0 0 0 2.6 9L1.2 7.6a15 15 0 0 1 2.9-2L2.3 3.7zM12 18a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z",
  receipt: "M5 3h14v18l-2.3-1.4L14.3 21 12 19.6 9.7 21l-2.4-1.4L5 21V3zm3 5v2h8V8H8zm0 4v2h5v-2H8z",
  link: "M10.6 13.4a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.1 1.1 1.4 1.4 1.1-1.1a2 2 0 0 1 2.9 2.9l-3 3a2 2 0 0 1-2.9 0l-1.4 1.4zm2.8-2.8a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.1-1.1-1.4-1.4-1.1 1.1a2 2 0 0 1-2.9-2.9l3-3a2 2 0 0 1 2.9 0l1.4-1.4z",
  bag: "M7 8V7a5 5 0 0 1 10 0v1h2.2l-1 13H5.8l-1-13H7zm2 0h6V7a3 3 0 0 0-6 0v1z",
  bell: "M12 2a6 6 0 0 1 6 6v4.6l1.7 3.4H4.3L6 12.6V8a6 6 0 0 1 6-6zm-2.5 16h5a2.5 2.5 0 0 1-5 0z",
  chart: "M4 20V10h3.5v10H4zm6.25 0V4h3.5v16h-3.5zM16.5 20v-7H20v7h-3.5z",
  stock: "M12 2 3 6.5v11L12 22l9-4.5v-11L12 2zm0 2.2 6.4 3.2L12 10.6 5.6 7.4 12 4.2zM5 9l6 3v7.6l-6-3V9zm8 10.6V12l6-3v7.6l-6 3z",
  chat: "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2z",
  agent: "M12 2a2 2 0 0 1 1 3.7V7h4a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3h4V5.7A2 2 0 0 1 12 2zM9 11.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
};

/* Copy describes the full product. Anything that looks live is live: every
   board card opens that item in the working escrow demo. Testimonials are illustrative and must be
   replaced with real, permissioned quotes before launch. */

/* Audience labels that open each group. The chip carries the audience's
   icon on the same tint its panels use; the words stay in sentence case. */
const GROUP = {
  buyers: { tint: styles.tintGreen, viewBox: "0 0 24 24", d: ICON.bag },
  shops: {
    tint: styles.tintSky,
    viewBox: "0 0 64 64",
    d: "M10 6H54Q58 6 58 10V20A6.5 6.5 0 0 1 45 20A6.5 6.5 0 0 1 32 20A6.5 6.5 0 0 1 19 20A6.5 6.5 0 0 1 6 20V10Q6 6 10 6ZM9 30H14V58H9ZM50 30H55V58H50ZM14 44H50V50H14Z",
  },
  brands: { tint: styles.tintSand, viewBox: "0 0 24 24", d: ICON.chart },
};

function GroupLabel({ who, children }: { who: keyof typeof GROUP; children: string }) {
  const g = GROUP[who];
  return (
    <span className={styles.groupTag}>
      <span className={`${styles.groupIcon} ${g.tint}`} aria-hidden="true">
        <svg viewBox={g.viewBox}>
          <path d={g.d} fill="currentColor" fillRule="evenodd" />
        </svg>
      </span>
      {children}
    </span>
  );
}

/* Illustrated avatars, not photographs. These quotes are placeholders, and
   putting a real person's face on words they never said is not something to
   ship. Replace with real merchant photos, with permission, before launch. */
type Face = { skin: string; hair: string; cloth: string; bg: string };

function Avatar({ face }: { face: Face }) {
  return (
    <span className={styles.avatarWrap} style={{ background: face.bg }}>
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <ellipse cx="22" cy="43" rx="15.5" ry="13" fill={face.cloth} />
        <circle cx="22" cy="17" r="9.2" fill={face.skin} />
        <path
          d="M12.8 17.4c0-5.6 4.1-9.4 9.2-9.4s9.2 3.8 9.2 9.4c-1.6-3.1-4.1-4.6-9.2-4.6s-7.6 1.5-9.2 4.6z"
          fill={face.hair}
        />
      </svg>
    </span>
  );
}

const StoreIcon = () => (
  <svg className={styles.quoteLinkIcon} viewBox="0 0 16 16" aria-hidden="true">
    <path
      d="M2.5 6.5h11v6a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-6Zm0 0L4 2.5h8l1.5 4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

const quotes = [
  {
    name: "Tchetty Gadgets",
    store: "tchetty-gadgets.bidazk.com",
    meta: "Electronics · Ojota",
    text: "It bid $53 at midnight while my shop was locked, and in the morning it told me exactly why. I would have slept through that sale.",
    face: { skin: "#8d5524", hair: "#2b1a10", cloth: "#00844a", bg: "#eaf6ef" },
  },
  {
    name: "Mama Ify Provisions",
    store: "mama-ify.bidazk.com",
    meta: "Provisions · Ikeja",
    text: "Network cuts here nearly every day. I keep selling anyway, and when it comes back everything is already in the app. That is the part that convinced me.",
    face: { skin: "#6b4226", hair: "#1a1008", cloth: "#106c77", bg: "#ecfafb" },
  },
  {
    name: "Kunle Sports",
    store: "kunle-sports.bidazk.com",
    meta: "Footwear · Yaba",
    text: "Before, people would message asking if I have size 43 and I would go and check. Now the request comes with the size, the colour and the budget on it. I just say yes or no.",
    face: { skin: "#a0673a", hair: "#33200f", cloth: "#b45309", bg: "#fef3c7" },
  },
  {
    name: "Adaeze Fabrics",
    store: "adaeze-fabrics.bidazk.com",
    meta: "Fabric · Balogun",
    text: "I put my store link in my WhatsApp status and customers just browse it themselves. No more sending forty pictures one by one.",
    face: { skin: "#7a4a28", hair: "#241408", cloth: "#5b2fc9", bg: "#f3eefe" },
  },
  {
    name: "Bright Power Systems",
    store: "bright-power.bidazk.com",
    meta: "Generators · Ajah",
    text: "It showed me thirty-one people near me asked for a 3.5KVA last week and only four shops had one. I stocked six the next day and they went.",
    face: { skin: "#5f3a20", hair: "#160d06", cloth: "#046f3e", bg: "#eaf6ef" },
  },
  {
    name: "Zainab Phone Hub",
    store: "zainab-phones.bidazk.com",
    meta: "Phones · Computer Village",
    text: "The money sits in escrow, so nobody is arguing about who pays first. That alone removed the part of this job I hated.",
    face: { skin: "#8d5524", hair: "#1f1209", cloth: "#128692", bg: "#ecfafb" },
  },
  {
    name: "Little Steps Baby Store",
    store: "little-steps.bidazk.com",
    meta: "Baby · Ikorodu",
    text: "I was paying monthly for another app and barely using half of it. Here I pay nothing until something actually sells.",
    face: { skin: "#9a6238", hair: "#2b1a10", cloth: "#cc2f1c", bg: "#fef4f2" },
  },
  {
    name: "Emeka Cool Breeze",
    store: "emeka-cool-breeze.bidazk.com",
    meta: "Appliances · Surulere",
    text: "Every customer gets a receipt on WhatsApp before they leave the shop. People take you seriously when they see that.",
    face: { skin: "#6b4226", hair: "#180f07", cloth: "#00844a", bg: "#eaf6ef" },
  },
];

export default function Home() {
  return (
    <div className={styles.page}>
      {/* Fixed header: announce bar and nav both stay put */}
      <header className={styles.header}>
        <nav className={styles.nav}>
          <div className={`${styles.inner} ${styles.navInner}`}>
            <Link className={styles.brand} href="/" aria-label="Bidazk home">
              <Logo size={30} />
            </Link>
            <div className={styles.navLinks}>
              {/* Every link is a page, so the header highlights where you are
                  (site-header.tsx keeps the same list for inner pages). */}
              <Link className={styles.navLink} href="/how-it-works">For buyers</Link>
              <Link className={styles.navLink} href="/shops">For shops</Link>
              <Link className={styles.navLink} href="/brands">For brands</Link>
              <Link className={styles.navLink} href="/why-bidazk">Why Bidazk</Link>
              <Link className={styles.navLink} href="/faq">FAQ</Link>
            </div>
            <span className={styles.spacer} />
            <div className={styles.navActions}>
              <Link className={`${styles.btnGhost} ${styles.navShopBtn}`} href="/login">Log in to your shop</Link>
              <Link className={styles.btnPrimary} href="/buyer">Find a product</Link>
            </div>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className={`${styles.inner} ${styles.hero}`}>
          <Intro>
            <h1 className={styles.h1}>
              Buyers ask. <em>Shops bid.</em>
            </h1>
          </Intro>
          <Intro delay={0.12}>
            <HeroTabs />
          </Intro>
        </section>

        {/* Buyers ask, shops bid: the animated walkthrough, below the fold */}
        <section className={`${styles.inner} ${styles.sceneSection}`}>
          <MarketScene />
        </section>

        {/* Everything the platform does, in one moving strip */}
        <FeatureMarquee />

        {/* ================================================ FOR BUYERS */}
        <section className={`${styles.inner} ${styles.section}`} id="buyers">
          <Reveal className={styles.groupHead}>
            <GroupLabel who="buyers">For buyers</GroupLabel>
            <h2 className={styles.h2}>
              Ask once. <em>Pay safely.</em>
            </h2>
            <p className={`${styles.lede} ${styles.headSub}`}>
              No more scrolling endlessly through shopping sites for the right
              product. Tell shops what you want and let them compete on price.
              Your money waits in escrow until the item is in your hands.
            </p>
          </Reveal>

          <Stagger className={styles.panelGrid}>
            <StaggerItem className={`${styles.panel} ${styles.panelWide} ${styles.tintGreen}`}>
              <div>
                <h3 className={styles.h3}>Say it once, get real prices back</h3>
                <p className={styles.body}>
                  Describe the item, set a budget, choose how far you will
                  travel. Shops that actually have it in stock bid against each
                  other, and you pick on price, distance or rating.
                </p>
                <Link className={styles.panelLink} href="/how-it-works">How buying works →</Link>
              </div>
              <div className={styles.panelVisual}>
                <div className={styles.device}>
                  <RequestScene />
                </div>
              </div>
            </StaggerItem>

            <StaggerItem className={`${styles.panel} ${styles.panelWide} ${styles.tintSand}`}>
              <div>
                <h3 className={styles.h3}>Your money waits in escrow</h3>
                <p className={styles.body}>
                  When you accept a bid, you pay into escrow, not to the shop.
                  The shop is paid only after you confirm you got the item. Shop
                  misses the delivery deadline? You are refunded automatically.
                </p>
                <div className={styles.panelLinks}>
                  <Link className={styles.panelLink} href="/how-it-works">How escrow works →</Link>
                </div>
              </div>
              <div className={styles.panelVisual}>
                <div className={`${styles.device} ${styles.deviceFull}`}>
                  <EscrowJourneyScene />
                </div>
              </div>
            </StaggerItem>
          </Stagger>
        </section>

        {/* ================================================ FOR SHOPS */}
        <section className={`${styles.inner} ${styles.section} ${styles.joinNext}`} id="shops">
          <Reveal className={styles.groupHead}>
            <GroupLabel who="shops">For shops</GroupLabel>
            <h2 className={styles.h2}>
              Free tools that <em>bring you buyers.</em>
            </h2>
            <p className={`${styles.lede} ${styles.headSub}`}>
              Run your shop on Bidazk for free. Every sale keeps your stock up to
              date, and your stock is what brings matching requests to you.
            </p>
            <Link className={styles.panelLink} href="/shops">See all shop tools →</Link>
          </Reveal>

          <Stagger className={styles.panelGrid}>
            <StaggerItem className={`${styles.panel} ${styles.panelWide} ${styles.tintSky}`}>
              <div>
                <h3 className={styles.h3}>Keep selling when the network drops</h3>
                <p className={styles.body}>
                  Ring up sales, cash, transfer or card. No signal? Sales save
                  on the device and sync when data comes back, and your stock
                  updates itself.
                </p>
                <Link className={styles.panelLink} href="/shops#pos">Learn more →</Link>
              </div>
              <div className={styles.panelVisual}>
                <div className={`${styles.device} ${styles.deviceWide}`}>
                  <PosScene />
                </div>
              </div>
            </StaggerItem>

            <div className={`${styles.panelGrid} ${styles.panelGrid2}`}>
              <StaggerItem className={`${styles.panel} ${styles.tintBlush}`}>
                <div>
                  <h3 className={styles.h3}>Your own store link, free</h3>
                  <p className={styles.body}>
                    Everything you stock shows up on your own store page. Drop
                    the link in a chat, your bio or your signage.
                  </p>
                  <Link className={styles.panelLink} href="/shops#store-link">Learn more →</Link>
                </div>
                <div className={styles.panelVisual}>
                  <div className={`${styles.device} ${styles.deviceFull}`}>
                    <StoreLinkScene />
                  </div>
                </div>
              </StaggerItem>

              <StaggerItem className={`${styles.panel} ${styles.tintSand}`}>
                <div>
                  <h3 className={styles.h3}>Know what to stock before you buy it</h3>
                  <p className={styles.body}>
                    When people near you ask for something nobody has, you hear
                    about it first. Add it to your stock and your agent starts
                    bidding on those requests.
                  </p>
                  <Link className={styles.panelLink} href="/shops#restock-alerts">Learn more →</Link>
                </div>
                <div className={styles.panelVisual}>
                  <SidePops
                    items={[
                      { label: "Restock alerts", icon: ICON.bell },
                      { label: "Demand near you", icon: ICON.chart },
                      { label: "Agent bids for you", icon: ICON.agent },
                    ]}
                  />
                  <div className={styles.device}>
                    <RestockScene />
                  </div>
                </div>
              </StaggerItem>
            </div>
          </Stagger>
        </section>

        <AgentSection />

        {/* ================================================ FOR BRANDS */}
        <section className={styles.brands} id="brands">
          <div className={styles.inner}>
            <DemandBurst>
              <GroupLabel who="brands">For brands and importers</GroupLabel>
              <h2 className={styles.h2}>
                See what every market asks for <em>and cannot find.</em>
              </h2>
              <p className={`${styles.headSub} ${styles.brandSub}`}>
                Every request on Bidazk is demand with a budget attached. Most
                of it never shows up in anyone&apos;s sales figures, because the
                sale never happened. Manufacturers and importers can finally
                see it.
              </p>
              <Link className={`${styles.btnGhost} ${styles.brandsCta}`} href="/brands">
                See the demand data
              </Link>
            </DemandBurst>

          </div>
        </section>

        {/* Testimonials */}
        <section className={styles.brandBlock}>
          <div className={`${styles.inner} ${styles.narrow}`}>
            <h2 className={styles.h2}>From behind the counter</h2>
            <p style={{ marginTop: "0.75rem", opacity: 0.92 }}>
              Placeholder quotes and illustrated avatars. Real merchants, with
              their permission, before launch.
            </p>
          </div>
          <div className={styles.quoteMarquee}>
            <div className={styles.quoteTrack}>
              {[...quotes, ...quotes].map((q, i) => (
                <div className={styles.quote} key={`${q.name}-${i}`}>
                  <div className={styles.quoteWho}>
                    <Avatar face={q.face} />
                    <span>
                      <span className={styles.quoteName}>{q.name}</span>
                      <br />
                      <a
                        className={styles.quoteLink}
                        href={`https://${q.store}`}
                      >
                        <StoreIcon />
                        {q.store}
                      </a>
                    </span>
                  </div>
                  <p className={styles.quoteText}>&ldquo;{q.text}&rdquo;</p>
                  <div className={styles.quoteMeta}>{q.meta}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Amber band: the shops call to action */}
        <section className={styles.amberBand}>
          <div className={styles.inner}>
            <h2 className={styles.amberTitle}>Run a shop? Get your free store link.</h2>
            <p className={styles.amberSub}>
              Stock list, POS and your own store page to share on WhatsApp.
              Your stock brings buyers to you. Free for good.
            </p>
            <Link className={styles.amberBtn} href="/shops">
              See the free tools
            </Link>
          </div>
        </section>

        {/* FAQ */}
        <section className={`${styles.inner} ${styles.section} ${styles.band}`}>
          <div className={styles.narrow} style={{ marginBottom: "2.25rem" }}>
            <SectionLabel icon="question" tone="sky" block>Questions</SectionLabel>
            <h2 className={styles.h2}>The things people ask first</h2>
          </div>
          <Faq initialTopic="buyers" linkToAll />
        </section>

        {/* Closing card: the app is coming; the web works today */}
        <AppCard />
      </main>

      <SiteFooter />
    </div>
  );
}
