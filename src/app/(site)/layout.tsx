import type { Metadata, Viewport } from "next";
import { Archivo, Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SmoothScroll } from "@/components/SmoothScroll";
import { BootScreen } from "@/components/experience/BootScreen";
import { Experience } from "@/components/experience/Experience";
import { profile } from "@/data/portfolioData";
import "../globals.css";

// Headline tebal & padat (gaya editorial)
// Variable font (wght + wdth) → huruf headline bisa "melebar" saat didekati kursor
const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
// Monospace untuk mode TECH, terminal & boot screen
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
// Body text
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
// Kata aksen miring, mis. "Heart."
const accent = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-accent",
  display: "swap",
});

const EXPERIENCE_INIT_SCRIPT = `(function(){var d=document.documentElement;try{d.dataset.persona=localStorage.getItem('portfolio-persona')==='tech'?'tech':'designer';d.dataset.sound=localStorage.getItem('portfolio-sound')==='on'?'on':'off';if(matchMedia('(prefers-reduced-motion: reduce)').matches||sessionStorage.getItem('pria-booted')){d.dataset.booted='1';d.dataset.bootSkip='1';}}catch(e){d.dataset.persona='designer';d.dataset.booted='1';d.dataset.bootSkip='1';}})();`;

/**
 * Alamat website: NEXT_PUBLIC_SITE_URL (domain sendiri) →
 * domain produksi Vercel (otomatis) → localhost saat development.
 */
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${profile.name} — ${profile.role}`,
    template: `%s — ${profile.name}`,
  },
  description: profile.tagline,
  openGraph: {
    type: "website",
    title: `${profile.name} — ${profile.role}`,
    description: profile.tagline,
    locale: "id_ID",
    siteName: profile.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `${profile.name} — ${profile.role}`,
    description: profile.tagline,
  },
  icons: { icon: "/Assets/Project/Logo/logo-personal.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#090B10" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: next-themes memasang class "dark" sebelum hidrasi
    <html lang="id" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${accent.variable} ${mono.variable}`}>
      <head>
        {/* Dipasang sebelum paint: persona, status boot & suara → tanpa flash */}
        <script dangerouslySetInnerHTML={{ __html: EXPERIENCE_INIT_SCRIPT }} />
        <noscript>
          <style>{`#boot-screen{display:none!important}`}</style>
        </noscript>
      </head>
      <body>
        <ThemeProvider>
          <SmoothScroll>
            {/* Skip link untuk pengguna keyboard & screen reader */}
            <a
              href="#main"
              className="glass-pill-accent fixed left-4 top-4 z-[100] -translate-y-24 focus-visible:translate-y-0"
            >
              Lewati ke konten
            </a>
            <BootScreen />
            {children}
            <Experience />
          </SmoothScroll>
        </ThemeProvider>
      </body>
    </html>
  );
}
