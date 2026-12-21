"use client";

import type { MouseEvent } from "react";
import { MotionConfig, motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { NAV_LINKS, SECTION_IDS, profile, type IconAssetPath } from "@/data/portfolioData";
import { useActiveSection, scrollToSection } from "@/hooks/useActiveSection";
import { SafeImage } from "@/components/SafeImage";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

interface DockItem {
  key: string;
  label: string;
  href: string;
  /** id section untuk status aktif (khusus pintasan section) */
  sectionId?: string;
  /** Ikon gambar dari /Assets/Icon */
  image?: IconAssetPath;
  /** Ikon lucide (utama untuk section, cadangan untuk sosial) */
  icon?: LucideIcon;
  external: boolean;
}

const sectionItems: readonly DockItem[] = NAV_LINKS.map((link) => ({
  key: `section-${link.id}`,
  label: link.label,
  href: link.href,
  sectionId: link.id,
  icon: link.icon,
  external: false,
}));

const socialItems: readonly DockItem[] = profile.socials.map((social) => ({
  key: `social-${social.platform}`,
  label: social.label,
  href: social.href,
  image: social.icon,
  icon: social.fallbackIcon,
  external: !social.href.startsWith("mailto:"),
}));

/* ------------------------------------------------------------------
 * Satu ikon dock + tooltip kaca di sisi kiri
 * ------------------------------------------------------------------ */
function DockButton({ item, active }: { item: DockItem; active: boolean }) {
  const Icon = item.icon;

  const letterFallback = (
    <span aria-hidden className="font-display text-sm font-black">
      {item.label.charAt(0)}
    </span>
  );
  const iconFallback = Icon ? <Icon className="size-5" aria-hidden /> : letterFallback;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!item.external) scrollToSection(event, item.href);
  };

  return (
    <li className="group relative flex items-center">
      {/* Indikator aktif di tepi kiri */}
      {active && (
        <motion.span
          layoutId="dock-active"
          aria-hidden
          className="absolute -left-2 h-5 w-1 rounded-full bg-accent shadow-glow"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
      )}

      <motion.a
        href={item.href}
        onClick={handleClick}
        target={item.external ? "_blank" : undefined}
        rel={item.external ? "noopener noreferrer" : undefined}
        aria-label={item.external ? `${item.label} (tab baru)` : item.label}
        aria-current={active ? "location" : undefined}
        whileHover={{ y: -3, scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", stiffness: 400, damping: 22 }}
        className={`relative grid size-11 place-items-center rounded-2xl border transition-[color,background-color,border-color,box-shadow] duration-300 ${
          active
            ? "border-accent/40 bg-accent/10 text-accent shadow-glow"
            : "border-glass-border bg-glass text-ink-muted hover:border-accent/40 hover:bg-accent/10 hover:text-accent hover:shadow-glow"
        }`}
      >
        {item.image ? (
          <SafeImage
            src={item.image}
            alt=""
            width={22}
            height={22}
            className="size-[22px] rounded-md object-contain"
            fallback={iconFallback}
          />
        ) : (
          iconFallback
        )}
      </motion.a>

      {/* Tooltip kaca — muncul di kiri saat hover/focus */}
      <span
        role="tooltip"
        className="pointer-events-none absolute right-full mr-3 translate-x-1 whitespace-nowrap rounded-xl border border-glass-border bg-canvas/80 px-3 py-1.5 text-xs font-semibold text-ink opacity-0 shadow-glass backdrop-blur-xl transition-[opacity,transform] duration-200 group-focus-within:translate-x-0 group-focus-within:opacity-100 group-hover:translate-x-0 group-hover:opacity-100"
      >
        {item.label}
        <span
          aria-hidden
          className="absolute -right-1 top-1/2 size-2 -translate-y-1/2 rotate-45 border-r border-t border-glass-border bg-canvas/80"
        />
      </span>
    </li>
  );
}

/* ------------------------------------------------------------------
 * FloatingDock — bilah vertikal kanan (desktop ≥ xl, agar tidak menimpa konten di laptop kecil)
 * ------------------------------------------------------------------ */
export default function FloatingDock() {
  const active = useActiveSection(SECTION_IDS);

  return (
    <MotionConfig reducedMotion="user">
      {/* Wrapper full-height agar centering tidak bentrok dengan transform Framer */}
      <div className="pointer-events-none fixed inset-y-0 right-4 z-40 hidden items-center xl:right-6 xl:flex">
        <motion.nav
          aria-label="Pintasan cepat"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.5, ease: EASE_OUT_EXPO }}
          className="glass-panel pointer-events-auto rounded-3xl p-2"
        >
          <ul className="flex flex-col gap-2">
            {sectionItems.map((item) => (
              <DockButton key={item.key} item={item} active={item.sectionId === active} />
            ))}
          </ul>

          <span aria-hidden className="mx-auto my-3 block h-px w-6 bg-glass-border [@media(max-height:760px)]:hidden" />

          <ul className="flex flex-col gap-2 [@media(max-height:760px)]:hidden">
            {socialItems.map((item) => (
              <DockButton key={item.key} item={item} active={false} />
            ))}
          </ul>
        </motion.nav>
      </div>
    </MotionConfig>
  );
}
