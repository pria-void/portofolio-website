"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Command } from "lucide-react";
import { BrushCursor } from "@/components/experience/BrushCursor";
import { CommandPalette } from "@/components/experience/CommandPalette";
import { PersonaTransition } from "@/components/experience/PersonaTransition";
import { EVT_COMMAND_OPEN, playSound, useBooted } from "@/lib/experience";

/**
 * Lapisan pengalaman global: kursor kuas, transisi persona,
 * command palette, suara klik, dan chip petunjuk ⌘K.
 */
export function Experience() {
  const booted = useBooted();

  // Suara klik halus untuk semua link/tombol (hanya bila suara dinyalakan)
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if ((event.target as HTMLElement).closest?.("a, button")) playSound("click");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      <PersonaTransition />
      <BrushCursor />
      <CommandPalette />

      <AnimatePresence>
        {booted && (
          <motion.button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent(EVT_COMMAND_OPEN, { detail: "commands" }))}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -3 }}
            className="glass-pill fixed bottom-5 left-5 z-40 hidden h-10 gap-2 px-3 text-xs font-semibold text-ink-muted transition-[color,background-color,border-color,box-shadow] hover:text-ink lg:inline-flex"
            aria-label="Buka command palette"
          >
            <Command className="size-3.5 text-accent" aria-hidden />
            <span>
              Tekan <kbd className="kbd">Ctrl</kbd> <kbd className="kbd">K</kbd> · atau <kbd className="kbd">`</kbd> untuk terminal
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
