import type { Config } from "tailwindcss";

/**
 * Design System — Glass Editorial
 * --------------------------------------------------------------
 * Semua warna dibaca dari CSS variable (format kanal RGB "r g b")
 * sehingga satu kelas Tailwind otomatis berganti nilai saat mode
 * berganti, DAN tetap mendukung modifier opacity: bg-accent/10.
 *
 * Proporsi 70 / 20 / 10:
 *   70%  canvas   → latar halaman & section          (bg-canvas)
 *   20%  ink      → teks utama, border, lapisan kaca  (text-ink, bg-glass)
 *   10%  accent   → CTA, highlight, glow, splatter     (bg-accent, text-accent)
 */
const withAlpha = (variable: string) => `rgb(var(${variable}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1280px" },
    },
    extend: {
      colors: {
        // 70% — dominan  (dinamai "canvas" agar tidak bentrok dengan text-base/font-size)
        canvas: {
          DEFAULT: withAlpha("--color-base"),
          raised: withAlpha("--color-base-raised"),
        },
        // 20% — sekunder (teks, garis, kaca)
        ink: {
          DEFAULT: withAlpha("--color-ink"),
          muted: withAlpha("--color-ink-muted"),
          subtle: withAlpha("--color-ink-subtle"),
        },
        glass: {
          DEFAULT: "rgb(var(--glass-rgb) / var(--glass-alpha))",
          border: "rgb(var(--glass-border-rgb) / var(--glass-border-alpha))",
        },
        // 10% — aksen
        accent: {
          DEFAULT: withAlpha("--color-accent"),
          strong: withAlpha("--color-accent-strong"),
          foreground: withAlpha("--color-accent-foreground"),
        },
      },
      fontFamily: {
        // Diisi lewat next/font di layout.tsx (lihat contoh)
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        accent: ["var(--font-accent)", "ui-serif", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        // Headline editorial tebal & padat (gaya referensi Ashif)
        "display-xl": ["clamp(2.5rem, 8vw, 6.5rem)", { lineHeight: "0.9", letterSpacing: "-0.03em", fontWeight: "900" }],
        "display-lg": ["clamp(2.5rem, 6vw, 4.5rem)", { lineHeight: "0.92", letterSpacing: "-0.025em", fontWeight: "900" }],
        "display-md": ["clamp(2rem, 4vw, 3rem)", { lineHeight: "0.95", letterSpacing: "-0.02em", fontWeight: "800" }],
        eyebrow: ["0.75rem", { lineHeight: "1", letterSpacing: "0.18em", fontWeight: "600" }],
      },
      borderRadius: {
        // Sudut membulat besar (gaya referensi Nova Forge)
        "4xl": "2rem",
        "5xl": "2.5rem",
        "6xl": "3rem",
      },
      backdropBlur: {
        xs: "2px",
      },
      boxShadow: {
        glass: "var(--shadow-glass)",
        "glass-lg": "var(--shadow-glass-lg)",
        glow: "0 0 0 1px rgb(var(--color-accent) / 0.35), 0 0 28px -4px rgb(var(--color-accent) / 0.45)",
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "splatter-in": {
          "0%": { opacity: "0", transform: "scale(0.6) rotate(-8deg)" },
          "100%": { opacity: "1", transform: "scale(1) rotate(0deg)" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-slow": "float 9s ease-in-out infinite",
        "splatter-in": "splatter-in 0.9s cubic-bezier(0.16, 1, 0.3, 1) both",
      },
    },
  },
  plugins: [],
};

export default config;
