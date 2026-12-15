"use client";

/* The pitch's chapter list. On wide screens it stays beside the text as you
   read; on phones it is a scrollable row under the header. The chapter
   currently on screen is marked, so a long argument never loses its place. */

import { useEffect, useRef, useState } from "react";
import styles from "./why.module.css";

export type Chapter = { id: string; label: string };

export default function Chapters({ chapters }: { chapters: Chapter[] }) {
  const [active, setActive] = useState(chapters[0]?.id);
  const navRef = useRef<HTMLElement>(null);

  /* On phones the list is a sideways row: keep the current chapter in view.
     Moves only the row, never the page. */
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>("[aria-current]");
    if (!nav || !link || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({ left: link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  useEffect(() => {
    /* The current chapter is the last one whose top has passed a line a
       third of the way down the screen. Recomputed on scroll, at most once
       a frame, so it never lags a chapter behind. */
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight / 3;
      let current = chapters[0]?.id;
      for (const c of chapters) {
        const el = document.getElementById(c.id);
        if (el && el.getBoundingClientRect().top <= line) current = c.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [chapters]);

  return (
    <nav ref={navRef} className={styles.chapters} aria-label="Chapters">
      <ol>
        {chapters.map((c) => (
          <li key={c.id}>
            <a href={`#${c.id}`} aria-current={active === c.id ? "true" : undefined}>
              {c.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
