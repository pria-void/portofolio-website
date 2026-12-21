"use client";

import { VelocityMarquee } from "@/components/experience/Kinetic";

const CREATIVE = ["Branding", "Ilustrasi", "Feed Design", "Edit Video", "Fotografi", "Web Design", "Leaflet", "Logo"] as const;
const TECH = ["npm run build", "ping 8.8.8.8", "sudo apt update", "git push origin main", "ipconfig /all", "chkdsk /f", "ssh pria@server"] as const;

/**
 * Dua pita teks bersilangan di antara Hero & About —
 * pita biru (kreatif) dan pita tinta (perintah teknis).
 */
export default function MarqueeBand() {
  return (
    <section aria-label="Bidang keahlian" className="relative py-14 sm:py-20">
      <div className="relative">
        <VelocityMarquee
          items={CREATIVE}
          baseVelocity={-2.5}
          className="relative z-10 -rotate-2 scale-105 bg-accent py-3 font-display text-3xl font-black uppercase tracking-tight text-accent-foreground shadow-glow sm:py-4 sm:text-5xl"
        />
        <VelocityMarquee
          items={TECH}
          baseVelocity={2}
          separator="//"
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 rotate-2 scale-105 bg-ink py-3 font-mono text-xl font-semibold text-canvas sm:py-4 sm:text-3xl"
        />
      </div>
    </section>
  );
}
