"use client";

import { useCallback, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { playSound } from "@/lib/experience";

/* ------------------------------------------------------------------
 * ThemeProvider
 * ------------------------------------------------------------------
 * - next-themes menyuntikkan script blocking di <head> yang memasang
 *   class "dark" SEBELUM paint pertama → tanpa flash & tanpa hydration
 *   mismatch (wajib: <html suppressHydrationWarning>).
 * - attribute="class" cocok dengan darkMode: "class" di tailwind.config.
 * ------------------------------------------------------------------ */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange={false}
      storageKey="portfolio-theme"
    >
      {children}
    </NextThemesProvider>
  );
}

/* ------------------------------------------------------------------
 * useMounted — true hanya di client setelah hidrasi.
 * useSyncExternalStore: server snapshot = false, client = true,
 * tanpa setState-di-useEffect (tidak ada render ganda yang janggal).
 * ------------------------------------------------------------------ */
const noopSubscribe = () => () => {};
export function useMounted() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

type Theme = "light" | "dark";

/* ------------------------------------------------------------------
 * useThemeTransition — ganti tema dengan reveal melingkar dari titik
 * klik (View Transitions API). Fallback otomatis ke transisi warna CSS
 * bila browser tidak mendukung atau user memilih reduced motion.
 * ------------------------------------------------------------------ */
export function useThemeTransition() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const current: Theme | undefined = mounted ? (resolvedTheme as Theme) : undefined;

  const switchTheme = useCallback(
    (next: Theme, origin?: { x: number; y: number }) => {
      const root = document.documentElement;

      const apply = () => {
        // Pasang class langsung agar snapshot "new" sudah benar,
        // lalu sinkronkan state + localStorage lewat next-themes.
        root.classList.toggle("dark", next === "dark");
        root.style.colorScheme = next;
        setTheme(next);
      };

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (typeof document.startViewTransition !== "function" || reduceMotion) {
        apply(); // body tetap punya transisi warna 0.4s dari globals.css
        return;
      }

      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

      // Matikan transisi CSS selama reveal agar tidak "dobel animasi"
      root.dataset.themeSwitching = "";
      // Reveal berbentuk cipratan cat (mask SVG) bila didukung, selain itu lingkaran
      const splash = CSS.supports("mask-image", "url(#a)") || CSS.supports("-webkit-mask-image", "url(#a)");
      if (splash) root.dataset.themeSplash = "";
      playSound("splash");
      const transition = document.startViewTransition(apply);

      transition.ready
        .then(() => {
          const options = { duration: 800, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" };
          if (!splash) {
            root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, options);
            return;
          }
          const size = radius * 3.4;
          const from = { size: "0px 0px", position: `${x}px ${y}px` };
          const to = { size: `${size}px ${size}px`, position: `${x - size / 2}px ${y - size / 2}px` };
          root.animate(
            {
              maskSize: [from.size, to.size],
              maskPosition: [from.position, to.position],
              webkitMaskSize: [from.size, to.size],
              webkitMaskPosition: [from.position, to.position],
            } as unknown as PropertyIndexedKeyframes,
            options,
          );
        })
        .catch(() => {});

      transition.finished.finally(() => {
        delete root.dataset.themeSwitching;
        delete root.dataset.themeSplash;
      });
    },
    [setTheme],
  );

  const toggleTheme = useCallback(
    (origin?: { x: number; y: number }) => switchTheme(current === "dark" ? "light" : "dark", origin),
    [current, switchTheme],
  );

  return { theme: current, mounted, switchTheme, toggleTheme };
}

/* ------------------------------------------------------------------
 * ThemeToggle — tombol .glass-icon siap pakai.
 * Sebelum mount, render placeholder berukuran sama (tanpa ikon tema)
 * → markup server = client, tidak ada hydration error & tanpa CLS.
 * ------------------------------------------------------------------ */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, mounted, toggleTheme } = useThemeTransition();

  if (!mounted) {
    return <span aria-hidden className={`glass-icon opacity-0 ${className}`} />;
  }

  const isDark = theme === "dark";
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    // e.clientX = 0 saat dipicu keyboard → reveal dari tengah tombol
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX || rect.left + rect.width / 2;
    const y = e.clientY || rect.top + rect.height / 2;
    toggleTheme({ x, y });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      title={isDark ? "Mode terang" : "Mode gelap"}
      className={`glass-icon text-ink ${className}`}
    >
      {isDark ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
    </button>
  );
}
