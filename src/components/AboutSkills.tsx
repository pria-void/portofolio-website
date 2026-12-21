"use client";

import { MotionConfig, motion, type Variants } from "framer-motion";
import { ArrowUpRight, Check, MapPin } from "lucide-react";
import {
  aboutCards,
  aboutHeading,
  profile,
  skillGroups,
  skillsHeading,
  type AboutCard,
  type Skill,
  type SkillGroup,
} from "@/data/portfolioData";
import { scrollToSection } from "@/hooks/useActiveSection";
import HardwareLab from "@/components/HardwareLab";
import { SafeImage } from "@/components/SafeImage";
import { SectionHeading } from "@/components/SectionHeading";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_OUT_EXPO } },
};

const popIn: Variants = {
  hidden: { opacity: 0, scale: 0.9, y: 12 },
  show: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT_EXPO } },
};

/* ==================================================================
 * ABOUT — kartu peran
 * ================================================================== */
function RoleCard({ card, index }: { card: AboutCard; index: number }) {
  const Icon = card.icon;
  return (
    <motion.article
      variants={fadeUp}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className="glass-panel group p-5 hover:border-accent/40 hover:shadow-glow sm:p-6"
    >
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent ring-1 ring-inset ring-accent/25 transition-transform duration-300 group-hover:scale-110">
          <Icon className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-display text-lg font-black uppercase tracking-tight text-ink">{card.title}</h3>
            <span className="font-display text-xs font-bold text-ink-subtle" aria-hidden>
              0{index + 1}
            </span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{card.description}</p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {card.points.map((point) => (
              <li
                key={point}
                className="inline-flex items-center gap-1 rounded-full border border-glass-border bg-glass px-2.5 py-1 text-xs font-semibold text-ink"
              >
                <Check className="size-3 text-accent" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </motion.article>
  );
}

function AboutSection() {
  const avatarFallback = (
    <span
      aria-hidden
      className="grid size-14 place-items-center rounded-2xl bg-ink font-display text-xl font-black text-canvas"
    >
      {profile.shortName.charAt(0)}
    </span>
  );

  return (
    <section id="about" aria-labelledby="about-title" className="relative isolate overflow-x-clip py-20 lg:py-28">
      {/* Dekorasi bercak cat */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="paint-splatter -left-24 top-16 w-72 sm:w-96" />
        <div className="paint-splatter-streak paint-splatter-ink bottom-10 right-[-6rem] w-[28rem] opacity-[0.1]" />
      </div>

      <div className="container xl:pr-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          {/* --------------------- Kolom kiri: narasi --------------------- */}
          <div className="lg:col-span-7">
            <SectionHeading data={aboutHeading} titleId="about-title" />

            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.3 }}
              className="mt-8 max-w-2xl space-y-4"
            >
              {profile.about.map((paragraph) => (
                <motion.p key={paragraph} variants={fadeUp} className="text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
                  {paragraph}
                </motion.p>
              ))}

              <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-4 pt-4">
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={profile.images.avatar}
                    alt={`Foto ${profile.name}`}
                    width={56}
                    height={56}
                    className="size-14 rounded-2xl object-cover ring-2 ring-accent/30"
                    fallback={avatarFallback}
                  />
                  <div>
                    <p className="font-display text-base font-black text-ink">{profile.name}</p>
                    <p className="flex items-center gap-1 text-sm text-ink-muted">
                      <MapPin className="size-3.5" aria-hidden />
                      {profile.location}
                    </p>
                  </div>
                </div>

                <motion.a
                  href="#journey"
                  onClick={(event) => scrollToSection(event, "#journey")}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  className="glass-pill-ink ml-auto transition-[color,background-color,border-color,box-shadow] sm:ml-0"
                >
                  Lihat Perjalanan
                  <ArrowUpRight className="size-4" aria-hidden />
                </motion.a>
              </motion.div>
            </motion.div>
          </div>

          {/* --------------------- Kolom kanan: 3 kartu --------------------- */}
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            className="flex flex-col justify-center gap-4 lg:col-span-5"
          >
            {aboutCards.map((card, index) => (
              <RoleCard key={card.id} card={card} index={index} />
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ==================================================================
 * SKILLS — grid icon rectangle kaca
 * ================================================================== */
function SkillTile({ skill }: { skill: Skill }) {
  const Fallback = skill.fallbackIcon;
  const fallback = Fallback ? (
    <Fallback className="size-6 text-accent" aria-hidden />
  ) : (
    <span aria-hidden className="font-display text-lg font-black text-accent">
      {skill.name.charAt(0)}
    </span>
  );

  return (
    <motion.li
      variants={popIn}
      whileHover={{ scale: 1.04, y: -3 }}
      transition={{ type: "spring", stiffness: 350, damping: 22 }}
      className="group flex items-center gap-3 rounded-2xl border border-glass-border bg-glass p-3 transition-[border-color,box-shadow,background-color] duration-300 hover:border-accent/40 hover:bg-accent/5 hover:shadow-glow"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-glass-border bg-canvas/70 shadow-glass">
        <SafeImage
          src={skill.icon}
          alt=""
          width={28}
          height={28}
          className="size-7 rounded-md object-contain"
          fallback={fallback}
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold leading-tight text-ink">{skill.name}</span>
        {skill.detail && (
          <span className="mt-0.5 block text-xs leading-snug text-ink-muted">{skill.detail}</span>
        )}
      </span>
    </motion.li>
  );
}

function SkillGroupCard({ group }: { group: SkillGroup }) {
  const Icon = group.icon;
  return (
    <motion.article variants={fadeUp} className="glass-panel p-5 sm:p-6">
      <header className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ink text-canvas">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-xl font-black uppercase tracking-tight text-ink">{group.category}</h3>
            <span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-bold text-accent">
              {group.skills.length} skill
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-muted">{group.description}</p>
        </div>
      </header>

      <motion.ul
        variants={stagger}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
        className="mt-5 grid gap-3 sm:grid-cols-2"
      >
        {group.skills.map((skill) => (
          <SkillTile key={skill.name} skill={skill} />
        ))}
      </motion.ul>
    </motion.article>
  );
}

function SkillsSection() {
  const totalSkills = skillGroups.reduce((sum, group) => sum + group.skills.length, 0);

  return (
    <section id="skills" aria-labelledby="skills-title" className="relative isolate overflow-x-clip py-20 lg:py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="paint-splatter right-[-5rem] top-24 w-80 sm:w-[26rem]" />
      </div>

      <div className="container xl:pr-24">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading data={skillsHeading} titleId="skills-title" />

          {/* Ringkasan angka ala editorial */}
          <motion.dl
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            className="glass-panel flex shrink-0 divide-x divide-glass-border rounded-full px-2 py-3"
          >
            <div className="px-5 text-center">
              <dt className="text-xs font-semibold text-ink-muted">Kategori</dt>
              <dd className="font-display text-2xl font-black text-ink">{skillGroups.length}</dd>
            </div>
            <div className="px-5 text-center">
              <dt className="text-xs font-semibold text-ink-muted">Skill & Tools</dt>
              <dd className="font-display text-2xl font-black text-ink">
                {totalSkills}
                <span className="text-accent">+</span>
              </dd>
            </div>
          </motion.dl>
        </div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.1 }}
          className="mt-12 grid gap-5 lg:grid-cols-2"
        >
          {skillGroups.map((group) => (
            <SkillGroupCard key={group.category} group={group} />
          ))}
        </motion.div>

        <HardwareLab />
      </div>
    </section>
  );
}

/* ==================================================================
 * EXPORT
 * ================================================================== */
export default function AboutSkills() {
  return (
    <MotionConfig reducedMotion="user">
      <AboutSection />
      <SkillsSection />
    </MotionConfig>
  );
}
