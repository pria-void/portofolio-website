"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, LayoutGroup, MotionConfig, animate, motion, useMotionValue, type Variants } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Images,
  LayoutDashboard,
  LayoutGrid,
  Maximize,
  Minus,
  Move,
  Plus,
  Play,
  UserRound,
  Wrench,
  X,
} from "lucide-react";
import {
  CATEGORY_META,
  PORTFOLIO_TAB_GROUPS,
  assetUrl,
  getProjectImages,
  getProjectsForTab,
  isVideoProject,
  projectsHeading,
  projects as defaultProjects,
  type AssetPath,
  type PortfolioCategory,
  type PortfolioProject,
  type PortfolioTabValue,
} from "@/data/portfolioData";
import { SafeImage } from "@/components/SafeImage";
import { useMounted } from "@/components/ThemeProvider";
import { getLenis } from "@/components/SmoothScroll";
import { SectionHeading } from "@/components/SectionHeading";
import { EVT_PORTFOLIO_VIEW, prefersReducedMotion } from "@/lib/experience";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
/** Jumlah kartu per "halaman" — menjaga DOM & gambar tetap ringan */
const PAGE_SIZE = 9;

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE_OUT_EXPO } },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.2 } },
};

/* ==================================================================
 * Helper
 * ================================================================== */

/** Ubah URL YouTube/Drive biasa menjadi URL embed. */
function toEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed/${parsed.pathname.slice(1)}`;
    if (host.endsWith("youtube.com")) {
      const id = parsed.searchParams.get("v") ?? parsed.pathname.split("/").pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === "drive.google.com") return url.replace(/\/view.*$/, "/preview");
    return null;
  } catch {
    return null;
  }
}

/** Fallback visual bila gambar proyek belum tersedia */
function MediaFallback({ category, large = false }: { category: PortfolioCategory; large?: boolean }) {
  const Icon = CATEGORY_META[category].icon;
  return (
    <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-accent/10 via-glass to-ink/5">
      <div className="flex flex-col items-center gap-2 text-ink-subtle">
        <Icon className={large ? "size-12" : "size-8"} aria-hidden />
        <span className="text-xs font-semibold uppercase tracking-[0.18em]">{CATEGORY_META[category].shortLabel}</span>
      </div>
    </div>
  );
}

/* ==================================================================
 * Tab filter
 * ================================================================== */
interface TabsProps {
  active: PortfolioTabValue;
  counts: Record<PortfolioTabValue, number>;
  onChange: (value: PortfolioTabValue) => void;
  panelId: string;
}

function FilterTabs({ active, counts, onChange, panelId }: TabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Navigasi keyboard ← → Home End (pola WAI-ARIA tabs)
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const index = PORTFOLIO_TAB_GROUPS.findIndex((tab) => tab.value === active);
    const last = PORTFOLIO_TAB_GROUPS.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    const target = PORTFOLIO_TAB_GROUPS[next];
    if (target) {
      onChange(target.value);
      tabRefs.current[next]?.focus();
    }
  };

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
      <LayoutGroup id="portfolio-tabs">
        <div
          role="tablist"
          aria-label="Filter kategori proyek"
          onKeyDown={handleKeyDown}
          className="glass-panel inline-flex min-w-max gap-1 rounded-full p-1.5"
        >
          {PORTFOLIO_TAB_GROUPS.map((tab, index) => {
            const isActive = tab.value === active;
            const Icon = tab.icon;
            return (
              <button
                key={tab.value}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`tab-${tab.value}`}
                aria-selected={isActive}
                aria-controls={panelId}
                tabIndex={isActive ? 0 : -1}
                onClick={() => onChange(tab.value)}
                className={`relative inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors duration-200 ${
                  isActive ? "text-accent-foreground" : "text-ink-muted hover:bg-accent/5 hover:text-ink"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="portfolio-tab-active"
                    aria-hidden
                    className="absolute inset-0 rounded-full bg-accent shadow-glow"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <Icon className="relative size-4" aria-hidden />
                <span className="relative">{tab.label}</span>
                <span
                  className={`relative rounded-full px-1.5 text-[0.7rem] font-bold tabular-nums ${
                    isActive ? "bg-accent-foreground/15" : "bg-ink/5 text-ink-subtle"
                  }`}
                >
                  {counts[tab.value]}
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}

/* ==================================================================
 * Kartu proyek
 * ================================================================== */
function ProjectCard({ project, onOpen }: { project: PortfolioProject; onOpen: (project: PortfolioProject) => void }) {
  const meta = CATEGORY_META[project.category];
  const isIllustration = project.category === "Illustration";
  const isVideo = project.category === "Edit Video";
  const galleryCount = project.gallery?.length ?? 0;

  return (
    <motion.li layout variants={cardVariants} initial="hidden" animate="show" exit="exit" className="list-none">
      <motion.button
        type="button"
        onClick={() => onOpen(project)}
        whileHover={{ y: -6 }}
        whileTap={{ scale: 0.985 }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
        aria-label={`Lihat detail: ${project.title}`}
        data-cursor="view"
        data-cursor-label={isVideo ? "Putar" : "Lihat"}
        className="glass-panel group flex h-full w-full flex-col p-2 text-left hover:border-accent/40 hover:shadow-glass-lg"
      >
        {/* ---------- Media ---------- */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.6rem] bg-ink/5">
          <CategoryMedia project={project} />

          {/* Overlay: ilustrasi hanya kilau tipis agar karya tetap menonjol */}
          {isIllustration ? (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/0 to-white/0 opacity-0 transition-opacity duration-700 group-hover:via-white/10 group-hover:opacity-100"
            />
          ) : (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-canvas/70 via-canvas/0 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}

          {/* Badge kategori (aksen 10%) */}
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-canvas/80 px-2.5 py-1 text-[0.7rem] font-bold text-accent backdrop-blur-md">
            <meta.icon className="size-3.5" aria-hidden />
            {meta.shortLabel}
          </span>

          {galleryCount > 1 && (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-canvas/80 px-2 py-1 text-[0.7rem] font-bold text-ink backdrop-blur-md">
              <Images className="size-3.5" aria-hidden />
              {galleryCount}
            </span>
          )}

          {isVideo && (
            <span
              aria-hidden
              className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-white/20 text-white shadow-glass backdrop-blur-md transition-transform duration-300 group-hover:scale-110"
            >
              <Play className="ml-0.5 size-5 fill-current" />
            </span>
          )}

          {isVideo && <VideoTimeline />}
          {project.category === "Troubleshooting Hardware" && <DiagnosticScan />}

          {!isIllustration && !isVideo && (
            <span
              aria-hidden
              className="absolute bottom-3 right-3 inline-flex translate-y-2 items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-canvas opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100"
            >
              Lihat detail
              <ArrowUpRight className="size-3.5" />
            </span>
          )}
        </div>

        {/* ---------- Teks ---------- */}
        <div className="flex flex-1 flex-col gap-2 px-3 pb-3 pt-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-lg font-black leading-tight tracking-tight text-ink">{project.title}</h3>
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-full border border-glass-border text-ink transition-colors duration-300 group-hover:border-transparent group-hover:bg-accent group-hover:text-accent-foreground"
            >
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
            </span>
          </div>
          {project.summary && <p className="line-clamp-2 text-sm leading-relaxed text-ink-muted">{project.summary}</p>}
          <p className="mt-auto flex flex-wrap items-center gap-x-2 pt-1 text-xs font-semibold text-ink-subtle">
            {project.year && <span>{project.year}</span>}
            {project.year && project.role && <span aria-hidden>•</span>}
            {project.role && <span>{project.role}</span>}
          </p>
        </div>
      </motion.button>
    </motion.li>
  );
}

/* ==================================================================
 * Efek media per kategori
 *  - Photography : foto "dicuci" dari negatif film → positif (kamar gelap)
 *  - Logo        : garis konstruksi digambar, lalu logo tersingkap
 *  - Web         : hover = halaman "di-scroll" seperti situs sungguhan
 *  - Edit Video  : timeline ala software editing dengan playhead
 *  - Hardware    : garis pemindaian diagnostik
 * ================================================================== */
/** Props garis konstruksi logo yang "digambar" lalu memudar */
const stroke = (index: number) => ({
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.2,
  vectorEffect: "non-scaling-stroke" as const,
  variants: {
    hidden: { opacity: 0, pathLength: 0 },
    show: {
      opacity: [0, 1, 1, 0],
      pathLength: 1,
      transition: { duration: 2.2, delay: index * 0.12, times: [0, 0.15, 0.7, 1] },
    },
    // cast: tipe pathLength framer-motion 11 bentrok dengan @types/react 19
  } as unknown as Variants,
});

const NEGATIVE = "invert(1) hue-rotate(180deg) sepia(0.5) saturate(0.7) contrast(1.1)";
const POSITIVE = "invert(0) hue-rotate(0deg) sepia(0) saturate(1) contrast(1)";

function CategoryMedia({ project }: { project: PortfolioProject }) {
  const isIllustration = project.category === "Illustration";
  const image = (extra = "") => (
    <SafeImage
      src={project.cover}
      alt={project.alt}
      fill
      sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 92vw"
      className={`object-cover transition-[transform,filter,object-position] ease-out ${
        isIllustration ? "duration-[1200ms] group-hover:scale-[1.03] group-hover:saturate-[1.08]" : "duration-700 group-hover:scale-105"
      } ${extra}`}
      fallback={<MediaFallback category={project.category} />}
    />
  );

  if (project.category === "Photography") {
    return (
      <>
        <motion.div
          className="absolute inset-0"
          initial={{ filter: NEGATIVE }}
          whileInView={{ filter: POSITIVE }}
          viewport={{ once: true, amount: 0.55 }}
          transition={{ duration: 1.8, delay: 0.2, ease: [0.45, 0, 0.2, 1] }}
        >
          {image()}
        </motion.div>
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-rose-700/40 mix-blend-multiply"
          initial={{ opacity: 1 }}
          whileInView={{ opacity: 0 }}
          viewport={{ once: true, amount: 0.55 }}
          transition={{ duration: 1.6, delay: 0.4 }}
        />
        <motion.span
          aria-hidden
          className="pointer-events-none absolute bottom-3 left-3 font-mono text-[0.6rem] font-bold uppercase tracking-[0.25em] text-white"
          initial={{ opacity: 1 }}
          whileInView={{ opacity: 0 }}
          viewport={{ once: true, amount: 0.55 }}
          transition={{ duration: 0.4, delay: 1.6 }}
        >
          ● developing…
        </motion.span>
      </>
    );
  }

  if (project.category === "Logo") {
    return (
      <>
        <motion.div
          className="absolute inset-0"
          initial={{ clipPath: "inset(0 100% 0 0)" }}
          whileInView={{ clipPath: "inset(0 0% 0 0)" }}
          viewport={{ once: true, amount: 0.55 }}
          transition={{ duration: 0.9, delay: 0.9, ease: [0.65, 0, 0.35, 1] }}
        >
          {image()}
        </motion.div>
        <motion.svg
          aria-hidden
          viewBox="0 0 400 300"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full text-accent"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.55 }}
        >
          <motion.rect x="40" y="30" width="320" height="240" rx="12" {...stroke(0)} />
          <motion.circle cx="200" cy="150" r="95" {...stroke(1)} />
          <motion.circle cx="200" cy="150" r="55" {...stroke(2)} />
          <motion.line x1="20" y1="150" x2="380" y2="150" {...stroke(3)} strokeDasharray="4 6" />
          <motion.line x1="200" y1="10" x2="200" y2="290" {...stroke(4)} strokeDasharray="4 6" />
        </motion.svg>
      </>
    );
  }

  if (project.category === "Web") return image("object-top group-hover:object-bottom group-hover:!scale-100 !duration-[3000ms]");

  return image();
}

function VideoTimeline() {
  const tracks = [
    { label: "V2", blocks: ["w-[18%] ml-[8%]", "w-[26%] ml-[10%]"] },
    { label: "V1", blocks: ["w-[30%]", "w-[22%] ml-[2%]", "w-[28%] ml-[2%]"] },
    { label: "A1", blocks: ["w-[82%]"] },
  ];
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-2 bottom-2 translate-y-3 rounded-xl border border-white/15 bg-black/70 p-2 font-mono text-[0.55rem] text-white/70 opacity-0 backdrop-blur-md transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100"
    >
      <div className="mb-1 flex justify-between">
        <span>00:00:12:08</span>
        <span className="text-sky-300">● REC EDIT</span>
      </div>
      <div className="relative space-y-1">
        {tracks.map((track) => (
          <div key={track.label} className="flex items-center gap-1.5">
            <span className="w-4 shrink-0">{track.label}</span>
            <div className="flex h-2.5 flex-1">
              {track.blocks.map((block, index) => (
                <span
                  key={index}
                  className={`h-full rounded-sm ${block} ${track.label === "A1" ? "bg-emerald-400/60" : index % 2 ? "bg-sky-400/70" : "bg-violet-400/70"}`}
                />
              ))}
            </div>
          </div>
        ))}
        <span className="video-playhead absolute -bottom-0.5 -top-0.5 w-px bg-rose-400 shadow-[0_0_6px_#fb7185]" />
      </div>
    </div>
  );
}

function DiagnosticScan() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
      <span className="scan-line absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-emerald-400/30 to-transparent" />
      <span className="absolute bottom-3 left-3 rounded bg-black/70 px-2 py-1 font-mono text-[0.6rem] font-bold uppercase tracking-widest text-emerald-300">
        diagnosing… <span className="animate-pulse">ok</span>
      </span>
    </span>
  );
}

/* ==================================================================
 * Kanvas eksplorasi (seperti papan Figma): seret, zoom, klik kartu
 * ================================================================== */
const CELL_W = 330;
const CELL_H = 330;
const BOARD_PAD = 120;

function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
}

function CanvasView({ projects, onOpen }: { projects: readonly PortfolioProject[]; onOpen: (project: PortfolioProject) => void }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(0.75);
  const [hint, setHint] = useState(true);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(0.75);
  const dragged = useRef(false);

  const cols = Math.max(2, Math.ceil(Math.sqrt(projects.length * 1.6)));
  const rows = Math.ceil(projects.length / cols);
  const boardW = cols * CELL_W + BOARD_PAD * 2;
  const boardH = rows * CELL_H + BOARD_PAD * 2 + 60;

  const items = useMemo(
    () =>
      projects.map((project, index) => {
        const h = hashString(project.id);
        const col = index % cols;
        const row = Math.floor(index / cols);
        return {
          project,
          left: BOARD_PAD + col * CELL_W + ((h % 50) - 25),
          top: BOARD_PAD + row * CELL_H + (((h >> 6) % 50) - 25) + (col % 2 ? 50 : 0),
          rotate: ((h >> 11) % 13) - 6,
        };
      }),
    [projects, cols],
  );

  // Ukur viewport & posisikan papan di tengah
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => setViewport({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!viewport.w) return;
    const fit = Math.min(1, Math.max(0.35, Math.min(viewport.w / boardW, viewport.h / boardH) * 1.6));
    setZoom(fit);
    scale.set(fit);
    x.set((viewport.w - boardW * fit) / 2);
    y.set(Math.min(0, (viewport.h - boardH * fit) / 2));
  }, [viewport.w, viewport.h, boardW, boardH, scale, x, y]);

  const zoomTo = (next: number) => {
    const target = Math.min(1.6, Math.max(0.3, next));
    const cx = viewport.w / 2;
    const cy = viewport.h / 2;
    const ratio = target / zoom;
    const opts = { type: "spring" as const, stiffness: 260, damping: 30 };
    animate(x, cx - (cx - x.get()) * ratio, opts);
    animate(y, cy - (cy - y.get()) * ratio, opts);
    animate(scale, target, opts);
    setZoom(target);
  };

  // Ctrl/⌘ + scroll = zoom (scroll biasa tetap menggulir halaman)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      zoomTo(zoom * (event.deltaY > 0 ? 0.9 : 1.1));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  const constraints = {
    left: Math.min(0, viewport.w - boardW * zoom) - 80,
    right: 80,
    top: Math.min(0, viewport.h - boardH * zoom) - 80,
    bottom: 80,
  };
  const reduce = prefersReducedMotion();

  return (
    <div
      ref={viewportRef}
      className="canvas-board glass-panel relative h-[78vh] min-h-[520px] touch-none select-none overflow-hidden rounded-[2rem]"
      data-cursor="view"
      data-cursor-label="Seret"
    >
      {/* Grid titik latar */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(var(--color-ink)/0.12)_1px,transparent_1px)] [background-size:22px_22px]" />

      <motion.div
        drag
        dragConstraints={constraints}
        dragElastic={0.08}
        dragTransition={{ power: 0.25, timeConstant: 260 }}
        onDragStart={() => {
          dragged.current = true;
          setHint(false);
        }}
        onDragEnd={() => window.setTimeout(() => (dragged.current = false), 60)}
        style={{ x, y, scale, width: boardW, height: boardH, transformOrigin: "0 0" }}
        className="absolute left-0 top-0 cursor-grab active:cursor-grabbing"
      >
        <p className="pointer-events-none absolute left-[120px] top-10 font-display text-6xl font-black uppercase text-ink/10">
          Studio board — {projects.length} karya
        </p>
        {items.map(({ project, left, top, rotate }, index) => {
          const meta = CATEGORY_META[project.category];
          return (
            <motion.button
              key={project.id}
              type="button"
              onClick={() => {
                if (!dragged.current) onOpen(project);
              }}
              aria-label={`Lihat detail: ${project.title}`}
              data-cursor="view"
              initial={reduce ? false : { opacity: 0, scale: 0.4, rotate: rotate * 4, y: 80 }}
              animate={{ opacity: 1, scale: 1, rotate, y: 0 }}
              whileHover={{ scale: 1.07, rotate: 0, zIndex: 20, transition: { type: "spring", stiffness: 300, damping: 20 } }}
              transition={{ type: "spring", stiffness: 160, damping: 18, delay: Math.min(index * 0.03, 0.9) }}
              style={{ left, top }}
              className="absolute w-[260px] rounded-md bg-canvas-raised p-2 pb-3 text-left shadow-glass-lg ring-1 ring-glass-border"
            >
              <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 -rotate-3 bg-accent/35 backdrop-blur-sm" />
              <span className="relative block aspect-[4/3] overflow-hidden rounded-sm bg-ink/5">
                <SafeImage
                  src={project.cover}
                  alt=""
                  fill
                  sizes="260px"
                  draggable={false}
                  className="pointer-events-none object-cover"
                  fallback={<MediaFallback category={project.category} />}
                />
              </span>
              <span className="mt-2 flex items-center justify-between gap-2 px-1">
                <span className="truncate font-accent text-lg italic leading-tight text-ink">{project.title}</span>
                <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[0.6rem] font-bold text-accent">{meta.shortLabel}</span>
              </span>
            </motion.button>
          );
        })}
      </motion.div>

      {/* Petunjuk */}
      <AnimatePresence>
        {hint && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="glass-pill pointer-events-none absolute left-4 top-4 gap-2 text-xs"
          >
            <Move className="size-4 text-accent" aria-hidden />
            Seret untuk menjelajah · <kbd className="kbd">Ctrl</kbd> + scroll untuk zoom
          </motion.p>
        )}
      </AnimatePresence>

      {/* Kontrol zoom */}
      <div className="glass-pill absolute bottom-4 right-4 gap-1 p-1">
        <button type="button" onClick={() => zoomTo(zoom * 0.8)} aria-label="Perkecil" className="grid size-9 place-items-center rounded-full hover:bg-accent/10">
          <Minus className="size-4" aria-hidden />
        </button>
        <span className="w-12 text-center font-mono text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => zoomTo(zoom * 1.25)} aria-label="Perbesar" className="grid size-9 place-items-center rounded-full hover:bg-accent/10">
          <Plus className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => {
            const fit = Math.min(viewport.w / boardW, viewport.h / boardH);
            animate(x, (viewport.w - boardW * fit) / 2);
            animate(y, (viewport.h - boardH * fit) / 2);
            animate(scale, fit);
            setZoom(fit);
          }}
          aria-label="Tampilkan semua"
          className="grid size-9 place-items-center rounded-full hover:bg-accent/10"
        >
          <Maximize className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/* ==================================================================
 * Modal / Lightbox kaca
 * ================================================================== */
function MediaViewer({
  project,
  images,
  index,
  onIndexChange,
}: {
  project: PortfolioProject;
  images: AssetPath[];
  index: number;
  onIndexChange: (index: number) => void;
}) {
  const current = images[index];

  if (isVideoProject(project)) {
    const embed = project.videoUrl.startsWith("https://") ? toEmbedUrl(project.videoUrl) : null;
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-[1.6rem] bg-black">
        {embed ? (
          <iframe
            src={embed}
            title={project.title}
            className="absolute inset-0 size-full"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            src={project.videoUrl.startsWith("/") ? assetUrl(project.videoUrl as AssetPath) : project.videoUrl}
            poster={project.cover.startsWith("https://cdn.sanity.io/") ? `${project.cover}?w=1280&auto=format` : assetUrl(project.cover)}
            controls
            playsInline
            preload="metadata"
            className="absolute inset-0 size-full object-contain"
          >
            Browser Anda tidak mendukung pemutar video.
          </video>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.6rem] bg-ink/5 lg:aspect-auto lg:h-[min(62dvh,40rem)]">
          <motion.div
            key={current}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0"
          >
            <SafeImage
              src={current}
              alt={`${project.alt} — gambar ${index + 1} dari ${images.length}`}
              fill
              sizes="(min-width: 1024px) 60vw, 95vw"
              className="object-contain"
              fallback={<MediaFallback category={project.category} large />}
            />
          </motion.div>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => onIndexChange((index - 1 + images.length) % images.length)}
              aria-label="Gambar sebelumnya"
              className="glass-pill absolute left-3 top-1/2 -mt-[22px] w-11 px-0"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onIndexChange((index + 1) % images.length)}
              aria-label="Gambar berikutnya"
              className="glass-pill absolute right-3 top-1/2 -mt-[22px] w-11 px-0"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-canvas/80 px-3 py-1 text-xs font-bold tabular-nums text-ink backdrop-blur-md">
              {index + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]" aria-label="Thumbnail galeri">
          {images.map((image, thumbIndex) => (
            <li key={image} className="shrink-0">
              <button
                type="button"
                onClick={() => onIndexChange(thumbIndex)}
                aria-label={`Tampilkan gambar ${thumbIndex + 1}`}
                aria-current={thumbIndex === index ? "true" : undefined}
                className={`relative block size-16 overflow-hidden rounded-xl border-2 transition-[border-color,opacity] ${
                  thumbIndex === index ? "border-accent" : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                <SafeImage
                  src={image}
                  alt=""
                  fill
                  sizes="64px"
                  className="object-cover"
                  fallback={<MediaFallback category={project.category} />}
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProjectModal({ project, onClose }: { project: PortfolioProject; onClose: () => void }) {
  const images = useMemo(() => getProjectImages(project), [project]);
  const [index, setIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const meta = CATEGORY_META[project.category];

  // Kunci scroll halaman, fokus awal, dan kembalikan fokus saat ditutup
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    const lenis = getLenis();
    lenis?.stop();
    closeRef.current?.focus();
    return () => {
      root.style.overflow = previousOverflow;
      lenis?.start();
      previouslyFocused?.focus();
    };
  }, []);

  // Esc, panah kiri/kanan, dan focus trap
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (images.length > 1 && !isVideoProject(project)) {
        if (event.key === "ArrowRight") setIndex((value) => (value + 1) % images.length);
        if (event.key === "ArrowLeft") setIndex((value) => (value - 1 + images.length) % images.length);
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), iframe, video, [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [images.length, onClose, project]);

  return (
    <motion.div
      className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Tutup detail proyek"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-canvas/70 backdrop-blur-md"
      />

      <motion.div
        ref={dialogRef}
        role="dialog"
        data-lenis-prevent
        aria-modal="true"
        aria-labelledby={titleId}
        initial={{ opacity: 0, y: 40, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
        className="glass-panel-lg relative flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-b-none bg-canvas/85 sm:rounded-5xl lg:grid lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="glass-pill absolute right-3 top-3 z-10 w-11 px-0"
        >
          <X className="size-5" aria-hidden />
        </button>

        {/* ---------- Media ---------- */}
        <div className="shrink-0 p-3 sm:p-4">
          <MediaViewer project={project} images={images} index={index} onIndexChange={setIndex} />
        </div>

        {/* ---------- Detail ---------- */}
        <div className="min-h-0 overflow-y-auto px-5 pb-6 pt-2 sm:px-6 lg:pt-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-bold text-accent ring-1 ring-inset ring-accent/25">
            <meta.icon className="size-3.5" aria-hidden />
            {meta.label}
          </span>

          <h3 id={titleId} className="mt-3 font-display text-display-md uppercase text-ink">
            {project.title}
          </h3>
          {project.client && <p className="mt-2 text-sm font-semibold text-ink-muted">Klien: {project.client}</p>}
          {project.summary && <p className="mt-4 text-pretty leading-relaxed text-ink-muted">{project.summary}</p>}

          {/* Meta */}
          <dl className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-glass-border bg-glass p-3">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-ink-subtle">
                <CalendarDays className="size-3.5" aria-hidden />
                Tahun
              </dt>
              <dd className="mt-1 font-display text-lg font-black text-ink">{project.year ?? "—"}</dd>
            </div>
            <div className="rounded-2xl border border-glass-border bg-glass p-3">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-ink-subtle">
                <UserRound className="size-3.5" aria-hidden />
                Peran
              </dt>
              <dd className="mt-1 text-sm font-bold leading-snug text-ink">{project.role ?? "—"}</dd>
            </div>
          </dl>

          {project.tools && project.tools.length > 0 && (
            <div className="mt-6">
              <h4 className="eyebrow flex items-center gap-2">
                <Wrench className="size-3.5" aria-hidden />
                Tools
              </h4>
              <ul className="mt-3 flex flex-wrap gap-2">
                {project.tools.map((tool) => (
                  <li
                    key={tool}
                    className="rounded-full border border-glass-border bg-glass px-3 py-1.5 text-xs font-semibold text-ink"
                  >
                    {tool}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {project.highlights && project.highlights.length > 0 && (
            <div className="mt-6">
              <h4 className="eyebrow">Highlights</h4>
              <ul className="mt-3 space-y-2">
                {project.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2.5 text-sm text-ink">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
                      <Check className="size-3" aria-hidden />
                    </span>
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {project.link && (
            <a
              href={project.link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-pill-accent mt-8 w-full sm:w-auto"
            >
              {project.link.label}
              <ArrowUpRight className="size-4" aria-hidden />
            </a>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ==================================================================
 * PORTFOLIO SECTION
 * ================================================================== */
export default function Portfolio({ projects = defaultProjects }: { projects?: readonly PortfolioProject[] }) {
  const [activeTab, setActiveTab] = useState<PortfolioTabValue>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<PortfolioProject | null>(null);
  const [view, setView] = useState<"grid" | "canvas">("grid");
  const panelId = useId();

  // Bisa dibuka dari command palette / terminal
  useEffect(() => {
    const onView = (event: Event) => setView((event as CustomEvent<"grid" | "canvas">).detail);
    window.addEventListener(EVT_PORTFOLIO_VIEW, onView);
    return () => window.removeEventListener(EVT_PORTFOLIO_VIEW, onView);
  }, []);
  const mounted = useMounted();

  const counts = useMemo(() => {
    const result = {} as Record<PortfolioTabValue, number>;
    for (const tab of PORTFOLIO_TAB_GROUPS) result[tab.value] = getProjectsForTab(tab, projects).length;
    return result;
  }, [projects]);

  const filtered = useMemo(() => {
    const group = PORTFOLIO_TAB_GROUPS.find((tab) => tab.value === activeTab) ?? PORTFOLIO_TAB_GROUPS[0];
    return getProjectsForTab(group, projects);
  }, [activeTab, projects]);

  const visible = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visible.length;

  const handleTabChange = (value: PortfolioTabValue) => {
    setActiveTab(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleClose = useCallback(() => setSelected(null), []);

  return (
    <MotionConfig reducedMotion="user">
      <section id="projects" aria-labelledby="projects-title" className="relative isolate overflow-x-clip py-20 lg:py-28">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="paint-splatter -left-20 top-40 w-72 sm:w-96" />
          <div className="paint-splatter-streak paint-splatter-ink bottom-24 right-[-4rem] w-[26rem] opacity-[0.1]" />
        </div>

        <div className="container xl:pr-24">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading data={projectsHeading} titleId="projects-title" />
            <p className="max-w-xs text-sm text-ink-muted lg:text-right">
              <span className="font-display text-3xl font-black text-ink">{counts.all}</span>
              <span className="text-accent">+</span> karya dari {PORTFOLIO_TAB_GROUPS.length - 1} bidang kreatif & teknis.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            className="mt-10"
          >
            <FilterTabs active={activeTab} counts={counts} onChange={handleTabChange} panelId={panelId} />
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="hidden text-sm text-ink-muted sm:block">
                {view === "canvas" ? "Mode kanvas: jelajahi semua karya seperti papan kerja desainer." : "Coba mode kanvas untuk melihat semua karya sekaligus."}
              </p>
              <div role="radiogroup" aria-label="Tampilan karya" className="glass-pill ml-auto gap-0 p-1">
                {(
                  [
                    ["grid", "Grid", LayoutGrid],
                    ["canvas", "Kanvas", LayoutDashboard],
                  ] as const
                ).map(([value, label, Icon]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={view === value}
                    onClick={() => setView(value)}
                    className={`relative inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold uppercase tracking-wide transition-colors ${
                      view === value ? "text-accent-foreground" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {view === value && (
                      <motion.span layoutId="portfolio-view" className="absolute inset-0 rounded-[inherit] bg-accent" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
                    )}
                    <Icon className="relative size-4" aria-hidden />
                    <span className="relative">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          <div id={panelId} role="tabpanel" aria-labelledby={`tab-${activeTab}`} className="mt-8">
            {view === "canvas" ? (
              <CanvasView key={activeTab} projects={filtered} onOpen={setSelected} />
            ) : (
            <motion.ul layout className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence mode="popLayout" initial={false}>
                  {visible.map((project) => (
                    <ProjectCard key={project.id} project={project} onOpen={setSelected} />
                  ))}
                </AnimatePresence>
              </motion.ul>
            )}

            {filtered.length === 0 && (
              <p className="glass-panel mt-6 p-8 text-center text-ink-muted">Belum ada proyek di kategori ini.</p>
            )}

            {view === "grid" && remaining > 0 && (
              <div className="mt-10 flex justify-center">
                <motion.button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  className="glass-pill h-12 px-6 transition-[color,background-color,border-color,box-shadow]"
                >
                  Tampilkan lebih banyak
                  <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-bold text-accent">+{remaining}</span>
                  <ChevronDown className="size-4" aria-hidden />
                </motion.button>
              </div>
            )}
          </div>
        </div>

        {/* Portal ke <body> agar modal berada di atas navbar & dock (lepas dari stacking context section) */}
        {mounted &&
          createPortal(
            <AnimatePresence>
              {selected && <ProjectModal key={selected.id} project={selected} onClose={handleClose} />}
            </AnimatePresence>,
            document.body,
          )}
      </section>
    </MotionConfig>
  );
}
