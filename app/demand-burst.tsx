"use client";

/* The brands section opener: the headline sits alone in the middle and
   cards of unmet demand fly out from behind it as the section scrolls in,
   then fold back if you scroll up. Every card is a figure from the
   illustrative demand report below it, so the decoration is the data.

   Positions are fractions of the stage (-0.5 to 0.5 from its centre),
   turned into pixels from the measured stage size. With reduced motion
   the cards sit at their final places. */

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import s from "./demand-burst.module.css";

type Spot = { fx: number; fy: number; rot: number };
type Tone = "blush" | "ink" | "amber" | "sky" | "green" | "sand";
type Card = { id: string; tone: Tone; desk: Spot; mobile?: Spot; body: ReactNode };

/* A product cut out of its photo, floating over the card's top edge with
   a soft shadow under it. */
function Photo({ src, w, h, tilt }: { src: string; w: number; h: number; tilt: number }) {
  return (
    <span className={s.photoWrap}>
      <Image src={src} alt="" width={w} height={h} sizes="220px" className={s.photo} style={{ rotate: `${tilt}deg` }} />
    </span>
  );
}

const CARDS: Card[] = [
  {
    id: "airpods",
    tone: "green",
    desk: { fx: -0.36, fy: -0.22, rot: -6 },
    mobile: { fx: -0.22, fy: -0.33, rot: -6 },
    body: (
      <>
        <Photo src="/demo/cutouts/airpods-pro.webp" w={836} h={758} tilt={-4} />
        <span>
          <b>AirPods Pro</b>
          <small>23 asked near Yaba</small>
        </span>
      </>
    ),
  },
  {
    id: "gas",
    tone: "sand",
    desk: { fx: 0.1, fy: -0.39, rot: 3 },
    body: (
      <>
        <Photo src="/demo/cutouts/gas-cylinder.webp" w={232} h={476} tilt={-4} />
        <span>
          <b>Gas cylinder, 12.5kg</b>
          <small>26 asked in Surulere</small>
        </span>
      </>
    ),
  },
  {
    id: "unmet",
    tone: "amber",
    desk: { fx: 0.37, fy: -0.22, rot: 5 },
    mobile: { fx: 0.24, fy: -0.33, rot: 5 },
    body: (
      <>
        <Photo src="/demo/cutouts/generator.webp" w={521} h={382} tilt={-4} />
        <span className={s.stat}>
          <b>87%</b>
          <small>of generator requests in Ajah went unmet</small>
        </span>
      </>
    ),
  },
  {
    id: "af1",
    tone: "ink",
    desk: { fx: -0.39, fy: 0.27, rot: 4 },
    mobile: { fx: -0.22, fy: 0.34, rot: 4 },
    body: (
      <>
        <Photo src="/demo/cutouts/sneaker.webp" w={259} h={234} tilt={-6} />
        <span>
          <b>Chunky white sneakers, size 43</b>
          <small>Yaba</small>
          <em className={s.none}>No shop had it</em>
        </span>
      </>
    ),
  },
  {
    id: "budget",
    tone: "blush",
    desk: { fx: 0.38, fy: 0.29, rot: -4 },
    mobile: { fx: 0.23, fy: 0.36, rot: -4 },
    body: (
      <>
        <Photo src="/demo/cutouts/iphone-x.webp" w={296} h={411} tilt={10} />
        <span>
          <small>Median budget</small>
          <b className={s.money}>$200</b>
          <small>iPhone X, 256GB, Ikeja</small>
        </span>
      </>
    ),
  },
  {
    id: "jbl",
    tone: "sky",
    desk: { fx: -0.08, fy: 0.4, rot: -3 },
    body: (
      <>
        <Photo src="/demo/cutouts/jbl-speaker.webp" w={818} h={530} tilt={-5} />
        <span>
          <b>JBL Charge 4 speaker</b>
          <small>19 asked in Lekki</small>
        </span>
      </>
    ),
  },
];

function FlyCard({ card, p, w, h, mobile }: { card: Card; p: MotionValue<number>; w: number; h: number; mobile: boolean }) {
  const spot = mobile ? card.mobile : card.desk;
  const fx = spot?.fx ?? 0;
  const fy = spot?.fy ?? 0;
  const x = useTransform(p, [0, 1], [0, fx * w]);
  const y = useTransform(p, [0, 1], [0, fy * h]);
  const rotate = useTransform(p, [0, 1], [0, spot?.rot ?? 0]);
  const scale = useTransform(p, [0, 1], [0.55, 1]);
  const opacity = useTransform(p, [0, 0.25], [0, 1]);

  if (!spot) return null;
  return (
    <motion.div className={`${s.card} ${s[card.tone]}`} style={{ x, y, rotate, scale, opacity }}>
      {card.body}
    </motion.div>
  );
}

export default function DemandBurst({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [size, setSize] = useState({ w: 0, h: 0 });

  /* 0 when the stage's top enters the bottom of the viewport, 1 when its
     centre reaches the viewport's centre. */
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const eased = useTransform(scrollYProgress, (v) => 1 - Math.pow(1 - Math.min(Math.max(v, 0), 1), 3));
  const still = useTransform(scrollYProgress, () => 1);
  const p = reduced ? still : eased;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mobile = size.w > 0 && size.w < 700;

  return (
    <div ref={ref} className={s.stage}>
      <div className={s.cards} aria-hidden="true">
        {size.w > 0 &&
          CARDS.map((c) => <FlyCard key={c.id} card={c} p={p} w={size.w} h={size.h} mobile={mobile} />)}
      </div>
      <div className={s.head}>{children}</div>
    </div>
  );
}
