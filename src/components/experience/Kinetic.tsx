"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from "framer-motion";
import { prefersReducedMotion } from "@/lib/experience";

/* ==================================================================
 * KineticGroup + KineticLine — huruf headline bereaksi terhadap kursor:
 * huruf di dekat kursor melebar (axis wdth Archivo), terangkat, dan
 * berpendar. Style ditulis langsung ke DOM dalam rAF (tanpa re-render).
 * ================================================================== */
const RADIUS = 190;

export function KineticGroup({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const rects = useRef<{ el: HTMLElement; cx: number; cy: number }[]>([]);
  const frame = useRef(0);

  const measure = () => {
    const els = ref.current?.querySelectorAll<HTMLElement>("[data-k]") ?? [];
    rects.current = Array.from(els, (el) => {
      const r = el.getBoundingClientRect();
      return { el, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    });
  };

  const handleEnter = (event: ReactPointerEvent) => {
    if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
    measure();
  };

  const handleMove = (event: ReactPointerEvent) => {
    if (event.pointerType !== "mouse" || !rects.current.length) return;
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      for (const item of rects.current) {
        const d = Math.hypot(clientX - item.cx, clientY - item.cy);
        const p = Math.max(0, 1 - d / RADIUS);
        const eased = p * p * (3 - 2 * p);
        item.el.style.transform = `translateY(${(-eased * 0.12).toFixed(3)}em) scaleY(${(1 + eased * 0.1).toFixed(3)})`;
        item.el.style.fontVariationSettings = `"wdth" ${(100 + eased * 25).toFixed(1)}`;
        item.el.style.color = eased > 0.55 ? "rgb(var(--color-accent))" : "";
      }
    });
  };

  const handleLeave = () => {
    cancelAnimationFrame(frame.current);
    for (const item of rects.current) {
      item.el.style.transform = "";
      item.el.style.fontVariationSettings = "";
      item.el.style.color = "";
    }
    rects.current = [];
  };

  // Ukuran berubah saat scroll/resize → ukur ulang di gerakan berikutnya
  useEffect(() => {
    const reset = () => {
      if (rects.current.length) measure();
    };
    window.addEventListener("scroll", reset, { passive: true });
    window.addEventListener("resize", reset);
    return () => {
      window.removeEventListener("scroll", reset);
      window.removeEventListener("resize", reset);
    };
  }, []);

  return (
    <div ref={ref} onPointerEnter={handleEnter} onPointerMove={handleMove} onPointerLeave={handleLeave} className={className}>
      {children}
    </div>
  );
}

/** Satu baris teks yang dipecah per huruf (teks utuh tetap terbaca screen reader). */
export function KineticLine({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      {/* Per kata tidak terpotong; baris boleh pindah di antara kata bila layar sempit */}
      <span aria-hidden className="kinetic-line">
        {text.split(" ").map((word, wordIndex) => (
          <Fragment key={wordIndex}>
            {wordIndex > 0 && " "}
            <span className="kinetic-word">
              {Array.from(word).map((char, index) => (
                <span key={index} data-k className="kinetic-char">
                  {char}
                </span>
              ))}
            </span>
          </Fragment>
        ))}
      </span>
    </>
  );
}

/* ==================================================================
 * ScrambleText — huruf "teracak" seperti proses decode sebelum muncul.
 * Server merender teks final (aman untuk SEO & tanpa JS).
 * ================================================================== */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*<>/[]{}=+";

export function ScrambleText({
  text,
  className = "",
  delay = 0,
  active = true,
}: {
  text: string;
  className?: string;
  delay?: number;
  /** Tunda mulai (mis. sampai layar boot selesai) */
  active?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!inView || !active || prefersReducedMotion()) return;
    const chars = Array.from(text);
    const duration = Math.min(900, 260 + chars.length * 45);
    let frame = 0;
    let start = 0;
    const timeout = window.setTimeout(() => {
      const tick = (now: number) => {
        if (!start) start = now;
        const progress = Math.min(1, (now - start) / duration);
        setDisplay(
          chars
            .map((char, i) => {
              if (char === " " || progress >= (i + 1) / chars.length) return char;
              return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            })
            .join(""),
        );
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delay);
    return () => {
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, [inView, active, text, delay]);

  return (
    <span ref={ref} className={className}>
      <span aria-hidden>{display}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

/* ==================================================================
 * Magnetic — elemen tertarik ke arah kursor saat didekati.
 * ================================================================== */
export function Magnetic({ children, strength = 0.35, className = "" }: { children: ReactNode; strength?: number; className?: string }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });

  return (
    <motion.div
      style={{ x: sx, y: sy }}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
        const rect = event.currentTarget.getBoundingClientRect();
        x.set((event.clientX - rect.left - rect.width / 2) * strength);
        y.set((event.clientY - rect.top - rect.height / 2) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}

/* ==================================================================
 * VelocityMarquee — pita teks berjalan yang makin cepat (dan berbalik
 * arah) mengikuti kecepatan scroll.
 * ================================================================== */
export function VelocityMarquee({
  items,
  baseVelocity = -2,
  className = "",
  separator = "✦",
}: {
  items: readonly string[];
  baseVelocity?: number;
  className?: string;
  separator?: string;
}) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 });
  const factor = useTransform(smooth, [-1000, 0, 1000], [-4, 0, 4], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);
  const direction = useRef(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef);

  useAnimationFrame((_, delta) => {
    if (!inView || prefersReducedMotion()) return;
    let move = direction.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < 0) direction.current = -1;
    else if (f > 0) direction.current = 1;
    move += direction.current * move * f;
    baseX.set(baseX.get() + move);
  });

  const row = (
    <>
      {items.map((item) => (
        <span key={item} className="flex items-center gap-6 pr-6">
          <span>{item}</span>
          <span aria-hidden className="text-[0.6em] opacity-70">
            {separator}
          </span>
        </span>
      ))}
    </>
  );

  return (
    <div ref={containerRef} className={`overflow-hidden whitespace-nowrap ${className}`}>
      <motion.div style={{ x }} className="flex w-max">
        <div className="flex">{row}</div>
        <div className="flex" aria-hidden>
          {row}
        </div>
      </motion.div>
    </div>
  );
}
