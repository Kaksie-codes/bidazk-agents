"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { logout } from "../login/actions";
import { ResetDemoButton } from "../reset-demo-button";
import styles from "./dashboard.module.css";

/* The round profile button at the top right; opens a small menu with who is
   logged in, Reset demo and Log out. Closes on outside click or Escape. */
export function ProfileMenu({ name, shop, market }: { name: string; shop: string; market: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={styles.profile} ref={box}>
      <button
        type="button"
        className={styles.avatar}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        onClick={() => setOpen((o) => !o)}
      >
        {name.charAt(0)}
      </button>
      {open && (
        <div className={styles.menu} role="menu">
          <div className={styles.menuWho}>
            <strong>{name}</strong>
            <span>
              {shop} · {market}
            </span>
          </div>
          <Link className={styles.menuItem} href="/" role="menuitem">
            View the Bidazk site
          </Link>
          <ResetDemoButton className={styles.menuItem} />
          <form action={logout}>
            <button type="submit" className={`${styles.menuItem} ${styles.menuLogout}`} role="menuitem">
              Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
