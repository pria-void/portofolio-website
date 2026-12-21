"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { getLenis } from "@/components/SmoothScroll";

/**
 * Melacak section yang sedang berada di "garis baca" viewport
 * (± 40% dari atas). Nilai awal = ids[0] di server maupun client,
 * sehingga markup hidrasi selalu identik.
 */
export function useActiveSection(ids: readonly string[]): string {
  const [active, setActive] = useState<string>(ids[0] ?? "");

  useEffect(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids]);

  return active;
}

/** Offset tinggi navbar melayang (px) saat scroll ke section. */
export const NAV_SCROLL_OFFSET = 96;

/**
 * Handler klik untuk link anchor "#id": scroll halus dengan offset navbar,
 * hormati prefers-reduced-motion, dan perbarui hash tanpa lompatan.
 * Link non-anchor (http, mailto) dibiarkan berjalan normal.
 */
export function scrollToSection(event: MouseEvent<HTMLAnchorElement>, href: string): void {
  if (!href.startsWith("#")) return;
  if (!document.getElementById(href.slice(1))) return;
  event.preventDefault();
  scrollToHash(href);
}

/** Scroll halus ke "#id" tanpa event klik (dipakai command palette & terminal). */
export function scrollToHash(href: string): void {
  const target = document.getElementById(href.replace(/^#/, ""));
  if (!target) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lenis = getLenis();

  if (lenis && !reduceMotion) {
    // Lenis sudah memperhitungkan scroll-margin-top section (globals.css)
    lenis.scrollTo(target, { duration: 1.2 });
  } else {
    const top = target.getBoundingClientRect().top + window.scrollY - NAV_SCROLL_OFFSET;
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
  }
  window.history.replaceState(null, "", href.startsWith("#") ? href : `#${href}`);
}
