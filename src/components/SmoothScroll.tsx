"use client";

import { useEffect, type ReactNode } from "react";
import type Lenis from "lenis";

/* ------------------------------------------------------------------
 * Singleton Lenis — dipakai scrollToSection() & modal (stop/start).
 * null saat belum siap, di server, atau bila user memilih reduced motion.
 * ------------------------------------------------------------------ */
let lenisInstance: Lenis | null = null;

export function getLenis(): Lenis | null {
  return lenisInstance;
}

/**
 * SmoothScroll — inersia scroll ringan dengan Lenis.
 * - Dimuat dinamis (tidak menambah bundle awal).
 * - Dinonaktifkan untuk prefers-reduced-motion → scroll native.
 * - Touch tetap native (syncTouch: false) agar mobile terasa alami.
 * - Tidak merender wrapper apa pun → markup server = client.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceMotion.matches) return;

    let frame = 0;
    let cancelled = false;
    let instance: Lenis | null = null;

    import("lenis").then(({ default: LenisClass }) => {
      if (cancelled) return;
      instance = new LenisClass({
        lerp: 0.1,
        smoothWheel: true,
        syncTouch: false,
        anchors: false,
      });
      lenisInstance = instance;

      const raf = (time: number) => {
        instance?.raf(time);
        frame = requestAnimationFrame(raf);
      };
      frame = requestAnimationFrame(raf);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      instance?.destroy();
      if (lenisInstance === instance) lenisInstance = null;
    };
  }, []);

  return <>{children}</>;
}
