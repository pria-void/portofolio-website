"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ArrowUpRight, Move, Play, type LucideIcon } from "lucide-react";
import { prefersReducedMotion, usePersona, type Persona } from "@/lib/experience";

/* ==================================================================
 * BrushCursor — kursor ilustrasi dua persona:
 *  DESIGNER : panah pena + jejak cahaya pelangi + percikan bintang +
 *             ilustrasi kreatif yang mengorbit & stiker yang terlepas.
 *  TECH     : panah sirkuit + cincin energi + jejak cahaya putih-biru +
 *             partikel data + perangkat teknologi yang mengorbit; klik
 *             memunculkan platform hologram.
 *  Di atas [data-cursor="view"] → badge "Lihat karya" / bidikan HUD.
 * Hanya aktif untuk pointer presisi (mouse) & tanpa reduced motion.
 * Semua animasi berat ditulis langsung ke DOM/canvas dalam satu rAF.
 * ================================================================== */

type CursorMode = "default" | "link" | "view" | "text" | "hidden";

interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  /** warna "r g b" (tech) — null = pakai hue pelangi (designer) */
  rgb: string | null;
  hue: number;
  size: number;
  shape: "dot" | "star" | "bit";
}

interface CursorSet {
  base: string;
  /** ukuran tampilan kursor utama */
  width: number;
  height: number;
  followers: readonly string[];
  stickers: readonly string[];
  /** ilustrasi lebar (lebih besar saat jadi stiker) */
  wide: readonly string[];
}

const SETS: Record<Persona, CursorSet> = {
  designer: {
    base: "/Assets/Cursor",
    width: 38,
    height: 52,
    followers: ["palette", "idea", "pen", "camera"],
    stickers: ["idea", "palette", "pen", "type", "image", "video", "camera", "bezier", "spark", "ribbon"],
    wide: ["ribbon", "bezier"],
  },
  tech: {
    base: "/Assets/Cursor/tech",
    width: 36,
    height: 54,
    followers: ["monitor", "laptop", "router", "headset"],
    stickers: ["pc", "keyboard", "mouse", "storage", "cloud", "folder", "settings", "monitor", "laptop", "router"],
    wide: ["keyboard"],
  },
};

const FOLLOW_LERP = [0.2, 0.14, 0.1, 0.075];
const TECH_LIGHT = ["255 255 255", "186 230 253", "125 211 252", "56 189 248"];
const TECH_LIGHT_ON_WHITE = ["2 132 199", "14 165 233", "3 105 161", "56 189 248"];

const TRAIL_LIFE = 650;
const STICKER_DISTANCE = 170; // px gerak kursor per stiker

export function BrushCursor() {
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<CursorMode>("default");
  const [label, setLabel] = useState("Lihat");
  const persona = usePersona();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fxLayer = useRef<HTMLDivElement>(null);
  const followerRefs = useRef<(HTMLImageElement | null)[]>([]);
  const modeRef = useRef<CursorMode>("default");
  modeRef.current = mode;

  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const tilt = useMotionValue(0);
  const ringX = useSpring(x, { stiffness: 500, damping: 40, mass: 0.5 });
  const ringY = useSpring(y, { stiffness: 500, damping: 40, mass: 0.5 });
  const haloX = useSpring(x, { stiffness: 260, damping: 26, mass: 0.6 });
  const haloY = useSpring(y, { stiffness: 260, damping: 26, mass: 0.6 });

  // Aktifkan hanya di perangkat dengan mouse
  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine) and (hover: hover)");
    const update = () => setEnabled(fine.matches && !prefersReducedMotion());
    update();
    fine.addEventListener("change", update);
    return () => fine.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.add("has-brush-cursor");

    const canvas = canvasRef.current!;
    const context = canvas.getContext("2d")!;
    const points: TrailPoint[] = [];
    const particles: Particle[] = [];
    const followers = [0, 1, 2, 3].map(() => ({ x: -200, y: -200 }));
    let frame = 0;
    let dpr = 1;
    let lastX = -200;
    let lastY = -200;
    let travelled = 0;
    let speed = 0;
    let liveStickers = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();

    const currentPersona = (): Persona => (root.dataset.persona === "tech" ? "tech" : "designer");
    const isDark = () => root.classList.contains("dark");

    /* ---------------- efek: percikan, stiker, platform ---------------- */
    const spawnSparkles = (px: number, py: number, count: number, burst = false) => {
      const now = performance.now();
      const tech = currentPersona() === "tech";
      const palette = isDark() ? TECH_LIGHT : TECH_LIGHT_ON_WHITE;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const force = burst ? 1.5 + Math.random() * 3 : 0.3 + Math.random() * 1.1;
        const roll = Math.random();
        particles.push({
          x: px + (Math.random() - 0.5) * 10,
          y: py + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * force,
          vy: Math.sin(angle) * force - (burst ? 0.5 : 0.25),
          born: now,
          life: 500 + Math.random() * 500,
          rgb: tech ? palette[Math.floor(Math.random() * palette.length)] : null,
          hue: (now / 6 + Math.random() * 120) % 360,
          size: 1.5 + Math.random() * (burst ? 3.5 : 2.5),
          shape: tech ? (roll < 0.45 ? "bit" : roll < 0.7 ? "star" : "dot") : roll < 0.4 ? "star" : "dot",
        });
      }
      if (particles.length > 220) particles.splice(0, particles.length - 220);
    };

    const spawnSticker = (px: number, py: number, big = false) => {
      const layer = fxLayer.current;
      if (!layer || liveStickers > 7) return;
      const set = SETS[currentPersona()];
      const name = set.stickers[Math.floor(Math.random() * set.stickers.length)];
      const size = (set.wide.includes(name) ? 60 : 36) * (big ? 1.25 : 1) * (0.85 + Math.random() * 0.3);
      const img = document.createElement("img");
      img.src = `${set.base}/${name}.png`;
      img.alt = "";
      img.className = currentPersona() === "tech" ? "cursor-sticker cursor-sticker-tech" : "cursor-sticker";
      img.style.left = `${px}px`;
      img.style.top = `${py}px`;
      img.style.width = `${size}px`;
      img.style.setProperty("--dx", `${(Math.random() - 0.5) * 140}px`);
      img.style.setProperty("--dy", `${-40 - Math.random() * 90}px`);
      img.style.setProperty("--r", `${(Math.random() - 0.5) * 70}deg`);
      layer.appendChild(img);
      liveStickers++;
      window.setTimeout(() => {
        img.remove();
        liveStickers--;
      }, 1300);
    };

    const spawnPlatform = (px: number, py: number) => {
      const layer = fxLayer.current;
      if (!layer) return;
      const img = document.createElement("img");
      img.src = `${SETS.tech.base}/platform.png`;
      img.alt = "";
      img.className = "cursor-platform";
      img.style.left = `${px}px`;
      img.style.top = `${py + 6}px`;
      layer.appendChild(img);
      window.setTimeout(() => img.remove(), 900);
    };

    /* ---------------- input ---------------- */
    // Tentukan mode dari elemen di bawah kursor (dipanggil saat bergerak & saat scroll)
    let lastTarget: Element | null = null;
    const resolveMode = (target: Element | null) => {
      if (!target || target === lastTarget || !target.closest) return;
      lastTarget = target;
      const custom = target.closest<HTMLElement>("[data-cursor]");
      if (custom) {
        const value = custom.dataset.cursor as CursorMode;
        setMode(value);
        if (value === "view") setLabel(custom.dataset.cursorLabel ?? "Lihat");
        return;
      }
      if (target.closest("input, textarea, [contenteditable='true']")) setMode("text");
      else if (target.closest("a, button, [role='button'], [role='tab'], label, select")) setMode("link");
      else setMode("default");
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const px = event.clientX;
      const py = event.clientY;
      x.set(px);
      y.set(py);
      points.push({ x: px, y: py, t: performance.now() });
      if (points.length > 80) points.shift();
      resolveMode(event.target as Element | null);

      if (lastX > -100) {
        const dist = Math.hypot(px - lastX, py - lastY);
        travelled += dist;
        if (dist > 4) spawnSparkles(px, py, Math.min(3, Math.ceil(dist / 14)));
        if (travelled > STICKER_DISTANCE && modeRef.current !== "view") {
          travelled = 0;
          spawnSticker(px, py);
        }
      }
      lastX = px;
      lastY = py;
    };

    const onOver = (event: PointerEvent) => resolveMode(event.target as Element | null);
    const onScroll = () => resolveMode(document.elementFromPoint(x.get(), y.get()));
    const onLeaveWindow = () => {
      lastTarget = null;
      setMode("hidden");
    };
    // mouseenter datang SETELAH pointerover → tentukan ulang dari elemen di bawah kursor
    const onEnterWindow = (event: MouseEvent) => {
      lastTarget = null;
      resolveMode(document.elementFromPoint(event.clientX, event.clientY));
    };

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      spawnSparkles(event.clientX, event.clientY, 18, true);
      if (currentPersona() === "tech") spawnPlatform(event.clientX, event.clientY);
      spawnSticker(event.clientX, event.clientY, true);
    };

    /* ---------------- render loop ---------------- */
    let prevFrameX = x.get();
    const draw = () => {
      const now = performance.now();
      const tech = currentPersona() === "tech";
      const dark = isDark();
      while (points.length && now - points[0].t > TRAIL_LIFE) points.shift();

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      context.globalCompositeOperation = dark ? "lighter" : "source-over";
      context.lineCap = "round";
      context.lineJoin = "round";

      // Jejak cahaya: lapisan pendar lebar + inti terang
      const base = now / 5;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        // Lompatan besar (kursor masuk jendela / teleport) tidak digambar
        if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > 160) continue;
        const l = 1 - (now - b.t) / TRAIL_LIFE;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        if (tech) {
          // Putih-biru: pendar biru, inti putih (biru tua di mode terang)
          context.strokeStyle = dark ? `rgb(56 189 248 / ${l * 0.22})` : `rgb(14 165 233 / ${l * 0.18})`;
          context.lineWidth = 8 + l * 22;
          context.stroke();
          context.strokeStyle = dark ? `rgb(125 211 252 / ${l * 0.35})` : `rgb(2 132 199 / ${l * 0.35})`;
          context.lineWidth = 3 + l * 8;
          context.stroke();
          context.strokeStyle = dark ? `rgb(255 255 255 / ${l * 0.95})` : `rgb(3 105 161 / ${l * 0.9})`;
          context.lineWidth = 1 + l * 2.5;
          context.stroke();
        } else {
          const hue = (base - i * 9) % 360;
          context.strokeStyle = `hsl(${hue} 95% ${dark ? 60 : 58}% / ${l * (dark ? 0.16 : 0.2)})`;
          context.lineWidth = 6 + l * 20;
          context.stroke();
          context.strokeStyle = `hsl(${hue} 100% ${dark ? 72 : 52}% / ${l * 0.9})`;
          context.lineWidth = 1.2 + l * 4.5;
          context.stroke();
        }
      }

      // Partikel: bintang, titik cahaya, dan "bit data" kotak (tech)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const l = 1 - (now - p.born) / p.life;
        if (l <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + 0.015;
        const r = p.size * (0.4 + l * 0.6);
        const fill = p.rgb ? `rgb(${p.rgb} / ${l})` : `hsl(${p.hue} 100% ${dark ? 70 : 55}% / ${l})`;
        context.fillStyle = fill;
        if (p.shape === "star") {
          context.beginPath();
          context.moveTo(p.x, p.y - r * 2.2);
          context.quadraticCurveTo(p.x, p.y, p.x + r * 2.2, p.y);
          context.quadraticCurveTo(p.x, p.y, p.x, p.y + r * 2.2);
          context.quadraticCurveTo(p.x, p.y, p.x - r * 2.2, p.y);
          context.quadraticCurveTo(p.x, p.y, p.x, p.y - r * 2.2);
          context.fill();
        } else if (p.shape === "bit") {
          context.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        } else {
          context.beginPath();
          context.arc(p.x, p.y, r, 0, Math.PI * 2);
          context.fill();
        }
        if (dark && p.shape !== "star") {
          context.fillStyle = p.rgb ? `rgb(${p.rgb} / ${l * 0.14})` : `hsl(${p.hue} 100% 65% / ${l * 0.15})`;
          context.beginPath();
          context.arc(p.x, p.y, r * 3.5, 0, Math.PI * 2);
          context.fill();
        }
      }
      context.globalCompositeOperation = "source-over";

      // Kemiringan kursor mengikuti arah gerak horizontal
      const vx = x.get() - prevFrameX;
      speed = speed * 0.85 + Math.min(40, Math.abs(vx) + Math.abs(y.getVelocity() / 120)) * 0.15;
      tilt.set(tilt.get() + (Math.max(-22, Math.min(22, vx * 1.4)) - tilt.get()) * 0.2);
      prevFrameX = x.get();

      // Ilustrasi pengorbit
      const px = x.get();
      const py = y.get();
      const m = modeRef.current;
      const visible = m === "hidden" ? 0 : m === "view" ? 0.2 : m === "text" ? 0.35 : 1;
      followers.forEach((f, i) => {
        const el = followerRefs.current[i];
        if (!el) return;
        const dir = i % 2 ? -1 : 1;
        const angle = now * 0.0011 * dir + (i * Math.PI * 2) / followers.length;
        const radius = 46 + i * 7 + speed * 1.6;
        const tx = px + 10 + Math.cos(angle) * radius;
        const ty = py + 14 + Math.sin(angle) * radius * 0.75;
        f.x += (tx - f.x) * FOLLOW_LERP[i];
        f.y += (ty - f.y) * FOLLOW_LERP[i];
        const bob = Math.sin(now * 0.003 + i * 1.7) * (tech ? 6 : 10);
        el.style.transform = `translate3d(${f.x}px, ${f.y}px, 0) translate(-50%, -50%) rotate(${bob}deg)`;
        el.style.opacity = String(visible);
      });

      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeaveWindow);
    document.documentElement.addEventListener("mouseenter", onEnterWindow);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      root.classList.remove("has-brush-cursor");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("mouseleave", onLeaveWindow);
      document.documentElement.removeEventListener("mouseenter", onEnterWindow);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
    };
  }, [enabled, x, y, tilt]);

  if (!enabled) return null;

  const set = SETS[persona];
  const tech = persona === "tech";
  const artScale = mode === "view" || mode === "hidden" ? 0 : mode === "link" ? 1.18 : mode === "text" ? 0.55 : 1;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[110]">
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      <div ref={fxLayer} className="absolute inset-0" />

      {/* Cincin energi yang mengikuti dengan sedikit jeda (Tech) */}
      {tech && (
        <motion.div className="absolute left-0 top-0" style={{ x: haloX, y: haloY }}>
          <motion.div
            className="absolute"
            style={{ left: 14, top: 26 }}
            animate={{ opacity: mode === "view" || mode === "hidden" ? 0 : 1, scale: mode === "link" ? 1.25 : 1 }}
            transition={{ duration: 0.3 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${SETS.tech.base}/energy-ring.png`} alt="" draggable={false} className="cursor-energy-ring" />
          </motion.div>
        </motion.div>
      )}

      {/* Ilustrasi kecil yang mengorbit */}
      {set.followers.map((name, index) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`${persona}-${name}`}
          ref={(el) => {
            followerRefs.current[index] = el;
          }}
          src={`${set.base}/${name}.png`}
          alt=""
          width={28}
          height={28}
          draggable={false}
          className={`cursor-follower absolute left-0 top-0 object-contain ${tech ? "cursor-follower-tech size-8" : "size-7"}`}
          style={{ opacity: 0 }}
        />
      ))}

      {/* Badge "lihat karya" (kedua mode) */}
      <motion.div className="absolute left-0 top-0" style={{ x: ringX, y: ringY }}>
        <AnimatePresence>
          {mode === "view" &&
            (tech ? <TechReticle key="tech" label={label} x={x} y={y} /> : <PaintBadge key="designer" label={label} />)}
        </AnimatePresence>
      </motion.div>

      {/* Kursor utama */}
      <motion.div className="absolute left-0 top-0" style={{ x, y }}>
        <motion.div
          key={persona}
          className={`cursor-art absolute ${tech ? "cursor-art-tech" : ""}`}
          style={{ rotate: tilt, left: -5, top: -3, transformOrigin: "12% 5%" }}
          initial={{ scale: 0 }}
          animate={{ scale: artScale }}
          transition={{ type: "spring", stiffness: 420, damping: 22 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${set.base}/cursor-main.png`}
            alt=""
            width={set.width}
            height={set.height}
            draggable={false}
            className="block max-w-none"
            style={{ width: set.width, height: set.height }}
          />
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ==================================================================
 * Varian kursor "lihat karya"
 * ================================================================== */
interface ViewCopy {
  word: string;
  tag: string;
  icon: LucideIcon;
}

function viewCopy(label: string): ViewCopy {
  switch (label.toLowerCase()) {
    case "putar":
      return { word: "Play", tag: "PLAY", icon: Play };
    case "seret":
      return { word: "Drag", tag: "DRAG", icon: Move };
    default:
      return { word: "View", tag: "OPEN", icon: ArrowUpRight };
  }
}

/** DESIGNER — bingkai seleksi ala Figma: kaca transparan, gagang sudut, label frame & ukuran */
function PaintBadge({ label }: { label: string }) {
  const copy = viewCopy(label);
  const Icon = copy.icon;
  const size = 60;
  const handles = [
    { cls: "-left-[3px] -top-[3px]", from: { x: -8, y: -8 } },
    { cls: "-right-[3px] -top-[3px]", from: { x: 8, y: -8 } },
    { cls: "-bottom-[3px] -left-[3px]", from: { x: -8, y: 8 } },
    { cls: "-bottom-[3px] -right-[3px]", from: { x: 8, y: 8 } },
  ];

  return (
    <motion.div
      className="absolute left-0 top-0"
      style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }}
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.7, opacity: 0, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 400, damping: 24 }}
    >
      {/* Kaca transparan */}
      <span className="view-glass absolute inset-0 overflow-hidden rounded-[12px]">
        <span className="view-glass-shine absolute inset-y-0 -left-1/2 w-1/2" />
      </span>

      {/* Gagang seleksi yang "mengunci" */}
      {handles.map((handle, index) => (
        <motion.span
          key={index}
          className={`view-frame-handle absolute size-1.5 rounded-[1.5px] ${handle.cls}`}
          initial={{ ...handle.from, opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
        />
      ))}

      {/* Label nama frame */}
      <motion.span
        className="view-frame-tag absolute -top-4 left-0 whitespace-nowrap rounded-sm px-1 font-mono text-[0.45rem] font-medium uppercase tracking-wider"
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        Frame / {copy.word}
      </motion.span>

      {/* Isi: kata + ikon */}
      <motion.span
        className="absolute inset-0 flex flex-col items-center justify-center gap-0.5"
        initial={{ y: 6, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.05, type: "spring", stiffness: 420, damping: 22 }}
      >
        <span className="view-glass-word font-sans text-[0.9rem] font-extralight leading-none tracking-[0.08em]">{copy.word}</span>
        <Icon strokeWidth={1.5} className={`view-glass-word size-3 ${copy.icon === Play ? "fill-current" : ""}`} />
      </motion.span>

      {/* Label ukuran */}
      <motion.span
        className="view-frame-tag absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm px-1 font-mono text-[0.45rem] font-medium"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
      >
        {size} × {size}
      </motion.span>
    </motion.div>
  );
}

/** TECH — bidikan HUD: sudut mengunci, cincin putus-putus, label & koordinat */
function TechReticle({ label, x, y }: { label: string; x: MotionValue<number>; y: MotionValue<number> }) {
  const copy = viewCopy(label);
  const coords = useTransform([x, y], ([cx, cy]: number[]) => `X:${String(Math.round(cx)).padStart(4, "0")} Y:${String(Math.round(cy)).padStart(4, "0")}`);
  const size = 112;
  const corners = [
    { cls: "left-0 top-0 border-l-2 border-t-2", from: { x: -16, y: -16 } },
    { cls: "right-0 top-0 border-r-2 border-t-2", from: { x: 16, y: -16 } },
    { cls: "bottom-0 left-0 border-b-2 border-l-2", from: { x: -16, y: 16 } },
    { cls: "bottom-0 right-0 border-b-2 border-r-2", from: { x: 16, y: 16 } },
  ];

  return (
    <motion.div
      className="absolute left-0 top-0 font-mono text-accent"
      style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.15 } }}
    >
      {/* Latar kaca + scanline */}
      <motion.span
        className="absolute inset-3 rounded-sm bg-accent/10 backdrop-blur-[2px] [background-image:repeating-linear-gradient(to_bottom,rgb(var(--color-accent)/0.18)_0_1px,transparent_1px_4px)]"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.25, delay: 0.1 }}
      />

      {/* Sudut yang "mengunci" target */}
      {corners.map((corner, index) => (
        <motion.span
          key={index}
          className={`absolute size-5 border-accent drop-shadow-[0_0_6px_rgb(var(--color-accent))] ${corner.cls}`}
          initial={{ ...corner.from, opacity: 0 }}
          animate={{ x: [corner.from.x, 0, corner.from.x * 0.25, 0], y: [corner.from.y, 0, corner.from.y * 0.25, 0], opacity: 1 }}
          transition={{ duration: 0.45, ease: "easeOut", times: [0, 0.55, 0.8, 1] }}
        />
      ))}

      {/* Cincin putus-putus berputar */}
      <svg viewBox="0 0 112 112" className="absolute inset-0 size-full animate-[spin_6s_linear_infinite]" aria-hidden>
        <circle cx="56" cy="56" r="40" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="3 7" />
        <circle cx="56" cy="16" r="2" fill="currentColor" />
      </svg>

      {/* Garis bidik */}
      <span className="absolute left-1/2 top-[22%] h-[12%] w-px bg-accent/70" />
      <span className="absolute bottom-[22%] left-1/2 h-[12%] w-px bg-accent/70" />

      {/* Label */}
      <span className="absolute inset-0 grid place-items-center">
        <span className="rounded-sm bg-accent px-1.5 py-0.5 text-[0.65rem] font-bold tracking-[0.2em] text-accent-foreground">
          [{copy.tag}]<span className="boot-caret ml-0.5 inline-block w-1.5 bg-accent-foreground align-middle" />
        </span>
      </span>

      {/* Koordinat */}
      <motion.span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[0.55rem] tracking-widest text-accent/80">
        {coords}
      </motion.span>
      <span className="absolute -top-4 left-0 text-[0.55rem] tracking-widest text-accent/80">TARGET LOCKED</span>
    </motion.div>
  );
}
