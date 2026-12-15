"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./dashboard.module.css";

const TABS = [
  { href: "/seller", label: "Overview", icon: "M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6v-9h-6v9zm0-16v5h6V4h-6z" },
  { href: "/seller/agent", label: "Sales agent", icon: "M12 2l2.2 6.3L20.5 10.5l-6.3 2.2L12 19l-2.2-6.3L3.5 10.5l6.3-2.2L12 2z" },
  { href: "/seller/orders", label: "Orders", icon: "M3 6h18v12H3V6zm2 2v8h14V8H5zm7 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM6 9h2v2H6V9zm10 4h2v2h-2v-2z" },
  { href: "/seller/stock", label: "Stock", icon: "M4 5h3v3H4V5zm5 .5h11v2H9v-2zM4 10.5h3v3H4v-3zm5 .5h11v2H9v-2zM4 16h3v3H4v-3zm5 .5h11v2H9v-2z" },
  { href: "/seller/add", label: "Add an item", icon: "M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4z" },
];

export function SellerNav() {
  const path = usePathname();
  return (
    <nav className={styles.nav} aria-label="Shop dashboard">
      {TABS.map((t) => {
        const on = t.href === "/seller" ? path === "/seller" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={`${styles.tab} ${on ? styles.tabOn : ""}`} aria-current={on ? "page" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={t.icon} fill="currentColor" />
            </svg>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
