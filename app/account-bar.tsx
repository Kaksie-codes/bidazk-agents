import Link from "next/link";
import { logout } from "./login/actions";
import SiteHeader from "./site-header";
import { ResetDemoButton } from "./reset-demo-button";
import site from "./site.module.css";
import styles from "./account-bar.module.css";

/* App pages use the site's own header (same logo and links as the landing
   page), with the account's actions on the right instead of the demo buttons. */
export function AccountBar({ name, detail }: { name?: string; detail?: string }) {
  return (
    <SiteHeader
      actions={
        <>
          {!name && (
            <Link className={site.ctaGhost} href="/login">
              Log in to your shop
            </Link>
          )}
          {name && (
            <span className={styles.who}>
              <span className={styles.name}>{name}</span>
              {detail && <span className={styles.detail}>{detail}</span>}
            </span>
          )}
          {name && <ResetDemoButton />}
          {name && (
            <form action={logout}>
              <button type="submit" className={styles.logout}>
                Log out
              </button>
            </form>
          )}
        </>
      }
    />
  );
}
