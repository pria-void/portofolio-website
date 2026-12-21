"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EVT_BOOT_REPLAY, isBooted, markBooted, playSound, unmarkBooted } from "@/lib/experience";
import { profile, skillGroups } from "@/data/portfolioData";

/* ==================================================================
 * BootScreen — layar "BIOS" saat kunjungan pertama per sesi.
 * - Markup dirender di server (agar menutup halaman sejak paint
 *   pertama); script inline di layout memasang html[data-booted]
 *   bila sudah pernah boot / reduced motion → CSS menyembunyikannya.
 * - Bisa dilewati: klik, tap, atau tombol apa pun.
 * ================================================================== */

const totalSkills = skillGroups.reduce((sum, group) => sum + group.skills.length, 0);

const BOOT_LINES: readonly { text: string; status?: string }[] = [
  { text: `${profile.shortName} BIOS v2.6 — Creative Engine` },
  { text: "CPU : Imagination Core i9 @ ∞ GHz", status: "OK" },
  { text: `MEM : ${totalSkills} skill modules loaded`, status: "OK" },
  { text: "GPU : Glassmorphism Renderer RTX", status: "OK" },
  { text: "USB : Figma · Next.js · CapCut · Photoshop", status: "OK" },
  { text: "NET : LAN link established", status: "OK" },
  { text: "Loading design modules", status: "OK" },
  { text: `Booting ${profile.shortName}.EXE` },
];

const LINE_INTERVAL = 190;

type Phase = "idle" | "running" | "logo" | "done";

export function BootScreen() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [visibleLines, setVisibleLines] = useState(0);
  const [progress, setProgress] = useState(0);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const finish = useCallback(() => {
    clearTimers();
    setPhase("done");
    markBooted();
  }, []);

  const run = useCallback(() => {
    clearTimers();
    setVisibleLines(0);
    setProgress(0);
    setPhase("running");
    playSound("boot");

    BOOT_LINES.forEach((_, index) => {
      timers.current.push(
        window.setTimeout(() => {
          setVisibleLines(index + 1);
          setProgress(Math.round(((index + 1) / BOOT_LINES.length) * 100));
          playSound("key");
        }, 120 + index * LINE_INTERVAL),
      );
    });
    const logoAt = 120 + BOOT_LINES.length * LINE_INTERVAL + 120;
    timers.current.push(window.setTimeout(() => setPhase("logo"), logoAt));
    timers.current.push(window.setTimeout(finish, logoAt + 900));
  }, [finish]);

  // Jalankan sekali saat mount bila belum pernah boot di sesi ini
  useEffect(() => {
    if (!isBooted()) run();
    else setPhase("done");
    return clearTimers;
  }, [run]);

  // Putar ulang dari command palette / terminal ("boot")
  useEffect(() => {
    const replay = () => {
      unmarkBooted();
      run();
    };
    window.addEventListener(EVT_BOOT_REPLAY, replay);
    return () => window.removeEventListener(EVT_BOOT_REPLAY, replay);
  }, [run]);

  // Lewati dengan tombol apa pun
  useEffect(() => {
    if (phase !== "running" && phase !== "logo") return;
    const skip = () => finish();
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }, [phase, finish]);

  const active = phase !== "done";

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          id="boot-screen"
          key="boot"
          role="status"
          aria-live="polite"
          aria-label="Memuat portfolio"
          onClick={finish}
          initial={false}
          exit={{ opacity: 0, transition: { duration: 0.35, delay: 0.35 } }}
          className="fixed inset-0 z-[100] cursor-pointer overflow-hidden bg-[#05070A] font-mono text-[#7DD3FC]"
        >
          {/* Panel atas & bawah membelah layar saat keluar */}
          <motion.div
            aria-hidden
            className="absolute inset-x-0 top-0 h-1/2 bg-[#05070A]"
            exit={{ y: "-100%", transition: { duration: 0.6, ease: [0.76, 0, 0.24, 1] } }}
          />
          <motion.div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-1/2 bg-[#05070A]"
            exit={{ y: "100%", transition: { duration: 0.6, ease: [0.76, 0, 0.24, 1] } }}
          />

          {/* Scanline CRT */}
          <div aria-hidden className="boot-scanlines pointer-events-none absolute inset-0" />

          <motion.div
            exit={{ opacity: 0, scaleY: 0.02, transition: { duration: 0.25 } }}
            className="relative mx-auto flex h-full max-w-3xl flex-col justify-center px-6 text-[0.78rem] leading-relaxed sm:text-sm"
          >
            <AnimatePresence mode="wait">
              {phase !== "logo" ? (
                <motion.div key="lines" exit={{ opacity: 0, filter: "blur(6px)", transition: { duration: 0.2 } }}>
                  <ul className="space-y-1">
                    {BOOT_LINES.slice(0, visibleLines).map((line, index) => (
                      <li key={line.text} className="flex gap-3">
                        <span className={index === 0 ? "font-bold text-white" : ""}>
                          {index > 0 && <span className="text-[#38BDF8]/60">&gt; </span>}
                          {line.text}
                        </span>
                        {line.status && (
                          <>
                            <span aria-hidden className="flex-1 overflow-hidden whitespace-nowrap text-[#38BDF8]/25">
                              ........................................................................
                            </span>
                            <span className="font-bold text-[#4ADE80]">[{line.status}]</span>
                          </>
                        )}
                        {index === visibleLines - 1 && !line.status && (
                          <span aria-hidden className="boot-caret inline-block w-2 bg-[#7DD3FC]" />
                        )}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-8">
                    <div className="flex justify-between text-[0.7rem] uppercase tracking-[0.2em] text-[#7DD3FC]/70">
                      <span>System check</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#7DD3FC]/10">
                      <div
                        className="h-full rounded-full bg-[#38BDF8] shadow-[0_0_16px_#38BDF8] transition-[width] duration-200"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="logo"
                  initial={{ opacity: 0, scale: 1.4, filter: "blur(12px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="text-center"
                >
                  <p
                    data-text={profile.shortName}
                    className="boot-glitch relative font-display text-[clamp(4.5rem,18vw,11rem)] font-black leading-none tracking-tighter text-white"
                  >
                    {profile.shortName}
                    <span className="text-[#38BDF8]">.</span>
                  </p>
                  <p className="mt-4 text-xs uppercase tracking-[0.4em] text-[#7DD3FC]/80">{profile.role}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <p className="absolute inset-x-0 bottom-6 text-center text-[0.68rem] uppercase tracking-[0.3em] text-[#7DD3FC]/50">
            Tekan tombol apa saja / klik untuk lewati
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
