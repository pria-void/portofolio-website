"use client";

import { useMemo, useRef } from "react";
import { MotionConfig, motion, useScroll, useSpring, useTransform, type Variants } from "framer-motion";
import {
  Award,
  Building2,
  CalendarDays,
  GraduationCap,
  HeartHandshake,
  ImageOff,
  Presentation,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { getSortedTimeline, journeyHeading, type TimelineBadge, type TimelineItem } from "@/data/portfolioData";
import { SafeImage } from "@/components/SafeImage";
import { SectionHeading } from "@/components/SectionHeading";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const BADGE_ICON: Record<TimelineBadge, LucideIcon> = {
  Workshop: Presentation,
  Pelatihan: GraduationCap,
  "Kegiatan Sosial": HeartHandshake,
  Pencapaian: Trophy,
  Sertifikasi: Award,
};


/* ==================================================================
 * Kartu timeline
 * ================================================================== */
function PhotoFallback() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-accent/10 via-glass to-ink/5">
      <span className="flex flex-col items-center gap-2 text-ink-subtle">
        <ImageOff className="size-7" aria-hidden />
        <span className="text-xs font-semibold uppercase tracking-[0.18em]">Dokumentasi</span>
      </span>
    </div>
  );
}

function TimelineCard({ item, side }: { item: TimelineItem; side: "left" | "right" }) {
  const BadgeIcon = BADGE_ICON[item.badge];

  const cardVariants: Variants = {
    hidden: { opacity: 0, x: side === "left" ? -40 : 40, y: 16 },
    show: { opacity: 1, x: 0, y: 0, transition: { duration: 0.7, ease: EASE_OUT_EXPO } },
  };

  return (
    <motion.article
      variants={cardVariants}
      whileHover={{ y: -4 }}
      className="glass-panel group overflow-hidden p-2 hover:border-accent/40 hover:shadow-glass-lg"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[1.6rem] bg-ink/5">
        <SafeImage
          src={item.image}
          alt={`Dokumentasi: ${item.title}`}
          fill
          sizes="(min-width: 768px) 40vw, 90vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          fallback={<PhotoFallback />}
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-canvas/80 px-2.5 py-1 text-[0.7rem] font-bold text-accent backdrop-blur-md">
          <BadgeIcon className="size-3.5" aria-hidden />
          {item.badge}
        </span>
      </div>

      <div className="px-3 pb-3 pt-4 sm:px-4">
        {/* Periode tampil di kartu pada mobile; di desktop pindah ke sisi seberang */}
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent md:hidden">
          <CalendarDays className="size-3.5" aria-hidden />
          {item.period}
        </p>
        <h3 className="mt-1 font-display text-xl font-black leading-tight tracking-tight text-ink md:mt-0">
          {item.title}
        </h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-ink-muted">
          <Building2 className="size-3.5 shrink-0" aria-hidden />
          {item.organization}
        </p>
        <p className="mt-3 text-pretty text-sm leading-relaxed text-ink-muted">{item.description}</p>
      </div>
    </motion.article>
  );
}

/* ==================================================================
 * Satu baris timeline (titik + kartu + periode)
 * ================================================================== */
function TimelineRow({ item, index, total }: { item: TimelineItem; index: number; total: number }) {
  const side: "left" | "right" = index % 2 === 0 ? "left" : "right";

  return (
    <motion.li
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.25 }}
      className="relative grid pl-14 md:grid-cols-2 md:gap-20 md:pl-0"
    >
      {/* Titik pada garis — menyala saat masuk viewport */}
      <span
        aria-hidden
        className="absolute left-5 top-8 z-10 grid size-5 -translate-x-1/2 place-items-center rounded-full border border-glass-border bg-canvas shadow-glass md:left-1/2"
      >
        <motion.span
          variants={{
            hidden: { scale: 0.3, opacity: 0.3 },
            show: { scale: 1, opacity: 1, transition: { duration: 0.5, delay: 0.15 } },
          }}
          className="size-2.5 rounded-full bg-accent shadow-glow"
        />
      </span>

      {/* Kartu */}
      <div className={side === "left" ? "md:col-start-1" : "md:col-start-2"}>
        <TimelineCard item={item} side={side} />
      </div>

      {/* Periode besar ala editorial — sisi seberang (desktop) */}
      <motion.div
        variants={{
          hidden: { opacity: 0, y: 12 },
          show: { opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.1, ease: EASE_OUT_EXPO } },
        }}
        className={`hidden pt-5 md:row-start-1 md:block ${
          side === "left" ? "md:col-start-2 md:text-left" : "md:col-start-1 md:text-right"
        }`}
      >
        <p className="font-display text-4xl font-black uppercase leading-none tracking-tight text-ink lg:text-5xl">
          {item.period}
        </p>
        <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink-subtle">
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </p>
      </motion.div>
    </motion.li>
  );
}

/* ==================================================================
 * TIMELINE SECTION
 * ================================================================== */
export default function Timeline({ timeline: source }: { timeline?: readonly TimelineItem[] }) {
  const items = useMemo(() => getSortedTimeline("desc", source), [source]);
  const listRef = useRef<HTMLOListElement>(null);

  // Progres guliran khusus area daftar → garis menyala mengikuti scroll
  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ["start 75%", "end 55%"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const glowOpacity = useTransform(progress, [0, 0.05, 1], [0, 1, 1]);

  return (
    <MotionConfig reducedMotion="user">
      <section id="journey" aria-labelledby="journey-title" className="relative isolate overflow-x-clip py-20 lg:py-28">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="paint-splatter right-[-6rem] top-20 w-80 sm:w-[24rem]" />
          <div className="paint-splatter-streak paint-splatter-ink bottom-32 left-[-8rem] w-[28rem] opacity-[0.1]" />
        </div>

        <div className="container xl:pr-24">
          <SectionHeading data={journeyHeading} titleId="journey-title" className="md:text-center md:[&_p]:mx-auto md:[&_.eyebrow]:justify-center" />

          <div className="relative mt-14 lg:mt-20">
            {/* Garis dasar (20%) */}
            <span aria-hidden className="absolute bottom-0 left-5 top-0 w-px -translate-x-1/2 bg-glass-border md:left-1/2" />

            {/* Garis progres (10% aksen) */}
            <motion.span
              aria-hidden
              style={{ scaleY: progress, opacity: glowOpacity, x: "-50%" }}
              className="absolute bottom-0 left-5 top-0 w-[3px] origin-top rounded-full bg-accent shadow-glow md:left-1/2"
            />

            <ol ref={listRef} className="relative flex flex-col gap-12 md:gap-16">
              {items.map((item, index) => (
                <TimelineRow key={item.id} item={item} index={index} total={items.length} />
              ))}
            </ol>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
