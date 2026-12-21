"use client";

import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import { ArrowUpRight, Command, Menu, Moon, Palette, Sun, Terminal, Volume2, VolumeX, X } from "lucide-react";
import { NAV_LINKS, SECTION_IDS, profile } from "@/data/portfolioData";
import { useActiveSection, scrollToSection } from "@/hooks/useActiveSection";
import { useThemeTransition } from "@/components/ThemeProvider";
import { SafeImage } from "@/components/SafeImage";
import {
  EVT_COMMAND_OPEN,
  setSound,
  switchPersona,
  useBooted,
  usePersona,
  useSoundOn,
  type Persona,
} from "@/lib/experience";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

/* ------------------------------------------------------------------
 * Logo personal — gambar dari /Assets/Project/Logo, fallback monogram
 * ------------------------------------------------------------------ */
function BrandMark() {
  const monogram = (
    <span
      aria-hidden
      className="relative grid size-10 place-items-center rounded-2xl bg-ink font-display text-lg font-black text-canvas"
    >
      {profile.shortName.charAt(0)}
      <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-accent ring-2 ring-canvas" />
    </span>
  );

  return (
    <a
      href="#home"
      onClick={(event) => scrollToSection(event, "#home")}
      className="group flex min-h-11 items-center gap-3 rounded-full pr-2"
      aria-label={`${profile.name} — kembali ke atas`}
    >
      <SafeImage
        src={profile.images.logo}
        alt=""
        width={44}
        height={44}
        className="size-11 object-contain transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 dark:invert"
        fallback={monogram}
      />
      <span className="hidden font-display text-base font-black tracking-tight text-ink sm:inline">
        {profile.shortName}
        <span className="text-accent">.</span>
      </span>
    </a>
  );
}

/* ------------------------------------------------------------------
 * Toggle tema berbentuk pil dengan animasi ikon Sun/Moon
 * ------------------------------------------------------------------ */
function ThemePill() {
  const { theme, mounted, toggleTheme } = useThemeTransition();
  const isDark = theme === "dark";

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: event.clientX || rect.left + rect.width / 2,
      y: event.clientY || rect.top + rect.height / 2,
    });
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      disabled={!mounted}
      whileTap={{ scale: 0.94 }}
      aria-label={mounted ? (isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap") : "Ganti tema"}
      className="glass-pill w-11 px-0 transition-[color,background-color,border-color,box-shadow] xl:w-auto xl:px-4"
    >
      <span className="relative grid size-5 place-items-center" aria-hidden>
        <AnimatePresence mode="wait" initial={false}>
          {mounted && (
            <motion.span
              key={isDark ? "sun" : "moon"}
              initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
              className="absolute inset-0 grid place-items-center"
            >
              {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span className="hidden xl:inline">{mounted ? (isDark ? "Light" : "Dark") : "Theme"}</span>
    </motion.button>
  );
}

/* ------------------------------------------------------------------
 * Saklar persona DESIGNER ↔ TECH (segmented pill + indikator geser)
 * ------------------------------------------------------------------ */
const PERSONA_OPTIONS: readonly { value: Persona; label: string; icon: typeof Palette }[] = [
  { value: "designer", label: "Design", icon: Palette },
  { value: "tech", label: "Tech", icon: Terminal },
];

function PersonaSwitch({ id = "persona" }: { id?: string }) {
  const persona = usePersona();

  const handleClick = (event: MouseEvent<HTMLButtonElement>, value: Persona) => {
    const rect = event.currentTarget.getBoundingClientRect();
    switchPersona(value, {
      x: event.clientX || rect.left + rect.width / 2,
      y: event.clientY || rect.top + rect.height / 2,
    });
  };

  return (
    <div role="radiogroup" aria-label="Mode tampilan" className="glass-pill gap-0 p-1">
      {PERSONA_OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = persona === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`Mode ${label}`}
            title={`Mode ${label}`}
            onClick={(event) => handleClick(event, value)}
            className={`relative inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold uppercase tracking-wide transition-colors ${
              active ? "text-accent-foreground" : "text-ink-muted hover:text-ink"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`${id}-indicator`}
                aria-hidden
                className="absolute inset-0 rounded-[inherit] bg-accent shadow-glow"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <Icon className="relative size-4" aria-hidden />
            <span className="relative hidden xl:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

function SoundToggle({ className = "" }: { className?: string }) {
  const on = useSoundOn();
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      onClick={() => setSound(!on)}
      aria-pressed={on}
      aria-label={on ? "Matikan efek suara" : "Nyalakan efek suara"}
      title={on ? "Suara: nyala" : "Suara: mati"}
      className={`glass-pill w-11 px-0 transition-[color,background-color,border-color,box-shadow] ${on ? "text-accent" : ""} ${className}`}
    >
      {on ? <Volume2 className="size-5" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}
    </motion.button>
  );
}

function CommandButton({ className = "" }: { className?: string }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      onClick={() => window.dispatchEvent(new CustomEvent(EVT_COMMAND_OPEN, { detail: "commands" }))}
      aria-label="Buka command palette (Ctrl + K)"
      title="Command palette (Ctrl + K)"
      className={`glass-pill w-11 px-0 transition-[color,background-color,border-color,box-shadow] ${className}`}
    >
      <Command className="size-5" aria-hidden />
    </motion.button>
  );
}

/* ------------------------------------------------------------------
 * Navbar
 * ------------------------------------------------------------------ */
export default function Navbar() {
  const active = useActiveSection(SECTION_IDS);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuId = useId();
  const booted = useBooted();

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  // Tutup menu mobile: Escape, klik di luar, atau layar melebar ke desktop
  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onResize = () => {
      if (desktop.matches) setOpen(false);
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    desktop.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      desktop.removeEventListener("change", onResize);
    };
  }, [open]);

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    scrollToSection(event, href);
    setOpen(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.header
        ref={headerRef}
        initial={{ y: -32, opacity: 0 }}
        animate={booted ? { y: 0, opacity: 1 } : { y: -32, opacity: 0 }}
        transition={{ duration: 0.7, delay: booted ? 0.5 : 0, ease: EASE_OUT_EXPO }}
        className="fixed inset-x-0 top-3 z-50 px-4 sm:top-4"
      >
        <div className="relative mx-auto max-w-6xl">
          <nav
            aria-label="Navigasi utama"
            className={`glass-panel flex items-center justify-between gap-2 rounded-full py-2 pl-3 pr-2 transition-[box-shadow,padding] duration-500 sm:pl-4 ${
              scrolled ? "shadow-glass-lg" : ""
            }`}
          >
            <BrandMark />

            {/* Link desktop dengan indikator aktif */}
            <LayoutGroup id="navbar">
              <ul className="hidden items-center gap-1 lg:flex">
                {NAV_LINKS.map((link) => {
                  const isActive = active === link.id;
                  return (
                    <li key={link.id}>
                      <a
                        href={link.href}
                        onClick={(event) => handleNavClick(event, link.href)}
                        aria-current={isActive ? "location" : undefined}
                        className={`relative inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors duration-200 ${
                          isActive ? "text-ink" : "text-ink-muted hover:text-ink"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="navbar-active"
                            aria-hidden
                            className="absolute inset-0 rounded-full bg-accent/10 ring-1 ring-inset ring-accent/35"
                            transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          />
                        )}
                        <span className="relative">{link.label}</span>
                        {isActive && (
                          <motion.span
                            layoutId="navbar-dot"
                            aria-hidden
                            className="absolute inset-x-0 bottom-1.5 mx-auto size-1 rounded-full bg-accent"
                            transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          />
                        )}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </LayoutGroup>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <PersonaSwitch />
              <ThemePill />
              <SoundToggle className="hidden sm:inline-flex" />
              <CommandButton className="hidden sm:inline-flex" />

              <motion.a
                href="#contact"
                onClick={(event) => scrollToSection(event, "#contact")}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                className="glass-pill-accent hidden transition-[color,background-color,border-color,box-shadow] md:inline-flex lg:hidden xl:inline-flex"
              >
                Let&apos;s Connect
                <ArrowUpRight className="size-4" aria-hidden />
              </motion.a>

              {/* Tombol menu mobile/tablet */}
              <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                aria-expanded={open}
                aria-controls={menuId}
                aria-label={open ? "Tutup menu" : "Buka menu"}
                className="glass-pill w-11 px-0 lg:hidden"
              >
                <span className="relative grid size-5 place-items-center" aria-hidden>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={open ? "close" : "menu"}
                      initial={{ rotate: -45, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 45, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="absolute inset-0 grid place-items-center"
                    >
                      {open ? <X className="size-5" /> : <Menu className="size-5" />}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </button>
            </div>
          </nav>

          {/* Menu mobile/tablet */}
          <AnimatePresence>
            {open && (
              <motion.div
                id={menuId}
                key="mobile-menu"
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                className="glass-panel absolute inset-x-0 top-full mt-3 origin-top p-3 shadow-glass-lg lg:hidden"
              >
                <motion.ul
                  initial="hidden"
                  animate="show"
                  variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
                  className="flex flex-col gap-1"
                >
                  {NAV_LINKS.map((link) => {
                    const isActive = active === link.id;
                    const Icon = link.icon;
                    return (
                      <motion.li
                        key={link.id}
                        variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }}
                      >
                        <a
                          href={link.href}
                          onClick={(event) => handleNavClick(event, link.href)}
                          aria-current={isActive ? "location" : undefined}
                          className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-base font-semibold transition-colors ${
                            isActive ? "bg-accent/10 text-ink" : "text-ink-muted hover:bg-glass hover:text-ink"
                          }`}
                        >
                          <Icon className={`size-5 ${isActive ? "text-accent" : ""}`} aria-hidden />
                          {link.label}
                        </a>
                      </motion.li>
                    );
                  })}
                </motion.ul>
                <div className="mt-3 flex items-center gap-2 border-t border-glass-border pt-3 sm:hidden">
                  <SoundToggle />
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      window.dispatchEvent(new CustomEvent(EVT_COMMAND_OPEN, { detail: "terminal" }));
                    }}
                    className="glass-pill flex-1 font-mono text-xs"
                  >
                    <Terminal className="size-4" aria-hidden />
                    Buka terminal
                  </button>
                </div>
                <a
                  href="#contact"
                  onClick={(event) => handleNavClick(event, "#contact")}
                  className="glass-pill-accent mt-3 w-full md:hidden"
                >
                  Let&apos;s Connect
                  <ArrowUpRight className="size-4" aria-hidden />
                </a>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.header>
    </MotionConfig>
  );
}
