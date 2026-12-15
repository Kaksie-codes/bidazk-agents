"use client";

/* A looping clock for the product-screen animations. Ticks every 100ms,
   only while the scene is on screen; with reduced motion it stays on one
   still frame (`stillAt`) that tells the whole story. */

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

export function useLoopClock<T extends HTMLElement = HTMLDivElement>(loopMs: number, stillAt: number) {
  const reduced = useReducedMotion();
  const ref = useRef<T>(null);
  const visible = useRef(false);
  const [t, setT] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => {
      if (visible.current) setT((v) => (v + 100) % loopMs);
    }, 100);
    return () => clearInterval(id);
  }, [reduced, loopMs]);

  /* Jump the loop to a moment, for scenes the visitor can tap into. */
  const seek = (ms: number) => setT(((ms % loopMs) + loopMs) % loopMs);

  return { ref, t: reduced ? stillAt : t, reduced: !!reduced, seek };
}

export const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
