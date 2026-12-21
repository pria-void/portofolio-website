"use client";

import { useSyncExternalStore } from "react";

/* ==================================================================
 * Experience store — status global ringan tanpa Context.
 * Semua status disimpan di atribut <html> (dipasang lebih dulu oleh
 * script inline di layout.tsx sebelum paint) sehingga CSS bisa
 * langsung bereaksi tanpa menunggu React, dan tidak ada hydration
 * mismatch: server snapshot selalu nilai default.
 * ================================================================== */

export type Persona = "designer" | "tech";

export const PERSONA_KEY = "portfolio-persona";
export const SOUND_KEY = "portfolio-sound";
export const BOOT_KEY = "pria-booted";

const EVT_PERSONA = "pria:persona";
const EVT_BOOT = "pria:boot";
const EVT_SOUND = "pria:sound";
export const EVT_PERSONA_TRANSITION = "pria:persona-transition";
export const EVT_BOOT_REPLAY = "pria:boot-replay";
export const EVT_PORTFOLIO_VIEW = "pria:portfolio-view";
export const EVT_COMMAND_OPEN = "pria:command-open";

function subscribeTo(event: string) {
  return (callback: () => void) => {
    window.addEventListener(event, callback);
    return () => window.removeEventListener(event, callback);
  };
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ---------------------------- Persona ---------------------------- */
export function getPersona(): Persona {
  return document.documentElement.dataset.persona === "tech" ? "tech" : "designer";
}

/** Ganti persona seketika (dipakai oleh overlay transisi di titik tengah). */
export function applyPersona(next: Persona) {
  document.documentElement.dataset.persona = next;
  try {
    localStorage.setItem(PERSONA_KEY, next);
  } catch {
    /* mode privat: abaikan */
  }
  window.dispatchEvent(new Event(EVT_PERSONA));
}

/** Minta transisi persona beranimasi (cipratan cat / glitch) dari titik tertentu. */
export function switchPersona(next?: Persona, origin?: { x: number; y: number }) {
  const target = next ?? (getPersona() === "tech" ? "designer" : "tech");
  if (target === getPersona()) return;
  window.dispatchEvent(new CustomEvent(EVT_PERSONA_TRANSITION, { detail: { next: target, origin } }));
}

const subscribePersona = subscribeTo(EVT_PERSONA);
export function usePersona(): Persona {
  return useSyncExternalStore(subscribePersona, getPersona, () => "designer");
}

/* ----------------------------- Boot ------------------------------ */
export function isBooted(): boolean {
  return document.documentElement.dataset.booted === "1";
}

export function markBooted() {
  document.documentElement.dataset.booted = "1";
  try {
    sessionStorage.setItem(BOOT_KEY, "1");
  } catch {
    /* abaikan */
  }
  window.dispatchEvent(new Event(EVT_BOOT));
}

export function unmarkBooted() {
  delete document.documentElement.dataset.booted;
  // data-boot-skip hanya dipakai CSS untuk menyembunyikan markup SSR
  delete document.documentElement.dataset.bootSkip;
  window.dispatchEvent(new Event(EVT_BOOT));
}

const subscribeBoot = subscribeTo(EVT_BOOT);
/** true setelah layar boot selesai — dipakai untuk menunda animasi masuk hero. */
export function useBooted(): boolean {
  return useSyncExternalStore(subscribeBoot, isBooted, () => false);
}

/* ----------------------------- Sound ----------------------------- */
export function isSoundOn(): boolean {
  return document.documentElement.dataset.sound === "on";
}

export function setSound(on: boolean) {
  document.documentElement.dataset.sound = on ? "on" : "off";
  try {
    localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
    /* abaikan */
  }
  window.dispatchEvent(new Event(EVT_SOUND));
  if (on) playSound("toggle");
}

const subscribeSound = subscribeTo(EVT_SOUND);
export function useSoundOn(): boolean {
  return useSyncExternalStore(subscribeSound, isSoundOn, () => false);
}

/* ------------------------------------------------------------------
 * Efek suara disintesis dengan Web Audio — tanpa file, < 1 KB.
 * Default MATI; hanya berbunyi setelah pengunjung menyalakannya.
 * ------------------------------------------------------------------ */
export type SoundName = "click" | "splash" | "glitch" | "key" | "boot" | "open" | "toggle" | "success";

let audioCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") void audioCtx.resume();
  return audioCtx;
}

function tone(ac: AudioContext, type: OscillatorType, from: number, to: number, duration: number, gain: number, delay = 0) {
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + duration);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function noise(ac: AudioContext, duration: number, gain: number, filterFrom: number, filterTo: number, delay = 0, type: BiquadFilterType = "lowpass") {
  const t = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * duration), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(filterFrom, t);
  filter.frequency.exponentialRampToValueAtTime(filterTo, t + duration);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t);
}

export function playSound(name: SoundName) {
  if (typeof document === "undefined" || !isSoundOn()) return;
  const ac = ctx();
  if (!ac) return;
  switch (name) {
    case "click":
      tone(ac, "sine", 1400, 700, 0.05, 0.05);
      break;
    case "toggle":
      tone(ac, "triangle", 660, 990, 0.09, 0.06);
      break;
    case "key":
      tone(ac, "square", 2200 + Math.random() * 600, 1800, 0.018, 0.012);
      break;
    case "splash":
      noise(ac, 0.45, 0.22, 2400, 180);
      tone(ac, "sine", 240, 70, 0.3, 0.08);
      break;
    case "glitch":
      for (let i = 0; i < 5; i++) tone(ac, "square", 200 + Math.random() * 1600, 100 + Math.random() * 800, 0.04, 0.03, i * 0.05);
      noise(ac, 0.25, 0.08, 6000, 800, 0, "bandpass");
      break;
    case "open":
      noise(ac, 0.3, 0.07, 400, 3200, 0, "bandpass");
      break;
    case "boot":
      [261.6, 329.6, 392, 523.3].forEach((f, i) => tone(ac, "sine", f, f, 0.5, 0.05, i * 0.09));
      break;
    case "success":
      tone(ac, "triangle", 880, 880, 0.12, 0.05);
      tone(ac, "triangle", 1320, 1320, 0.18, 0.05, 0.1);
      break;
  }
}

/* ---------------------------- Helpers ---------------------------- */
/** Scroll ke section "#id" tanpa event klik (dipakai command palette). */
export { scrollToHash } from "@/hooks/useActiveSection";
