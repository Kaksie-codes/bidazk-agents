import Link from "next/link";
import Logo from "./logo";
import s from "./site-footer.module.css";

/* The one footer, on every page: ink with amber accents, reference links only.
   Links into the home page use "/#…" so they work from inner pages too. */
export default function SiteFooter() {
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div className={s.grid}>
          <div className={s.col}>
            <Logo onDark size={32} />
            <p className={s.blurb}>
              The reverse marketplace for physical goods. Buyers ask, shops bid,
              escrow holds the money until it is delivered.
            </p>
          </div>
          <div className={s.col}>
            <h4>Buy</h4>
            <ul>
              <li><Link href="/#agent">How bidding works</Link></li>
              <li><Link href="/how-it-works">Escrow and disputes</Link></li>
              <li><Link href="/faq">All questions</Link></li>
            </ul>
          </div>
          <div className={s.col}>
            <h4>Sell</h4>
            <ul>
              <li><Link href="/shops">Shop tools</Link></li>
              <li><Link href="/shops#pos">Offline POS</Link></li>
            </ul>
          </div>
          <div className={s.col}>
            <h4>Brands</h4>
            <ul>
              <li><Link href="/brands">Demand data</Link></li>
              <li><Link href="/why-bidazk">Why Bidazk</Link></li>
            </ul>
          </div>
        </div>
        <div className={s.base}>
          <span>© 2026 Bidazk</span>
          <span className={s.spacer} />
          <span>Design preview. Copy and imagery not final.</span>
        </div>
      </div>
    </footer>
  );
}
