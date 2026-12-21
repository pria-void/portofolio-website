"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { Cable, Cloud, Cpu, HardDrive, MemoryStick, Monitor, Power, Wrench, Zap, type LucideIcon } from "lucide-react";

/* ==================================================================
 * HardwareLab — PC "terburai" (exploded view) yang merakit diri saat
 * di-scroll. Tiap komponen = satu keahlian IT & hardware. Hover/fokus
 * komponen → detail muncul di panel kiri. Tombol "Bongkar" membuka lagi.
 * ================================================================== */

interface Part {
  id: string;
  label: string;
  skill: string;
  detail: string;
  icon: LucideIcon;
  /** posisi terpasang (persen dari kotak) */
  box: { left: number; top: number; width: number; height: number };
  /** offset saat terburai (px pada lebar acuan 480) */
  burst: { x: number; y: number; rotate: number };
}

const PARTS: readonly Part[] = [
  {
    id: "board",
    label: "Motherboard",
    skill: "Perakitan & Perbaikan PC",
    detail: "Merakit PC dari nol, memilih komponen yang kompatibel, dan mengganti part yang rusak.",
    icon: Wrench,
    box: { left: 10, top: 9, width: 62, height: 68 },
    burst: { x: -30, y: -10, rotate: -4 },
  },
  {
    id: "cpu",
    label: "CPU & Cooler",
    skill: "Diagnosa performa",
    detail: "Membaca suhu & beban, mengganti thermal paste, dan menemukan penyebab PC lambat atau mati sendiri.",
    icon: Cpu,
    box: { left: 30, top: 15, width: 22, height: 20 },
    burst: { x: -60, y: -150, rotate: -14 },
  },
  {
    id: "ram",
    label: "RAM",
    skill: "Upgrade & memory test",
    detail: "Upgrade kapasitas memori dan menguji RAM bermasalah dengan MemTest & Windows Memory Diagnostic.",
    icon: MemoryStick,
    box: { left: 56, top: 12, width: 10, height: 27 },
    burst: { x: 150, y: -110, rotate: 22 },
  },
  {
    id: "gpu",
    label: "GPU",
    skill: "Windows · Driver",
    detail: "Instalasi driver yang tepat, optimasi Windows, dan mengatasi blue screen akibat driver.",
    icon: Monitor,
    box: { left: 12, top: 47, width: 58, height: 13 },
    burst: { x: -170, y: 40, rotate: -10 },
  },
  {
    id: "ssd",
    label: "SSD / Storage",
    skill: "Instalasi OS · Linux",
    detail: "Instalasi & dual-boot Windows/Linux, partisi disk, cloning, dan penyelamatan data.",
    icon: HardDrive,
    box: { left: 20, top: 65, width: 26, height: 5 },
    burst: { x: -90, y: 150, rotate: 16 },
  },
  {
    id: "psu",
    label: "Power Supply",
    skill: "Kelistrikan & daya",
    detail: "Mendiagnosa PC yang tidak mau menyala: tes PSU, kabel, dan tombol power.",
    icon: Zap,
    box: { left: 10, top: 81, width: 40, height: 13 },
    burst: { x: 60, y: 190, rotate: 6 },
  },
  {
    id: "lan",
    label: "LAN / Network",
    skill: "Jaringan & LAN",
    detail: "Crimping kabel RJ45, setting IP & router, sharing printer, dan troubleshooting koneksi.",
    icon: Cable,
    box: { left: 76, top: 12, width: 14, height: 26 },
    burst: { x: 190, y: 10, rotate: 14 },
  },
  {
    id: "cloud",
    label: "Cloud",
    skill: "Cloud Services",
    detail: "Backup & sinkronisasi data ke penyimpanan cloud agar file aman dan bisa diakses di mana saja.",
    icon: Cloud,
    box: { left: 66, top: 70, width: 24, height: 18 },
    burst: { x: 170, y: 150, rotate: -12 },
  },
];

export default function HardwareLab() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string>("board");
  const [manualBurst, setManualBurst] = useState(false);
  const [poweredOn, setPoweredOn] = useState(false);
  const k = useMotionValue(1);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "center center"] });
  const assembledScroll = useTransform(scrollYProgress, [0.15, 0.95], [0, 1], { clamp: true });
  const burstOverride = useMotionValue(1);
  const reduce = useReducedMotion();
  // Reduced motion: langsung terpasang (hanya tombol Bongkar yang mengubahnya)
  const target = useTransform([assembledScroll, burstOverride], ([a, b]: number[]) => (reduce ? b : a * b));
  const assembled = useSpring(target, { stiffness: 90, damping: 20 });
  const caseOpacity = useTransform(assembled, [0, 0.6], [0.25, 1]);

  useMotionValueEvent(assembled, "change", (value) => setPoweredOn(value > 0.97));

  useEffect(() => {
    burstOverride.set(manualBurst ? 0 : 1);
  }, [manualBurst, burstOverride]);

  // Skala offset terhadap lebar kotak (acuan 480px)
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => k.set(el.clientWidth / 480));
    observer.observe(el);
    return () => observer.disconnect();
  }, [k]);

  const active = PARTS.find((part) => part.id === activeId) ?? PARTS[0];

  return (
    <div ref={sectionRef} className="mt-20 grid items-center gap-10 lg:grid-cols-12">
      {/* ------------------------- Teks & detail ------------------------- */}
      <div className="lg:col-span-5">
        <p className="eyebrow flex items-center gap-3">
          <span className="text-accent">LAB</span>
          <span aria-hidden className="h-px w-10 bg-ink-subtle/50" />
          IT &amp; Hardware
        </p>
        <h3 className="mt-4 font-display text-display-md uppercase text-ink">
          Bongkar. Diagnosa.
          <span className="headline-accent block normal-case">Rakit ulang.</span>
        </h3>
        <p className="mt-4 max-w-md text-pretty text-ink-muted">
          Scroll untuk merakit PC ini. Arahkan kursor (atau tap) ke tiap komponen untuk melihat keahlian di baliknya.
        </p>

        <div className="glass-panel mt-6 min-h-[10.5rem] p-5" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-accent/10 text-accent ring-1 ring-inset ring-accent/30">
                  <active.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-ink-subtle">{active.label}</p>
                  <p className="font-display text-lg font-black text-ink">{active.skill}</p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{active.detail}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setManualBurst((value) => !value)}
            className="glass-pill-accent h-11 px-5 transition-[color,background-color,border-color,box-shadow]"
          >
            <Wrench className="size-4" aria-hidden />
            {manualBurst ? "Rakit kembali" : "Bongkar PC"}
          </button>
          <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-ink-muted">
            <span className={`size-2 rounded-full ${poweredOn ? "bg-emerald-400 shadow-[0_0_10px_#34d399]" : "bg-ink-subtle/50"}`} />
            {poweredOn ? "POST: all systems OK" : "Merakit…"}
          </span>
        </div>
      </div>

      {/* --------------------------- Ilustrasi --------------------------- */}
      <div className="lg:col-span-7">
        <div ref={boxRef} className="relative mx-auto aspect-[1/1.02] w-full max-w-[34rem]">
          {/* Casing */}
          <motion.div
            aria-hidden
            style={{ opacity: caseOpacity }}
            className="glass-panel-lg absolute inset-0 rounded-[2rem]"
          >
            <span className="absolute inset-3 rounded-[1.5rem] border border-dashed border-glass-border" />
            <span className="absolute right-5 top-5 flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className={`size-1.5 rounded-full ${poweredOn ? "bg-accent shadow-[0_0_8px_rgb(var(--color-accent))]" : "bg-ink/20"}`} />
              ))}
            </span>
            <span className="absolute bottom-5 right-5 grid size-9 place-items-center rounded-full border border-glass-border text-ink-subtle">
              <Power className={`size-4 ${poweredOn ? "text-accent" : ""}`} />
            </span>
          </motion.div>

          {PARTS.map((part, index) => (
            <PartView
              key={part.id}
              part={part}
              index={index}
              assembled={assembled}
              k={k}
              active={activeId === part.id}
              poweredOn={poweredOn}
              onActivate={() => setActiveId(part.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function PartView({
  part,
  index,
  assembled,
  k,
  active,
  poweredOn,
  onActivate,
}: {
  part: Part;
  index: number;
  assembled: MotionValue<number>;
  k: MotionValue<number>;
  active: boolean;
  poweredOn: boolean;
  onActivate: () => void;
}) {
  const x = useTransform([assembled, k], ([a, s]: number[]) => (1 - a) * part.burst.x * s);
  const y = useTransform([assembled, k], ([a, s]: number[]) => (1 - a) * part.burst.y * s);
  const rotate = useTransform(assembled, (a) => (1 - a) * part.burst.rotate);

  return (
    <motion.button
      type="button"
      onMouseEnter={onActivate}
      onFocus={onActivate}
      onClick={onActivate}
      aria-label={`${part.label}: ${part.skill}`}
      aria-pressed={active}
      style={{
        x,
        y,
        rotate,
        left: `${part.box.left}%`,
        top: `${part.box.top}%`,
        width: `${part.box.width}%`,
        height: `${part.box.height}%`,
        zIndex: part.id === "board" ? 1 : 2 + index,
      }}
      className={`hw-part absolute rounded-xl border text-left transition-[border-color,box-shadow,background-color] duration-300 ${
        active
          ? "border-accent bg-accent/15 shadow-[0_0_0_1px_rgb(var(--color-accent)/0.6),0_0_30px_-4px_rgb(var(--color-accent)/0.7)]"
          : "border-glass-border bg-canvas-raised/80 hover:border-accent/60"
      } backdrop-blur-md`}
    >
      <PartArt id={part.id} poweredOn={poweredOn} />
      <span className="pointer-events-none absolute left-2 top-1.5 font-mono text-[0.55rem] font-bold uppercase tracking-widest text-ink-subtle sm:text-[0.6rem]">
        {part.label}
      </span>
    </motion.button>
  );
}

/** Detail visual tiap komponen (dekoratif) */
function PartArt({ id, poweredOn }: { id: string; poweredOn: boolean }) {
  const spin = poweredOn ? "animate-[spin_0.8s_linear_infinite]" : "animate-[spin_4s_linear_infinite]";
  switch (id) {
    case "board":
      return (
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
          <span className="absolute inset-0 bg-[linear-gradient(rgb(var(--color-accent)/0.12)_1px,transparent_1px),linear-gradient(90deg,rgb(var(--color-accent)/0.12)_1px,transparent_1px)] [background-size:18px_18px]" />
          <span className="absolute bottom-[38%] left-[8%] right-[30%] h-px bg-accent/40" />
          <span className="absolute bottom-[12%] left-[60%] top-[55%] w-px bg-accent/40" />
        </span>
      );
    case "cpu":
      return (
        <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className={`relative aspect-square h-[72%] rounded-full border-2 border-ink/20 ${spin}`}>
            {[0, 60, 120].map((deg) => (
              <span key={deg} className="absolute left-1/2 top-1/2 h-[90%] w-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/15" style={{ rotate: `${deg}deg` }} />
            ))}
          </span>
        </span>
      );
    case "ram":
      return (
        <span aria-hidden className="pointer-events-none absolute inset-x-[18%] bottom-[8%] top-[22%] flex gap-[14%]">
          {[0, 1].map((i) => (
            <span key={i} className="flex flex-1 flex-col justify-around rounded-sm bg-ink/10 py-1">
              {[0, 1, 2, 3].map((j) => (
                <span key={j} className={`mx-auto h-[10%] w-[60%] rounded-[1px] ${poweredOn ? "bg-accent/80" : "bg-ink/25"}`} />
              ))}
            </span>
          ))}
        </span>
      );
    case "gpu":
      return (
        <span aria-hidden className="pointer-events-none absolute inset-y-[18%] right-[6%] flex w-[62%] items-center justify-end gap-[6%]">
          {[0, 1].map((i) => (
            <span key={i} className={`aspect-square h-full rounded-full border-2 border-ink/20 bg-[conic-gradient(rgb(var(--color-ink)/0.2)_0_25%,transparent_0_50%,rgb(var(--color-ink)/0.2)_0_75%,transparent_0)] ${spin}`} />
          ))}
        </span>
      );
    case "ssd":
      return <span aria-hidden className="pointer-events-none absolute inset-y-[25%] right-[6%] w-[45%] rounded-sm bg-ink/15" />;
    case "psu":
      return (
        <span aria-hidden className="pointer-events-none absolute inset-y-[18%] right-[6%] grid aspect-square place-items-center rounded-full border border-ink/20">
          <span className={`size-[70%] rounded-full bg-[repeating-conic-gradient(rgb(var(--color-ink)/0.2)_0_10deg,transparent_10deg_30deg)] ${spin}`} />
        </span>
      );
    case "lan":
      return (
        <span aria-hidden className="pointer-events-none absolute inset-x-[20%] bottom-[10%] top-[30%] flex flex-col gap-1.5">
          {[0, 1].map((i) => (
            <span key={i} className="relative flex-1 rounded-sm border border-ink/25 bg-ink/10">
              <span className={`absolute right-1 top-1 size-1.5 rounded-full ${poweredOn ? "animate-pulse bg-emerald-400" : "bg-ink/20"}`} />
            </span>
          ))}
        </span>
      );
    case "cloud":
      return (
        <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center pt-3">
          <Cloud className={`size-[45%] ${poweredOn ? "text-accent" : "text-ink/25"} transition-colors`} />
        </span>
      );
    default:
      return null;
  }
}
