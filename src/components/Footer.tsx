"use client";

import type { MouseEvent } from "react";
import { MotionConfig, motion, type Variants } from "framer-motion";
import { ArrowUp, ArrowUpRight, Download, Mail, MapPin } from "lucide-react";
import { NAV_LINKS, contactHeading, profile, type SocialLink } from "@/data/portfolioData";
import { scrollToSection } from "@/hooks/useActiveSection";
import { ThemeToggle, useThemeTransition } from "@/components/ThemeProvider";
import { SafeImage } from "@/components/SafeImage";
import { SectionHeading } from "@/components/SectionHeading";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
};

const rowIn: Variants = {
  hidden: { opacity: 0, x: 24 },
  show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE_OUT_EXPO } },
};

/* ==================================================================
 * Satu baris kontak di panel kontras
 * ================================================================== */
function ContactRow({ social }: { social: SocialLink }) {
  const isMail = social.href.startsWith("mailto:");
  const Fallback = social.fallbackIcon;
  const fallback = Fallback ? (
    <Fallback className="size-5" aria-hidden />
  ) : (
    <span aria-hidden className="font-display text-sm font-black">
      {social.label.charAt(0)}
    </span>
  );

  return (
    <motion.li variants={rowIn}>
      <a
        href={social.href}
        target={isMail ? undefined : "_blank"}
        rel={isMail ? undefined : "noopener noreferrer"}
        className="group flex min-h-16 items-center gap-4 rounded-3xl px-3 py-3 transition-colors duration-300 hover:bg-canvas/[0.06] focus-visible:bg-canvas/[0.06] sm:px-4"
      >
        {/* Latar putih tetap: logo brand (TikTok, Threads, GitHub) berwarna hitam
            dan harus tetap terbaca di panel gelap maupun terang. */}
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-canvas/15 bg-white text-[#0F172A] transition-[border-color,box-shadow] duration-300 group-hover:border-accent group-hover:shadow-glow">
          {social.icon ? (
            <SafeImage
              src={social.icon}
              alt=""
              width={22}
              height={22}
              className="size-[22px] rounded-md object-contain"
              fallback={fallback}
            />
          ) : (
            fallback
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-canvas">{social.label}</span>
          <span className="block truncate text-sm text-canvas/60">{social.handle}</span>
        </span>

        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full border border-canvas/15 text-canvas transition-[background-color,border-color,color,transform] duration-300 group-hover:translate-x-1 group-hover:border-transparent group-hover:bg-accent group-hover:text-accent-foreground"
        >
          <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
        </span>
        {!isMail && <span className="sr-only">(tab baru)</span>}
      </a>
    </motion.li>
  );
}

/* ==================================================================
 * Catatan mode tampilan (aman hidrasi)
 * ================================================================== */
function ThemeNote() {
  const { theme, mounted } = useThemeTransition();
  return (
    <div className="flex items-center gap-3">
      <ThemeToggle className="size-10 rounded-full" />
      <p className="text-xs text-ink-muted">
        Tampilan:{" "}
        <span className="font-semibold text-ink">
          {mounted ? (theme === "dark" ? "Mode Gelap" : "Mode Terang") : "Mengikuti sistem"}
        </span>
      </p>
    </div>
  );
}

/* ==================================================================
 * FOOTER / CONTACT
 * ================================================================== */
export default function Footer() {
  const handleTop = (event: MouseEvent<HTMLAnchorElement>) => scrollToSection(event, "#home");

  return (
    <MotionConfig reducedMotion="user">
      <footer className="relative isolate overflow-x-clip pt-20 lg:pt-28">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="paint-splatter -left-24 top-10 w-80 sm:w-[26rem]" />
          <div className="paint-splatter paint-splatter-ink bottom-28 right-[30%] w-40 opacity-[0.12]" />
          <div className="absolute bottom-0 right-[-10%] size-[36rem] rounded-full bg-accent/10 blur-3xl" />
        </div>

        <section id="contact" aria-labelledby="contact-title" className="container xl:pr-24">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* ---------------- Kiri: ajakan kolaborasi ---------------- */}
            <div className="lg:col-span-6">
              <SectionHeading data={contactHeading} titleId="contact-title" />

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.2, ease: EASE_OUT_EXPO }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <motion.a
                  href={`mailto:${profile.email}`}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.96 }}
                  className="glass-pill-accent h-12 px-6 transition-[color,background-color,border-color,box-shadow]"
                >
                  <Mail className="size-4" aria-hidden />
                  Kirim Email
                </motion.a>
                {profile.resumeUrl && (
                  <motion.a
                    href={profile.resumeUrl}
                    download
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.96 }}
                    className="glass-pill h-12 px-6 transition-[color,background-color,border-color,box-shadow]"
                  >
                    <Download className="size-4" aria-hidden />
                    Unduh CV
                  </motion.a>
                )}
              </motion.div>

              <p className="mt-6 flex items-center gap-1.5 text-sm text-ink-muted">
                <MapPin className="size-4" aria-hidden />
                {profile.location}
                <span aria-hidden className="mx-1 text-ink-subtle">
                  •
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className={`size-2 rounded-full ${profile.availability.open ? "bg-accent" : "bg-ink-subtle"}`}
                  />
                  {profile.availability.label}
                </span>
              </p>
            </div>

            {/* ---------------- Kanan: panel kontras kontak ---------------- */}
            <motion.div
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.8, ease: EASE_OUT_EXPO }}
              className="relative lg:col-span-6"
            >
              <div className="relative overflow-hidden rounded-5xl border border-canvas/10 bg-ink/95 p-3 shadow-glass-lg backdrop-blur-xl sm:p-4">
                {/* Kilau aksen halus di sudut panel */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-accent/25 blur-3xl"
                />

                <div className="relative flex items-center justify-between px-3 pb-2 pt-2 sm:px-4">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-canvas/60">Kontak & Sosial</p>
                  <span className="rounded-full bg-accent px-2.5 py-1 text-[0.7rem] font-bold text-accent-foreground">
                    {profile.socials.length} kanal
                  </span>
                </div>

                <motion.ul
                  variants={stagger}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, amount: 0.2 }}
                  className="relative divide-y divide-canvas/10"
                >
                  {profile.socials.map((social) => (
                    <ContactRow key={social.platform} social={social} />
                  ))}
                </motion.ul>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ---------------- Bilah bawah ---------------- */}
        <div className="container mt-20 pb-8 xl:pr-24">
          <div className="glass-panel flex flex-col gap-5 rounded-4xl px-5 py-5 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-display text-lg font-black text-ink">
                {profile.shortName}
                <span className="text-accent">.</span>
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {profile.name}. Seluruh karya
                dilindungi hak cipta.
              </p>
            </div>

            <nav aria-label="Navigasi footer">
              <ul className="flex flex-wrap gap-x-4 gap-y-2">
                {NAV_LINKS.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.href}
                      onClick={(event) => scrollToSection(event, link.href)}
                      className="text-sm font-semibold text-ink-muted transition-colors hover:text-accent"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="flex items-center justify-between gap-4 md:justify-end">
              <ThemeNote />
              <motion.a
                href="#home"
                onClick={handleTop}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.94 }}
                aria-label="Kembali ke atas"
                className="grid size-11 place-items-center rounded-full bg-ink text-canvas transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <ArrowUp className="size-5" aria-hidden />
              </motion.a>
            </div>
          </div>
        </div>
      </footer>
    </MotionConfig>
  );
}
