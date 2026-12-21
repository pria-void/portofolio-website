"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  EVT_PERSONA_TRANSITION,
  applyPersona,
  playSound,
  prefersReducedMotion,
  type Persona,
} from "@/lib/experience";

/* ==================================================================
 * PersonaTransition — overlay perpindahan mode:
 *   → DESIGNER : cipratan cat raksasa menyapu layar dari titik klik
 *   → TECH     : layar glitch terbelah + scanline + teks terminal
 * Persona ditukar tepat saat layar tertutup penuh.
 * ================================================================== */

interface TransitionState {
  id: number;
  next: Persona;
  x: number;
  y: number;
  size: number;
}

const COVER_MS = 520;
const HOLD_MS = 260;
const SLICES = 7;

export function PersonaTransition() {
  const [state, setState] = useState<TransitionState | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const onRequest = (event: Event) => {
      const { next, origin } = (event as CustomEvent<{ next: Persona; origin?: { x: number; y: number } }>).detail;
      if (prefersReducedMotion()) {
        applyPersona(next);
        return;
      }
      timers.current.forEach((t) => window.clearTimeout(t));
      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      setState({ id: Date.now(), next, x, y, size: radius * 3.2 });
      playSound(next === "tech" ? "glitch" : "splash");

      timers.current = [
        window.setTimeout(() => applyPersona(next), COVER_MS),
        window.setTimeout(() => setState(null), COVER_MS + HOLD_MS),
      ];
    };
    window.addEventListener(EVT_PERSONA_TRANSITION, onRequest);
    return () => {
      window.removeEventListener(EVT_PERSONA_TRANSITION, onRequest);
      timers.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <AnimatePresence>
      {state && (
        <motion.div
          key={state.id}
          aria-hidden
          className="pointer-events-auto fixed inset-0 z-[95] overflow-hidden"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: "easeOut" } }}
        >
          {state.next === "designer" ? <PaintSweep state={state} /> : <GlitchSweep />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------------- Cipratan cat (Designer) ---------------------- */
function PaintSweep({ state }: { state: TransitionState }) {
  const drops = [
    { dx: -0.32, dy: -0.22, s: 0.12, r: 40 },
    { dx: 0.36, dy: -0.12, s: 0.08, r: -30 },
    { dx: 0.22, dy: 0.34, s: 0.1, r: 80 },
    { dx: -0.28, dy: 0.3, s: 0.07, r: -60 },
  ];
  const base = {
    left: state.x,
    top: state.y,
    width: state.size,
    height: state.size,
    marginLeft: -state.size / 2,
    marginTop: -state.size / 2,
  };

  return (
    <>
      {/* Lapisan tinta gelap lalu biru → kesan cat berlapis */}
      <motion.div
        className="paint-mask absolute bg-[#0F172A]"
        style={base}
        initial={{ scale: 0, rotate: -35 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
      />
      <motion.div
        className="paint-mask absolute bg-accent"
        style={base}
        initial={{ scale: 0, rotate: 25 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ duration: 0.55, delay: 0.06, ease: [0.65, 0, 0.35, 1] }}
      />
      {drops.map((drop, index) => (
        <motion.div
          key={index}
          className="paint-mask absolute bg-accent"
          style={{
            left: state.x,
            top: state.y,
            width: state.size * drop.s,
            height: state.size * drop.s,
            marginLeft: (-state.size * drop.s) / 2,
            marginTop: (-state.size * drop.s) / 2,
          }}
          initial={{ x: 0, y: 0, scale: 0, rotate: 0 }}
          animate={{ x: drop.dx * state.size * 0.6, y: drop.dy * state.size * 0.6, scale: 1, rotate: drop.r }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
      <motion.p
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.25, duration: 0.3 }}
        className="absolute inset-0 grid place-items-center font-accent text-[clamp(3rem,10vw,7rem)] italic text-[#090B10]"
      >
        Designer mode.
      </motion.p>
    </>
  );
}

/* -------------------------- Glitch (Tech) --------------------------- */
function GlitchSweep() {
  return (
    <>
      {Array.from({ length: SLICES }, (_, index) => (
        <motion.div
          key={index}
          className="absolute inset-x-0 bg-[#05070A]"
          style={{ top: `${(index / SLICES) * 100}%`, height: `${100 / SLICES + 0.5}%` }}
          initial={{ x: index % 2 === 0 ? "-102%" : "102%" }}
          animate={{ x: index % 2 === 0 ? ["-102%", "4%", "-2%", "0%"] : ["102%", "-4%", "2%", "0%"] }}
          transition={{ duration: 0.5, delay: index * 0.03, ease: "easeOut", times: [0, 0.6, 0.8, 1] }}
        />
      ))}
      <div className="boot-scanlines absolute inset-0" />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0.4, 1] }}
        transition={{ delay: 0.25, duration: 0.3 }}
        className="absolute inset-0 grid place-items-center px-6 text-center font-mono"
      >
        <div>
          <p data-text="TECH MODE" className="boot-glitch relative text-[clamp(2.5rem,9vw,6rem)] font-bold leading-none text-white">
            TECH MODE
          </p>
          <p className="mt-4 text-sm text-[#7DD3FC]">
            &gt; switching persona<span className="boot-caret ml-1 inline-block w-2 bg-[#7DD3FC]">&nbsp;</span>
          </p>
        </div>
      </motion.div>
    </>
  );
}
