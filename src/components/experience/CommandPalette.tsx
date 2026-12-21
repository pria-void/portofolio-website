"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Command,
  CornerDownLeft,
  ExternalLink,
  LayoutDashboard,
  Moon,
  Palette,
  Power,
  Search,
  Sun,
  Terminal as TerminalIcon,
  Volume2,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import {
  NAV_LINKS,
  PORTFOLIO_TAB_GROUPS,
  getProjectsForTab,
  hero,
  profile,
  skillGroups,
} from "@/data/portfolioData";
import {
  EVT_BOOT_REPLAY,
  EVT_COMMAND_OPEN,
  EVT_PORTFOLIO_VIEW,
  isSoundOn,
  playSound,
  scrollToHash,
  setSound,
  switchPersona,
  usePersona,
  useSoundOn,
  type Persona,
} from "@/lib/experience";
import { useMounted, useThemeTransition } from "@/components/ThemeProvider";
import { getLenis } from "@/components/SmoothScroll";

/* ==================================================================
 * CommandPalette — Ctrl/⌘ + K (perintah) atau ` (terminal).
 * Dua tab: daftar perintah yang bisa dicari & terminal mini.
 * ================================================================== */

type Tab = "commands" | "terminal";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  keywords?: string;
  run: () => void;
}

interface TermLine {
  id: number;
  kind: "input" | "output" | "error" | "accent";
  content: ReactNode;
}

const PROMPT = `${profile.shortName.toLowerCase()}@portfolio:~$`;
const SECTION_TARGETS = [...NAV_LINKS.map((link) => link.id), "contact"];

export function CommandPalette() {
  const mounted = useMounted();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("commands");

  const openWith = useCallback((nextTab: Tab) => {
    setTab(nextTab);
    setOpen(true);
    playSound("open");
  }, []);

  // Pintasan global
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = target.closest("input, textarea, [contenteditable='true']");
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => {
          if (!value) playSound("open");
          return !value;
        });
        setTab("commands");
      } else if (event.key === "`" && !typing) {
        event.preventDefault();
        openWith("terminal");
      }
    };
    const onRequest = (event: Event) => openWith((event as CustomEvent<Tab | undefined>).detail ?? "commands");
    window.addEventListener("keydown", onKey);
    window.addEventListener(EVT_COMMAND_OPEN, onRequest);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(EVT_COMMAND_OPEN, onRequest);
    };
  }, [openWith]);

  // Kunci scroll halaman selama terbuka
  useEffect(() => {
    if (!open) return;
    const lenis = getLenis();
    lenis?.stop();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      lenis?.start();
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && <PaletteDialog key="palette" tab={tab} onTab={setTab} onClose={() => setOpen(false)} />}
    </AnimatePresence>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */

function PaletteDialog({ tab, onTab, onClose }: { tab: Tab; onTab: (tab: Tab) => void; onClose: () => void }) {
  const { theme, switchTheme } = useThemeTransition();
  const persona = usePersona();
  const soundOn = useSoundOn();

  /** Tutup lalu jalankan aksi yang butuh scroll halaman aktif kembali */
  const closeThen = useCallback(
    (action: () => void) => {
      onClose();
      window.setTimeout(action, 60);
    },
    [onClose],
  );

  const goTo = useCallback((id: string) => closeThen(() => scrollToHash(`#${id}`)), [closeThen]);
  const center = () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  const commands = useMemo<CommandItem[]>(() => {
    const nav: CommandItem[] = [
      ...NAV_LINKS.map((link) => ({
        id: `nav-${link.id}`,
        group: "Navigasi",
        label: `Ke ${link.label}`,
        hint: link.href,
        icon: link.icon,
        run: () => goTo(link.id),
      })),
      { id: "nav-contact", group: "Navigasi", label: "Ke Contact", hint: "#contact", icon: ArrowRight, run: () => goTo("contact") },
    ];
    const view: CommandItem[] = [
      {
        id: "theme",
        group: "Tampilan",
        label: theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap",
        icon: theme === "dark" ? Sun : Moon,
        keywords: "theme tema light dark",
        run: () => closeThen(() => switchTheme(theme === "dark" ? "light" : "dark", center())),
      },
      {
        id: "persona",
        group: "Tampilan",
        label: persona === "tech" ? "Pindah ke mode Designer" : "Pindah ke mode Tech",
        icon: persona === "tech" ? Palette : TerminalIcon,
        keywords: "persona mode designer tech",
        run: () => closeThen(() => switchPersona(undefined, center())),
      },
      {
        id: "sound",
        group: "Tampilan",
        label: soundOn ? "Matikan efek suara" : "Nyalakan efek suara",
        icon: soundOn ? VolumeX : Volume2,
        keywords: "sound suara audio",
        run: () => setSound(!soundOn),
      },
      {
        id: "canvas",
        group: "Tampilan",
        label: "Jelajahi karya di mode kanvas",
        icon: LayoutDashboard,
        keywords: "canvas kanvas portfolio karya projects",
        run: () =>
          closeThen(() => {
            window.dispatchEvent(new CustomEvent(EVT_PORTFOLIO_VIEW, { detail: "canvas" }));
            scrollToHash("#projects");
          }),
      },
      {
        id: "boot",
        group: "Tampilan",
        label: "Putar ulang layar boot",
        icon: Power,
        keywords: "boot bios restart",
        run: () => closeThen(() => window.dispatchEvent(new Event(EVT_BOOT_REPLAY))),
      },
      { id: "terminal", group: "Tampilan", label: "Buka terminal", hint: "`", icon: TerminalIcon, run: () => onTab("terminal") },
    ];
    const social: CommandItem[] = profile.socials.map((s) => ({
      id: `social-${s.platform}`,
      group: "Sosial",
      label: `${s.label}`,
      hint: s.handle,
      icon: ExternalLink,
      run: () => {
        window.open(s.href, s.href.startsWith("mailto:") ? "_self" : "_blank", "noopener,noreferrer");
        onClose();
      },
    }));
    return [...nav, ...view, ...social];
  }, [closeThen, goTo, onClose, onTab, persona, soundOn, switchTheme, theme]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      data-lenis-prevent
    >
      <button type="button" aria-label="Tutup" onClick={onClose} className="absolute inset-0 bg-canvas/60 backdrop-blur-md" />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        initial={{ opacity: 0, y: -16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        className="glass-panel-lg relative w-full max-w-2xl overflow-hidden rounded-[1.75rem] shadow-glass-lg"
      >
        {/* Tab */}
        <div className="flex items-center gap-1 border-b border-glass-border p-2">
          {(
            [
              ["commands", "Perintah", Command],
              ["terminal", "Terminal", TerminalIcon],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => onTab(value)}
              className={`relative inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
                tab === value ? "text-ink" : "text-ink-muted hover:text-ink"
              }`}
            >
              {tab === value && (
                <motion.span layoutId="palette-tab" className="absolute inset-0 rounded-full bg-accent/10 ring-1 ring-inset ring-accent/35" />
              )}
              <Icon className="relative size-4" aria-hidden />
              <span className="relative">{label}</span>
            </button>
          ))}
          <span className="ml-auto hidden items-center gap-1 pr-2 text-xs text-ink-subtle sm:flex">
            <kbd className="kbd">Esc</kbd> tutup
          </span>
        </div>

        {tab === "commands" ? <CommandList commands={commands} /> : <TerminalView onClose={onClose} goTo={goTo} />}
      </motion.div>
    </motion.div>
  );
}

/* --------------------------- Daftar perintah --------------------------- */
function CommandList({ commands }: { commands: CommandItem[] }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => `${c.label} ${c.group} ${c.hint ?? ""} ${c.keywords ?? ""}`.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => Math.min(filtered.length - 1, i + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (event.key === "Enter" && filtered[active]) {
      event.preventDefault();
      playSound("click");
      filtered[active].run();
    }
  };

  let lastGroup = "";
  return (
    <div>
      <label className="flex items-center gap-3 border-b border-glass-border px-5">
        <Search className="size-5 shrink-0 text-ink-subtle" aria-hidden />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Cari perintah… (mis. tema, tech, github)"
          aria-label="Cari perintah"
          className="h-14 w-full bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle"
        />
      </label>
      <ul ref={listRef} className="max-h-[50vh] overflow-y-auto p-2" role="listbox" aria-label="Perintah">
        {filtered.length === 0 && <li className="p-6 text-center text-sm text-ink-muted">Tidak ada perintah yang cocok.</li>}
        {filtered.map((command, index) => {
          const showGroup = command.group !== lastGroup;
          lastGroup = command.group;
          const Icon = command.icon;
          return (
            <li key={command.id} role="presentation">
              {showGroup && <p className="eyebrow px-3 pb-2 pt-3 text-[0.65rem]">{command.group}</p>}
              <button
                type="button"
                role="option"
                aria-selected={index === active}
                data-index={index}
                onMouseEnter={() => setActive(index)}
                onClick={() => {
                  playSound("click");
                  command.run();
                }}
                className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm font-semibold transition-colors ${
                  index === active ? "bg-accent/10 text-ink" : "text-ink-muted"
                }`}
              >
                <span
                  className={`grid size-8 place-items-center rounded-xl border border-glass-border ${index === active ? "text-accent" : ""}`}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="flex-1">{command.label}</span>
                {command.hint && <span className="font-mono text-xs text-ink-subtle">{command.hint}</span>}
                {index === active && <CornerDownLeft className="size-4 text-accent" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="flex items-center gap-3 border-t border-glass-border px-5 py-3 text-xs text-ink-subtle">
        <kbd className="kbd">↑</kbd>
        <kbd className="kbd">↓</kbd> pilih <kbd className="kbd">Enter</kbd> jalankan
        <span className="ml-auto">
          <kbd className="kbd">Ctrl</kbd> + <kbd className="kbd">K</kbd>
        </span>
      </p>
    </div>
  );
}

/* ------------------------------ Terminal ------------------------------ */
function TerminalView({ onClose, goTo }: { onClose: () => void; goTo: (id: string) => void }) {
  const { switchTheme } = useThemeTransition();
  const idRef = useRef(0);
  const [lines, setLines] = useState<TermLine[]>(() => [
    { id: -2, kind: "accent", content: `${profile.shortName} OS — terminal interaktif` },
    { id: -1, kind: "output", content: "Ketik 'help' untuk melihat perintah. Coba: neofetch, skills, hire --now" },
  ]);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  const print = (kind: TermLine["kind"], content: ReactNode) =>
    setLines((prev) => [...prev, { id: idRef.current++, kind, content }]);

  const center = () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  const execute = (raw: string) => {
    const input = raw.trim();
    print("input", input);
    if (!input) return;
    setHistory((prev) => [input, ...prev].slice(0, 30));
    const [cmd, ...args] = input.split(/\s+/);
    const arg = args.join(" ").toLowerCase();

    switch (cmd.toLowerCase()) {
      case "help":
        print(
          "output",
          <div className="grid gap-x-6 sm:grid-cols-2">
            {[
              ["whoami", "siapa saya"],
              ["neofetch", "info sistem"],
              ["about", "tentang saya"],
              ["skills", "daftar skill"],
              ["ls", "kategori karya"],
              ["cd <section>", "pindah section"],
              ["open <sosmed>", "buka sosial media"],
              ["theme <light|dark>", "ganti tema"],
              ["mode <designer|tech>", "ganti persona"],
              ["sound <on|off>", "efek suara"],
              ["hire --now", "ayo kerja sama!"],
              ["boot · clear · exit", "lain-lain"],
            ].map(([c, d]) => (
              <p key={c}>
                <span className="text-accent">{c}</span> <span className="text-ink-subtle">— {d}</span>
              </p>
            ))}
          </div>,
        );
        break;
      case "whoami":
        print("output", `${profile.name} — ${profile.role}. ${profile.tagline}`);
        break;
      case "about":
        print("output", hero.description);
        break;
      case "neofetch": {
        const total = skillGroups.reduce((s, g) => s + g.skills.length, 0);
        print(
          "output",
          <div className="flex gap-5">
            <pre className="text-accent leading-tight" aria-hidden>
              {"██████╗ \n██╔══██╗\n██████╔╝\n██╔═══╝ \n██║     \n╚═╝     "}
            </pre>
            <div className="leading-relaxed">
              <p>
                <span className="font-bold text-accent">{profile.shortName.toLowerCase()}</span>@<span className="font-bold text-accent">portfolio</span>
              </p>
              <p>---------------</p>
              <p><span className="text-accent">OS</span>: {profile.shortName} OS (Next.js 15)</p>
              <p><span className="text-accent">Role</span>: {profile.role}</p>
              <p><span className="text-accent">Skills</span>: {total} modul · {skillGroups.length} kategori</p>
              <p><span className="text-accent">Karya</span>: {getProjectsForTab(PORTFOLIO_TAB_GROUPS[0]).length} proyek</p>
              <p><span className="text-accent">Shell</span>: creativity-zsh</p>
              <p><span className="text-accent">Uptime</span>: selalu siap berkolaborasi</p>
            </div>
          </div>,
        );
        break;
      }
      case "skills":
        print(
          "output",
          <div className="space-y-1">
            {skillGroups.map((group) => (
              <p key={group.category}>
                <span className="text-accent">[{group.category}]</span> {group.skills.map((s) => s.name).join(", ")}
              </p>
            ))}
          </div>,
        );
        break;
      case "ls":
        print(
          "output",
          <div className="grid grid-cols-2 gap-x-6 sm:grid-cols-3">
            {PORTFOLIO_TAB_GROUPS.slice(1).map((group) => (
              <p key={group.value}>
                <span className="text-accent">{group.value}/</span> <span className="text-ink-subtle">({getProjectsForTab(group).length})</span>
              </p>
            ))}
          </div>,
        );
        break;
      case "cd": {
        const target = arg.replace(/^#|\/$/g, "");
        if (!target || target === "~") goTo("home");
        else if (SECTION_TARGETS.includes(target)) goTo(target);
        else if (target === "projects/canvas" || target === "canvas") {
          onClose();
          window.dispatchEvent(new CustomEvent(EVT_PORTFOLIO_VIEW, { detail: "canvas" }));
          window.setTimeout(() => scrollToHash("#projects"), 60);
        } else print("error", `cd: ${target}: section tidak ditemukan. Pilihan: ${SECTION_TARGETS.join(", ")}`);
        break;
      }
      case "open": {
        const social = profile.socials.find((s) => s.platform === arg || s.label.toLowerCase() === arg);
        if (social) {
          print("accent", `Membuka ${social.label} (${social.handle})…`);
          window.open(social.href, social.href.startsWith("mailto:") ? "_self" : "_blank", "noopener,noreferrer");
        } else print("error", `open: pilih salah satu → ${profile.socials.map((s) => s.platform).join(", ")}`);
        break;
      }
      case "theme":
        if (arg === "light" || arg === "dark") {
          switchTheme(arg, center());
          print("accent", `Tema diganti ke ${arg}.`);
        } else print("error", "theme: gunakan 'theme light' atau 'theme dark'");
        break;
      case "mode":
        if (arg === "designer" || arg === "tech") {
          print("accent", `Beralih ke mode ${arg}…`);
          window.setTimeout(() => {
            onClose();
            switchPersona(arg as Persona, center());
          }, 300);
        } else print("error", "mode: gunakan 'mode designer' atau 'mode tech'");
        break;
      case "sound":
        if (arg === "on" || arg === "off") {
          setSound(arg === "on");
          print("accent", `Efek suara ${arg === "on" ? "menyala" : "mati"}.`);
        } else print("output", `Efek suara saat ini: ${isSoundOn() ? "on" : "off"}`);
        break;
      case "hire":
      case "hire-me":
        playSound("success");
        print("accent", "✔ Permintaan diterima! Mengarahkan ke kontak…");
        window.setTimeout(() => goTo("contact"), 700);
        break;
      case "sudo":
        print("accent", `[sudo] izin diberikan. Tapi cara tercepat tetap: 'hire --now' 😉`);
        break;
      case "echo":
        print("output", args.join(" "));
        break;
      case "date":
        print("output", new Date().toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" }));
        break;
      case "boot":
        onClose();
        window.setTimeout(() => window.dispatchEvent(new Event(EVT_BOOT_REPLAY)), 60);
        break;
      case "clear":
        setLines([]);
        break;
      case "exit":
        onClose();
        break;
      default:
        print("error", `${cmd}: perintah tidak dikenal. Ketik 'help'.`);
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      execute(value);
      setValue("");
      setCursor(-1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const next = Math.min(history.length - 1, cursor + 1);
      if (history[next] !== undefined) {
        setCursor(next);
        setValue(history[next]);
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = cursor - 1;
      setCursor(Math.max(-1, next));
      setValue(next >= 0 ? history[next] : "");
    } else if (event.key.length === 1) {
      playSound("key");
    }
  };

  return (
    <div className="bg-[#05070A]/90 font-mono text-[0.8rem] text-slate-200 dark:bg-black/40">
      <div ref={scrollRef} className="h-[50vh] space-y-1.5 overflow-y-auto p-5" onClick={() => document.getElementById("terminal-input")?.focus()}>
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.kind === "error" ? "text-rose-400" : line.kind === "accent" ? "text-sky-300" : line.kind === "input" ? "text-white" : "text-slate-300"
            }
          >
            {line.kind === "input" ? (
              <span>
                <span className="text-emerald-400">{PROMPT}</span> {line.content}
              </span>
            ) : (
              line.content
            )}
          </div>
        ))}
        <label className="flex items-center gap-2">
          <span className="shrink-0 text-emerald-400">{PROMPT}</span>
          <input
            id="terminal-input"
            autoFocus
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={onKeyDown}
            spellCheck={false}
            autoComplete="off"
            aria-label="Perintah terminal"
            className="w-full bg-transparent text-white caret-sky-400 outline-none"
          />
        </label>
      </div>
    </div>
  );
}
