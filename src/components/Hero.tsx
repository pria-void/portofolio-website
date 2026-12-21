"use client";

import type { MouseEvent, PointerEvent } from "react";
import {
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
  type Variants,
} from "framer-motion";
import { ArrowDown, ArrowUpRight, UserRound } from "lucide-react";
import {
  hero,
  heroHighlights,
  profile,
  skillGroups,
  type CtaButton,
  type HeroHighlight,
  type Skill,
  techHero,
} from "@/data/portfolioData";
import { scrollToSection } from "@/hooks/useActiveSection";
import { useMounted } from "@/components/ThemeProvider";
import { SafeImage } from "@/components/SafeImage";
import { KineticGroup, KineticLine, Magnetic, ScrambleText } from "@/components/experience/Kinetic";
import { useBooted } from "@/lib/experience";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

/* ==================================================================
 * Variants animasi masuk
 * ================================================================== */
const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } },
};

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_OUT_EXPO } },
};

/** Reveal baris headline dari bawah (dibungkus overflow-hidden) */
const lineReveal: Variants = {
  hidden: { y: "110%" },
  show: { y: "0%", transition: { duration: 0.9, ease: EASE_OUT_EXPO } },
};

const CTA_CLASS: Record<CtaButton["variant"], string> = {
  accent: "glass-pill-accent",
  ink: "glass-pill-ink",
  glass: "glass-pill",
};

/* Ikon skill untuk "floating icon rectangle" di sekitar karakter */
const FLOATING_SKILL_NAMES = ["Figma", "Next.js", "CapCut"] as const;
const floatingSkills: Skill[] = FLOATING_SKILL_NAMES.map((name) =>
  skillGroups.flatMap((group) => group.skills).find((skill) => skill.name === name),
).filter((skill): skill is Skill => skill !== undefined);

/* ==================================================================
 * Komponen kecil
 * ================================================================== */
function AvailabilityBadge() {
  return (
    <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-glass-border bg-glass px-3.5 text-xs font-semibold text-ink shadow-glass backdrop-blur-xl">
      <span className="relative flex size-2" aria-hidden>
        {profile.availability.open && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
        )}
        <span className={`relative inline-flex size-2 rounded-full ${profile.availability.open ? "bg-accent" : "bg-ink-subtle"}`} />
      </span>
      {profile.availability.label}
    </span>
  );
}

function CtaLink({ cta }: { cta: CtaButton }) {
  const Icon = cta.icon;
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!cta.external) scrollToSection(event, cta.href);
  };

  return (
    <motion.a
      href={cta.href}
      onClick={handleClick}
      target={cta.external ? "_blank" : undefined}
      rel={cta.external ? "noopener noreferrer" : undefined}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 400, damping: 24 }}
      className={`${CTA_CLASS[cta.variant]} group h-12 px-6 text-[0.95rem] transition-[color,background-color,border-color,box-shadow]`}
    >
      {Icon && <Icon className="size-4" aria-hidden />}
      {cta.label}
      <ArrowUpRight
        className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        aria-hidden
      />
    </motion.a>
  );
}

/** Kotak ikon kaca melayang dengan kedalaman parallax sendiri */
function FloatingChip({
  skill,
  className,
  x,
  y,
  floatDelay,
  allowMotion,
}: {
  skill: Skill;
  className: string;
  x: MotionValue<number>;
  y: MotionValue<number>;
  floatDelay: number;
  allowMotion: boolean;
}) {
  const Icon = skill.fallbackIcon;
  return (
    <motion.div style={{ x, y }} className={`pointer-events-none absolute z-20 ${className}`} aria-hidden>
      <motion.div
        initial={{ opacity: 0, scale: 0.6 }}
        animate={
          allowMotion
            ? { opacity: 1, scale: 1, y: [0, -8, 0] }
            : { opacity: 1, scale: 1 }
        }
        transition={{
          opacity: { duration: 0.6, delay: 0.8 + floatDelay },
          scale: { duration: 0.6, delay: 0.8 + floatDelay, ease: EASE_OUT_EXPO },
          y: { duration: 5 + floatDelay * 2, repeat: Infinity, ease: "easeInOut", delay: floatDelay },
        }}
        className="glass-icon size-14 rounded-2xl transition-[box-shadow,color]"
      >
        <SafeImage
          src={skill.icon}
          alt=""
          width={28}
          height={28}
          className="size-7 rounded-md object-contain"
          fallback={Icon ? <Icon className="size-6 text-accent" /> : <span className="font-display font-black">{skill.name.charAt(0)}</span>}
        />
      </motion.div>
    </motion.div>
  );
}

/** Fallback figur karakter bila file belum tersedia */
function CharacterFallback() {
  return (
    <div className="absolute inset-x-8 bottom-6 top-10 grid place-items-center rounded-5xl border border-dashed border-glass-border bg-glass">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="font-display text-[clamp(5rem,14vw,9rem)] font-black leading-none text-ink/10">
          {profile.shortName.charAt(0)}
        </span>
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink-subtle">
          <UserRound className="size-4" aria-hidden />
          {profile.role}
        </span>
      </div>
    </div>
  );
}

/** Kartu highlight di panel kaca bawah */
function HighlightCard({ item }: { item: HeroHighlight }) {
  const Icon = item.icon;
  const iconTile = (
    <span className="grid size-12 place-items-center rounded-2xl bg-accent/10 text-accent ring-1 ring-inset ring-accent/25">
      <Icon className="size-5" aria-hidden />
    </span>
  );

  return (
    <motion.a
      href={item.href}
      onClick={(event) => scrollToSection(event, item.href)}
      variants={fadeUp}
      whileHover={{ y: -2 }}
      className="group flex items-center gap-4 rounded-[2rem] p-3 transition-colors duration-300 hover:bg-accent/5 md:p-4"
    >
      <span className="relative flex shrink-0 items-center">
        <SafeImage
          src={item.thumbnail}
          alt=""
          width={48}
          height={48}
          className="size-12 rounded-2xl object-cover ring-2 ring-canvas"
          fallback={iconTile}
        />
        {item.thumbnail && (
          <span className="absolute -bottom-1.5 -right-1.5 grid size-6 place-items-center rounded-lg bg-canvas text-accent shadow-glass ring-1 ring-glass-border">
            <Icon className="size-3.5" aria-hidden />
          </span>
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <strong className="font-display text-2xl font-black leading-none text-ink">{item.value}</strong>
          <span className="text-sm font-bold text-ink">{item.label}</span>
        </span>
        <span className="mt-1 line-clamp-2 block text-sm leading-snug text-ink-muted">{item.description}</span>
      </span>

      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-canvas transition-colors duration-300 group-hover:bg-accent group-hover:text-accent-foreground"
      >
        <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
      </span>
    </motion.a>
  );
}

/* ==================================================================
 * HERO
 * ================================================================== */
export default function Hero() {
  const mounted = useMounted();
  const prefersReduced = useReducedMotion();
  // Sebelum mount = false di server & client → markup hidrasi identik
  const allowMotion = mounted && !prefersReduced;
  // Animasi masuk menunggu layar boot selesai
  const booted = useBooted();

  /* ---------- Posisi kursor ter-normalisasi (-0.5 … 0.5) ---------- */
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springConfig = { stiffness: 120, damping: 18, mass: 0.6 };
  const sx = useSpring(pointerX, springConfig);
  const sy = useSpring(pointerY, springConfig);

  /* ---------- 3D tilt figur ---------- */
  const rotateY = useTransform(sx, [-0.5, 0.5], [-14, 14]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [10, -10]);

  /* ---------- Drop-shadow dinamis (arah bayangan berlawanan kursor) ---------- */
  const characterFilter = useTransform([sx, sy], ([x, y]: number[]) => {
    const offsetX = (-x * 28).toFixed(1);
    const offsetY = (26 - y * 12).toFixed(1);
    return [
      `drop-shadow(${offsetX}px ${offsetY}px 28px rgb(var(--character-shadow-rgb) / var(--character-shadow-alpha)))`,
      `drop-shadow(0px 0px 22px rgb(var(--color-accent) / var(--character-rim-alpha)))`,
    ].join(" ");
  });

  /* ---------- Lapisan parallax (kedalaman berbeda) ---------- */
  const farX = useTransform(sx, (v) => v * -36);
  const farY = useTransform(sy, (v) => v * -24);
  const midX = useTransform(sx, (v) => v * 18);
  const midY = useTransform(sy, (v) => v * 14);
  const nearX = useTransform(sx, (v) => v * 44);
  const nearY = useTransform(sy, (v) => v * 30);
  const figureX = useTransform(sx, (v) => v * 12);

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!allowMotion || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const [primaryCta, secondaryCta] = hero.ctas;

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="home"
        aria-labelledby="hero-title"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative isolate overflow-x-clip pb-16 pt-28 sm:pt-32 lg:pb-24 lg:pt-36"
      >
        {/* ---------- Latar: cahaya aksen & grain ---------- */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-40 right-[-10%] size-[42rem] rounded-full bg-accent/10 blur-3xl" />
          <div className="absolute bottom-0 left-[-15%] size-[30rem] rounded-full bg-ink/[0.04] blur-3xl" />
          <div className="bg-grain absolute inset-0 opacity-60" />
        </div>

        <div className="container xl:pr-24">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
            {/* ======================= KOLOM KIRI ======================= */}
            <motion.div
              variants={container}
              initial="hidden"
              animate={booted ? "show" : "hidden"}
              className="relative z-10 lg:col-span-7"
            >
              <motion.div variants={fadeUp}>
                <AvailabilityBadge />
              </motion.div>

              <motion.p variants={fadeUp} className="eyebrow mt-6">
                <span className="designer-only">
                  <ScrambleText text={hero.eyebrow} active={booted} delay={300} />
                </span>
                <span className="tech-only">
                  <ScrambleText text={techHero.eyebrow} active={booted} delay={300} />
                </span>
              </motion.p>

              <KineticGroup>
                <h1 id="hero-title" className="mt-4 font-display text-display-xl uppercase text-ink">
                  {hero.headlineLines.map((line, index) => (
                    <span key={line} className="block overflow-hidden pb-[0.06em]">
                      <motion.span variants={lineReveal} className="block">
                        <span className="designer-only">
                          <KineticLine text={line} />
                        </span>
                        <span className="tech-only">
                          <KineticLine text={techHero.headlineLines[index] ?? line} />
                        </span>
                      </motion.span>
                    </span>
                  ))}
                  <span className="block overflow-hidden pb-[0.12em]">
                    <motion.span variants={lineReveal} className="headline-accent block normal-case">
                      <span className="designer-only">{hero.accentWord}</span>
                      <span className="tech-only">{techHero.accentWord}</span>
                    </motion.span>
                  </span>
                </h1>
              </KineticGroup>

              <motion.p
                variants={fadeUp}
                className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-ink-muted sm:text-lg"
              >
                <span className="designer-only">{hero.description}</span>
                <span className="tech-only">{techHero.description}</span>
              </motion.p>

              <motion.p variants={fadeUp} className="mt-3 text-sm font-semibold text-ink">
                {profile.name}
                <span className="mx-2 text-ink-subtle" aria-hidden>
                  /
                </span>
                <span className="text-ink-muted">{profile.role}</span>
              </motion.p>

              <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center gap-3">
                <Magnetic>
                  <CtaLink cta={primaryCta} />
                </Magnetic>
                <Magnetic strength={0.25}>
                  <CtaLink cta={secondaryCta} />
                </Magnetic>
              </motion.div>
            </motion.div>

            {/* ======================= KOLOM KANAN ====================== */}
            <div className="relative lg:col-span-5">
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={booted ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.94 }}
                transition={{ duration: 1, delay: 0.2, ease: EASE_OUT_EXPO }}
                className="relative mx-auto aspect-[4/5] w-full max-w-[26rem] lg:max-w-none"
                style={{ perspective: 1200 }}
              >
                {/* Lapisan jauh: bercak cat biru besar */}
                <motion.div style={{ x: farX, y: farY }} className="pointer-events-none absolute inset-0" aria-hidden>
                  <div className={`paint-splatter ${booted ? "animate-splatter-in" : "invisible"} -right-[12%] top-[2%] w-[85%]`} />
                  <div
                    className={`paint-splatter-streak ${booted ? "animate-splatter-in" : "invisible"} -left-[18%] bottom-[18%] w-[70%]`}
                    style={{ animationDelay: "0.25s" }}
                  />
                </motion.div>

                {/* Lapisan tengah: bercak tinta kontras (hitam di light, putih di dark) */}
                <motion.div style={{ x: midX, y: midY }} className="pointer-events-none absolute inset-0" aria-hidden>
                  <div
                    className={`paint-splatter paint-splatter-ink ${booted ? "animate-splatter-in" : "invisible"} left-[4%] top-[8%] w-[38%] opacity-[0.14] dark:opacity-[0.16]`}
                    style={{ animationDelay: "0.4s" }}
                  />
                  <div
                    className={`paint-splatter-streak paint-splatter-ink ${booted ? "animate-splatter-in" : "invisible"} bottom-[6%] right-[-6%] w-[45%] opacity-[0.12]`}
                    style={{ animationDelay: "0.5s" }}
                  />
                </motion.div>

                {/* Panel kaca di belakang figur */}
                <div className="glass-panel absolute inset-x-[8%] bottom-[4%] top-[18%] rounded-6xl" aria-hidden>
                  <span className="absolute left-6 top-6 eyebrow">{hero.sideNotes.join(" · ")}</span>
                </div>

                {/* Bayangan lantai — mengecil saat figur naik */}
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-[3%] mx-auto h-6 w-[55%] rounded-[50%] bg-ink/25 blur-xl dark:bg-black/70"
                  animate={allowMotion ? { scaleX: [1, 0.86, 1], opacity: [0.9, 0.6, 0.9] } : undefined}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                />

                {/* Figur karakter: tilt 3D + floating + drop-shadow dinamis */}
                <motion.div
                  style={{
                    rotateX: allowMotion ? rotateX : 0,
                    rotateY: allowMotion ? rotateY : 0,
                    x: allowMotion ? figureX : 0,
                    transformStyle: "preserve-3d",
                  }}
                  className="absolute inset-0 z-10 will-change-transform"
                >
                  <motion.div
                    animate={allowMotion ? { y: [0, -14, 0] } : undefined}
                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute inset-0"
                  >
                    <motion.div style={{ filter: characterFilter }} className="persona-image absolute inset-x-[2%] bottom-[5%] top-0">
                      <SafeImage
                        src={profile.images.heroCharacter}
                        alt={`Ilustrasi karakter ${profile.name}`}
                        fill
                        sizes="(min-width: 1024px) 40vw, (min-width: 640px) 26rem, 90vw"
                        loading="eager"
                        fetchPriority="high"
                        className="select-none object-contain object-bottom"
                        draggable={false}
                        fallback={<CharacterFallback />}
                      />
                    </motion.div>
                  </motion.div>
                </motion.div>

                {/* HUD hologram — hanya di mode TECH */}
                <div aria-hidden className="tech-only pointer-events-none absolute inset-x-[4%] bottom-[4%] top-[6%] z-20 font-mono text-[0.62rem] uppercase tracking-widest text-accent">
                  {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map((corner) => (
                    <span key={corner} className={`absolute size-6 border-accent ${corner}`} />
                  ))}
                  <span className="scan-line absolute inset-x-0 h-px bg-accent shadow-[0_0_12px_2px_rgb(var(--color-accent)/0.7)]" />
                  <span className="absolute left-3 top-3">subject: {profile.shortName}</span>
                  <span className="absolute right-3 top-3 animate-pulse">● rec</span>
                  <span className="absolute bottom-3 left-3">scan 98.6% · id verified</span>
                  <span className="absolute bottom-3 right-3">[it_support]</span>
                </div>

                {/* Lapisan dekat: ikon kaca melayang */}
                {floatingSkills[0] && (
                  <FloatingChip skill={floatingSkills[0]} x={nearX} y={nearY} floatDelay={0} allowMotion={allowMotion} className="left-[-2%] top-[30%]" />
                )}
                {floatingSkills[1] && (
                  <FloatingChip skill={floatingSkills[1]} x={midX} y={midY} floatDelay={0.6} allowMotion={allowMotion} className="right-[-2%] top-[14%]" />
                )}
                {floatingSkills[2] && (
                  <FloatingChip skill={floatingSkills[2]} x={nearX} y={farY} floatDelay={1.2} allowMotion={allowMotion} className="bottom-[16%] right-[2%]" />
                )}
              </motion.div>

              {/* Catatan vertikal ala editorial (desktop lebar) */}
              <motion.ul
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.1, duration: 0.8 }}
                className="absolute -left-10 bottom-10 hidden flex-col gap-3 xl:flex"
                aria-hidden
              >
                {hero.sideNotes.map((note) => (
                  <li key={note} className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-ink-subtle">
                    <span className="h-px w-4 bg-ink-subtle/60" />
                    {note}
                  </li>
                ))}
              </motion.ul>
            </div>
          </div>

          {/* ================ PANEL KACA HIGHLIGHT BAWAH ================ */}
          <motion.div
            variants={container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.3 }}
            className="relative mt-16 lg:mt-20"
          >
            {/* Tombol bulat tengah — "notch" ala Referensi 1 (wrapper memegang posisi, motion memegang animasi) */}
            <div className="absolute left-1/2 top-0 z-10 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
              <motion.a
                href="#about"
                onClick={(event) => scrollToSection(event, "#about")}
                variants={fadeUp}
                whileHover={{ y: 3 }}
                aria-label="Gulir ke bagian About"
                className="glass-panel grid size-14 place-items-center rounded-full text-ink transition-colors hover:text-accent"
              >
                <ArrowDown className="size-5" aria-hidden />
              </motion.a>
            </div>

            <div className="glass-panel-lg grid gap-1 rounded-[2.5rem] p-2 lg:grid-cols-3 lg:gap-0 lg:divide-x lg:divide-glass-border lg:rounded-full lg:px-4">
              {heroHighlights.map((item) => (
                <div key={item.id} className="lg:px-2">
                  <HighlightCard item={item} />
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
