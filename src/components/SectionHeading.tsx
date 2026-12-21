"use client";

import { motion, type Variants } from "framer-motion";
import type { SectionHeading as SectionHeadingData } from "@/data/portfolioData";
import { ScrambleText } from "@/components/experience/Kinetic";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const lineReveal: Variants = {
  hidden: { y: "110%" },
  show: { y: "0%", transition: { duration: 0.8, ease: EASE_OUT_EXPO } },
};

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT_EXPO } },
};

interface SectionHeadingProps {
  data: SectionHeadingData;
  /** id untuk aria-labelledby milik <section> */
  titleId: string;
  /** Tampilkan deskripsi di bawah judul */
  showDescription?: boolean;
  className?: string;
}

/**
 * Judul section editorial: "01 —— ABOUT ME" + headline tebal uppercase
 * dengan kata aksen miring berwarna biru (porsi 10%).
 */
export function SectionHeading({ data, titleId, showDescription = true, className = "" }: SectionHeadingProps) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.4 }}
      className={className}
    >
      <motion.p variants={fadeUp} className="eyebrow flex items-center gap-3">
        <span className="text-accent">{data.index}</span>
        <span aria-hidden className="h-px w-10 bg-ink-subtle/50" />
        <ScrambleText text={data.eyebrow} />
      </motion.p>

      <h2 id={titleId} className="mt-4 font-display text-display-lg uppercase text-ink">
        {data.headlineLines.map((line, index) => (
          <span key={line} className="block overflow-hidden pb-[0.05em]">
            <motion.span variants={lineReveal} className="block">
              <ScrambleText text={line} delay={120 + index * 90} />
            </motion.span>
          </span>
        ))}
        <span className="block overflow-hidden pb-[0.12em]">
          <motion.span variants={lineReveal} className="headline-accent block normal-case">
            {data.accentWord}
          </motion.span>
        </span>
      </h2>

      {showDescription && (
        <motion.p variants={fadeUp} className="mt-5 max-w-md text-pretty text-base leading-relaxed text-ink-muted">
          {data.description}
        </motion.p>
      )}
    </motion.div>
  );
}
