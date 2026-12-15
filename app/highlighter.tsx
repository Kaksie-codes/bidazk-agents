"use client";

import { useEffect } from "react";

/* Draws the amber highlighter under headline words (h1 em, h2 em) when
   each one comes into view: page titles once their entrance has landed,
   section headings when the reader scrolls to them. The stroke itself is
   in globals.css, at zero width until drawn.

   The draw is played with the Web Animations API and holds its end state.
   It never adds an attribute or class: this runs before React has finished
   hydrating streamed parts of the page, and an attribute React didn't
   render would be a hydration mismatch.

   It watches the page for headlines being added, not for route changes:
   with a loading skeleton the URL changes before the real headline exists,
   and an edited request re-renders its title in place. */
const SELECTOR = "h1 em, h2 em";
const STROKE = "0.36em";
const DURATION_MS = 1300;
const EASING = "cubic-bezier(0.65, 0, 0.35, 1)";
// Page titles enter with a 0.65 s fade and rise: draw after they land.
const TITLE_DELAY_MS = 850;
const HEADING_DELAY_MS = 400;

export function Highlighter() {
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = new WeakSet<Element>();

    const draw = (el: Element) => {
      el.animate([{ backgroundSize: `0% ${STROKE}` }, { backgroundSize: `100% ${STROKE}` }], {
        duration: reduced ? 0 : DURATION_MS,
        delay: reduced ? 0 : el.closest("h1") ? TITLE_DELAY_MS : HEADING_DELAY_MS,
        easing: EASING,
        fill: "forwards",
      });
    };

    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) => {
              for (const e of entries) {
                if (!e.isIntersecting) continue;
                io?.unobserve(e.target);
                draw(e.target);
              }
            },
            { threshold: 0.6 },
          )
        : null;

    const scan = () => {
      document.querySelectorAll(SELECTOR).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        if (io) io.observe(el);
        else draw(el);
      });
    };

    // Batch bursts of DOM changes into one scan per frame.
    let frame = 0;
    const mo = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        scan();
      });
    });
    scan();
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
