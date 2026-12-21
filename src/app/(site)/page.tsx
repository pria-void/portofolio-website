import Navbar from "@/components/Navbar";
import FloatingDock from "@/components/FloatingDock";
import Hero from "@/components/Hero";
import AboutSkills from "@/components/AboutSkills";
import Portfolio from "@/components/Portfolio";
import Timeline from "@/components/Timeline";
import Footer from "@/components/Footer";
import MarqueeBand from "@/components/experience/MarqueeBand";
import { getPortfolioContent } from "@/sanity/content";

/** Konten dari Sanity diperbarui tiap 60 detik (tanpa deploy ulang). */
export const revalidate = 60;

/**
 * Halaman utama (Server Component).
 * Komponen interaktif sudah bertanda "use client" masing-masing,
 * jadi halaman ini tetap di-render statis di server.
 *
 * Urutan section = urutan NAV_LINKS: home → about → skills → projects → journey,
 * lalu contact di footer. Wrapper overflow-x-clip menjadi pengaman terakhir
 * agar dekorasi bercak cat tidak memicu scroll horizontal.
 */
export default async function HomePage() {
  const { projects, timeline } = await getPortfolioContent();

  return (
    <div className="relative overflow-x-clip">
      <Navbar />
      <FloatingDock />

      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <MarqueeBand />
        <AboutSkills />
        <Portfolio projects={projects} />
        <Timeline timeline={timeline} />
      </main>

      <Footer />
    </div>
  );
}
