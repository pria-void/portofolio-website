/**
 * portfolioData.ts — Single source of truth konten portofolio.
 * ------------------------------------------------------------------
 * • Semua path mengarah ke /public/Assets/... dan SUDAH disesuaikan
 *   dengan nama file asli di folder Assets Anda.
 * • Path disimpan "mentah" (boleh ada spasi). Saat dirender, bungkus
 *   dengan assetUrl() agar spasi/karakter khusus ter-encode aman:
 *     <Image src={assetUrl(project.cover)} ... />
 * • Teks bertanda  TODO  adalah dummy — tinggal ganti.
 * • Path dicek di level tipe: kategori 'Web' hanya menerima
 *   "/Assets/Project/Web/...", dst. Salah folder = error TypeScript.
 * ------------------------------------------------------------------ */

import type { LucideIcon } from "lucide-react";
import {
  Clapperboard,
  Cpu,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  Mail,
  Monitor,
  Network,
  Newspaper,
  Palette,
  PenTool,
  Camera,
  Terminal,
  Wrench,
  Brush,
  House,
  UserRound,
  Sparkles,
  Route,
} from "lucide-react";

/* ==================================================================
 * 1. PRIMITIF & PATH ASET
 * ================================================================== */

/** Folder di dalam /public/Assets (persis seperti di disk, case-sensitive). */
export const ASSET_FOLDERS = {
  profile: "Background & Profile",
  icon: "Icon",
  illustration: "Ilustrasi",
  activity: "Kegiatan",
  web: "Project/Web",
  feed: "Project/Feed",
  leaflet: "Project/Leaflet",
  poster: "Project/Poster",
  logo: "Project/Logo",
  video: "Project/Edit Video",
  photo: "Project/Photografer",
  hardware: "Project/Trubleshooting Hardware",
} as const;

export type AssetFolderKey = keyof typeof ASSET_FOLDERS;
export type AssetFolder = (typeof ASSET_FOLDERS)[AssetFolderKey];

/** Path aset di dalam folder tertentu, mis. "/Assets/Icon/figma.png". */
export type AssetPathIn<F extends AssetFolder> = `/Assets/${F}/${string}`;
/** URL gambar dari CMS (Sanity CDN). */
export type RemoteAsset = `https://${string}`;
/** Path aset mana pun di /public/Assets, atau URL dari CMS. */
export type AssetPath = AssetPathIn<AssetFolder> | RemoteAsset;

export type IconAssetPath = AssetPathIn<"Icon">;
export type LogoAssetPath = AssetPathIn<"Project/Logo">;
export type ActivityAssetPath = AssetPathIn<"Kegiatan"> | RemoteAsset;
export type ProfileAssetPath = AssetPathIn<"Background & Profile">;

/** Bentuk path ber-tipe dari key folder + nama file. */
export function asset<K extends AssetFolderKey>(
  folder: K,
  file: string,
): AssetPathIn<(typeof ASSET_FOLDERS)[K]> {
  return `/Assets/${ASSET_FOLDERS[folder]}/${file}` as AssetPathIn<(typeof ASSET_FOLDERS)[K]>;
}

/**
 * Encode path untuk dipakai di src <img>/<Image>/<video>.
 * Setiap segmen di-encode (spasi → %20, & → %26, koma, kurung, dll).
 */
export function assetUrl(path: AssetPath): string {
  if (/^https?:\/\//.test(path)) return path;
  return path
    .split("/")
    .map((segment) => (segment ? encodeURIComponent(segment) : segment))
    .join("/");
}

/** Rasio tampilan kartu — memudahkan layout masonry/grid tanpa CLS. */
export type AspectRatio = "square" | "portrait" | "landscape" | "wide";

export const ASPECT_CLASS: Record<AspectRatio, string> = {
  square: "aspect-square",
  portrait: "aspect-[4/5]",
  landscape: "aspect-[4/3]",
  wide: "aspect-video",
};

/* ==================================================================
 * 2. PROFIL, HERO, CTA, HIGHLIGHT
 * ================================================================== */

export type SocialPlatform = "instagram" | "linkedin" | "tiktok" | "threads" | "github" | "email";

export interface SocialLink {
  platform: SocialPlatform;
  label: string;
  handle: string;
  href: string;
  /** Ikon dari /Assets/Icon. Kosongkan untuk memakai fallbackIcon. */
  icon?: IconAssetPath;
  fallbackIcon?: LucideIcon;
}

export interface Profile {
  name: string;
  shortName: string;
  role: string;
  tagline: string;
  location: string;
  email: string;
  /** Status ketersediaan, tampil sebagai badge .glass-pill */
  availability: { open: boolean; label: string };
  about: readonly string[];
  images: {
    /** Logo personal di navbar. Bila file belum ada → fallback monogram. */
    logo: LogoAssetPath;
    /** Foto profil (avatar navbar / About) */
    avatar: ProfileAssetPath;
    /** Karakter anime 3D — focal point Hero */
    heroCharacter: ProfileAssetPath;
    /** Background bercak cat / scene */
    heroBackground: ProfileAssetPath;
    /** Gambar pendukung section About */
    aboutImage: ProfileAssetPath;
  };
  resumeUrl?: string;
  socials: readonly SocialLink[];
}

export type CtaVariant = "accent" | "ink" | "glass";

export interface CtaButton {
  label: string;
  href: string;
  variant: CtaVariant;
  icon?: LucideIcon;
  external?: boolean;
}

export interface HeroContent {
  eyebrow: string;
  /** Baris headline tebal (uppercase, font-display) */
  headlineLines: readonly string[];
  /** Kata aksen miring berwarna (font-accent, .headline-accent) */
  accentWord: string;
  description: string;
  ctas: readonly [CtaButton, CtaButton];
  /** Teks vertikal/tulisan tangan di sisi kanan hero */
  sideNotes: readonly string[];
}

export interface HeroHighlight {
  id: string;
  value: string;
  label: string;
  description: string;
  icon: LucideIcon;
  /** Anchor section tujuan saat kartu diklik, mis. "#projects" */
  href: `#${string}`;
  /** Thumbnail kecil (opsional); bila gagal dimuat → ikon */
  thumbnail?: AssetPath;
}

export const profile: Profile = {
  name: "Pria",
  shortName: "PRIA", // logo teks navbar
  role: "Creative Designer & IT Support",
  tagline: "Merancang visual yang bercerita, merawat sistem yang bekerja.",
  location: "Kota Serang, Banten, Indonesia",
  email: "priaabdullah05@gmail.com",
  availability: { open: true, label: "Terbuka untuk proyek & kolaborasi" },
  about: [
    "Saya seorang desainer grafis dan praktisi IT yang terbiasa bekerja di dua dunia: kreatif dan teknis.",
    "Sehari-hari saya membuat konten media sosial, poster, dan leaflet untuk layanan kesehatan, sekaligus menangani instalasi jaringan, OS, dan perawatan perangkat.",
    "Di luar pekerjaan, saya menggambar ilustrasi bergaya anime, memotret, dan mengedit video pendek.",
  ],
  images: {
    // Logo personal "P" (PNG transparan, garis hitam — dibalik jadi putih di mode gelap)
    logo: "/Assets/Project/Logo/logo-personal.png",
    // TODO: pilih file yang sesuai dari folder "Background & Profile".
    // heroCharacter sebaiknya PNG/WebP transparan (mis. "karakter.png").
    avatar: "/Assets/Background & Profile/WhatsApp Image 2026-12-09 at 23.58.25.jpeg",
    heroCharacter: "/Assets/Background & Profile/hero-pria.webp",
    heroBackground: "/Assets/Background & Profile/WhatsApp Image 2026-12-10 at 00.10.42.jpeg",
    aboutImage: "/Assets/Background & Profile/WhatsApp Image 2026-12-10 at 00.12.23.jpeg",
  },
  // CV: simpan file di /public/cv.pdf lalu aktifkan baris ini → tombol "Unduh CV" muncul di Footer
  // resumeUrl: "/cv.pdf",
  socials: [
    { platform: "instagram", label: "Instagram", handle: "@pria_1o", href: "https://www.instagram.com/pria_1o/", icon: "/Assets/Icon/instragram.png" },
    { platform: "linkedin", label: "LinkedIn", handle: "in/pria-abdullah", href: "https://www.linkedin.com/in/pria-abdullah/", icon: "/Assets/Icon/linkedin.png" },
    { platform: "tiktok", label: "TikTok", handle: "@pria.ya0", href: "https://www.tiktok.com/@pria.ya0", icon: "/Assets/Icon/tiktok.png" },
    { platform: "threads", label: "Threads", handle: "@pria_01", href: "https://www.threads.net/@pria_01", icon: "/Assets/Icon/threads.webp" },
    { platform: "github", label: "GitHub", handle: "pria-void", href: "https://github.com/pria-void", icon: "/Assets/Icon/github.png" },
    { platform: "email", label: "Email", handle: "priaabdullah05@gmail.com", href: "mailto:priaabdullah05@gmail.com", fallbackIcon: Mail },
  ],
};

export const hero: HeroContent = {
  eyebrow: "Design • Develop • Explore",
  headlineLines: ["Crafting", "Visuals &", "Systems with"],
  accentWord: "Heart.",
  description:
    "Desainer grafis & IT support yang mengubah ide menjadi konten visual, ilustrasi, video, dan sistem yang andal — satu proyek, satu cerita.",
  ctas: [
    { label: "Lihat Karya", href: "#projects", variant: "accent", icon: LayoutGrid },
    { label: "Kenali Saya", href: "#about", variant: "glass" },
  ],
  sideNotes: ["Design", "Build", "Fix", "Repeat"],
};

/** Versi hero untuk mode TECH (persona kedua) — ditukar lewat CSS tanpa flash */
export const techHero = {
  eyebrow: "system.online — build 2.6",
  headlineLines: ["Building", "Systems &", "Pixels with"],
  accentWord: "Logic.",
  description:
    "Mode teknis aktif: IT support & web developer yang merakit, mendiagnosa, dan menulis kode — dari kabel LAN sampai halaman web yang sedang kamu lihat.",
} as const;

export const heroHighlights: readonly [HeroHighlight, HeroHighlight, HeroHighlight] = [
  {
    id: "designer",
    value: "100+",
    label: "Desain Konten",
    description: "Feed, poster & leaflet untuk kampanye layanan kesehatan.",
    icon: Palette,
    href: "#projects",
    thumbnail: "/Assets/Project/Feed/121.png",
  },
  {
    id: "storyteller",
    value: "18",
    label: "Ilustrasi Anime",
    description: "Karya ilustrasi bergaya Studio Ghibli yang hangat & detail.",
    icon: Brush,
    href: "#projects",
    thumbnail: "/Assets/Ilustrasi/ilustrasi_1.jpg",
  },
  {
    id: "technician",
    value: "4+",
    label: "Bidang IT",
    description: "Jaringan, kabel LAN, instalasi Windows & Linux.",
    icon: Cpu,
    href: "#skills",
    thumbnail: "/Assets/Project/Trubleshooting Hardware/Kabel LAN.jpeg",
  },
];

/* ==================================================================
 * 2b. KONTEN SECTION (About, Skills, Projects)
 * ================================================================== */

export interface SectionHeading {
  /** Nomor urut editorial, mis. "01" */
  index: string;
  eyebrow: string;
  headlineLines: readonly string[];
  accentWord: string;
  description: string;
}

export interface AboutCard {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  /** Poin singkat (maks. 3) */
  points: readonly string[];
}

export const aboutHeading: SectionHeading = {
  index: "01",
  eyebrow: "About Me",
  headlineLines: ["A Designer.", "A Builder.", "A Lifelong"],
  accentWord: "Learner.",
  description: "Kreatif di depan layar, teliti di balik perangkat.",
};

export const aboutCards: readonly [AboutCard, AboutCard, AboutCard] = [
  {
    id: "creator",
    title: "Visual Creator",
    description: "Merancang konten yang jelas, konsisten, dan mudah dipahami audiens.",
    icon: Palette,
    points: ["Feed & carousel", "Poster & leaflet", "Logo & lencana"],
  },
  {
    id: "storyteller",
    title: "Storyteller",
    description: "Menghidupkan cerita lewat ilustrasi, foto, dan video pendek.",
    icon: Clapperboard,
    points: ["Ilustrasi anime", "Fotografi", "Edit video"],
  },
  {
    id: "problem-solver",
    title: "Problem Solver",
    description: "Menjaga perangkat & jaringan tetap berjalan, lalu membangun web yang rapi.",
    icon: Wrench,
    points: ["Jaringan & LAN", "Instalasi OS", "Web development"],
  },
];

export const skillsHeading: SectionHeading = {
  index: "02",
  eyebrow: "Skills",
  headlineLines: ["Tools in", "My Creative"],
  accentWord: "Toolbox.",
  description: "Perangkat dan keahlian yang saya pakai untuk mengubah ide menjadi karya nyata.",
};

export const projectsHeading: SectionHeading = {
  index: "03",
  eyebrow: "Projects",
  headlineLines: ["Selected", "Works &"],
  accentWord: "Stories.",
  description: "Kumpulan karya dari desain grafis, ilustrasi, video, fotografi, hingga pekerjaan teknis.",
};

export const journeyHeading: SectionHeading = {
  index: "04",
  eyebrow: "Journey",
  headlineLines: ["Learning", "Step by"],
  accentWord: "Step.",
  description: "Workshop, pelatihan, kegiatan sosial, dan pencapaian yang membentuk cara saya berkarya.",
};

export const contactHeading: SectionHeading = {
  index: "05",
  eyebrow: "Get in Touch",
  headlineLines: ["Let's Build", "Something"],
  accentWord: "Cool.",
  description: "Terbuka untuk kolaborasi, proyek lepas, atau sekadar ngobrol soal desain dan teknologi.",
};

/* ==================================================================
 * 3. SKILLS
 * ================================================================== */

export const SKILL_CATEGORIES = [
  "Web Development",
  "Graphic Design",
  "Video & Photography",
  "IT & Hardware",
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];
export type SkillLevel = "Dasar" | "Menengah" | "Mahir";

export interface Skill {
  name: string;
  /** Ikon dari /Assets/Icon. Bila belum ada file, isi fallbackIcon. */
  icon?: IconAssetPath;
  fallbackIcon?: LucideIcon;
  level: SkillLevel;
  /** Keterangan singkat yang tampil di bawah nama skill */
  detail?: string;
}

/** Nilai numerik level (1–3) untuk indikator batang */
export const SKILL_LEVEL_VALUE: Record<SkillLevel, 1 | 2 | 3> = {
  Dasar: 1,
  Menengah: 2,
  Mahir: 3,
};

export interface SkillGroup {
  category: SkillCategory;
  description: string;
  icon: LucideIcon;
  skills: readonly Skill[];
}

export const skillGroups: readonly SkillGroup[] = [
  {
    category: "Web Development",
    description: "Membangun antarmuka web yang cepat, responsif, dan mudah dirawat.",
    icon: Globe,
    skills: [
      { name: "HTML", icon: "/Assets/Icon/html.png", level: "Mahir", detail: "Struktur semantik & aksesibel" },
      { name: "CSS", icon: "/Assets/Icon/css.webp", level: "Mahir", detail: "Layout responsif, Tailwind CSS" },
      { name: "JavaScript", icon: "/Assets/Icon/js.png", level: "Menengah", detail: "Interaksi UI & DOM" },
      { name: "Next.js", icon: "/Assets/Icon/next js logo.png", level: "Menengah", detail: "App Router, SSG & optimasi gambar" },
      { name: "GitHub", icon: "/Assets/Icon/github.png", level: "Menengah", detail: "Version control & kolaborasi" },
    ],
  },
  {
    category: "Graphic Design",
    description: "Konten media sosial, poster, leaflet, logo, dan ilustrasi.",
    icon: PenTool,
    skills: [
      { name: "Canva", icon: "/Assets/Icon/canva.png", level: "Mahir", detail: "Feed, poster, leaflet & presentasi" },
      { name: "Figma", icon: "/Assets/Icon/figma.png", level: "Menengah", detail: "Wireframe, UI kit & prototipe" },
      { name: "Ilustrasi Digital", fallbackIcon: Brush, level: "Menengah", detail: "Gaya anime & Studio Ghibli" },
    ],
  },
  {
    category: "Video & Photography",
    description: "Editing video pendek, motion sederhana, dan fotografi.",
    icon: Clapperboard,
    skills: [
      { name: "CapCut", icon: "/Assets/Icon/capcut.jpg", level: "Mahir", detail: "Reels, TikTok & motion teks" },
      { name: "Fotografi", fallbackIcon: Camera, level: "Menengah", detail: "Potret & dokumentasi acara" },
      { name: "Animasi & Motion", fallbackIcon: Clapperboard, level: "Dasar", detail: "Animasi pendek & transisi" },
    ],
  },
  {
    category: "IT & Hardware",
    description: "Instalasi, troubleshooting, dan perawatan perangkat & jaringan.",
    icon: Wrench,
    skills: [
      { name: "Cloud Services", icon: "/Assets/Icon/cloud logo.webp", level: "Dasar", detail: "Penyimpanan & sinkronisasi data" },
      { name: "Jaringan & LAN", fallbackIcon: Network, level: "Menengah", detail: "Crimping, IP & troubleshooting" },
      { name: "Windows", fallbackIcon: Monitor, level: "Mahir", detail: "Instalasi, driver & optimasi" },
      { name: "Linux", fallbackIcon: Terminal, level: "Menengah", detail: "Instalasi & konfigurasi dasar" },
      { name: "Perakitan & Perbaikan PC", fallbackIcon: Cpu, level: "Menengah", detail: "Diagnosa & penggantian komponen" },
    ],
  },
];

/* ==================================================================
 * 4. PROYEK PORTOFOLIO
 * ================================================================== */

export const PORTFOLIO_CATEGORIES = [
  "Web",
  "Feed",
  "Leaflet",
  "Logo",
  "Illustration",
  "Edit Video",
  "Photography",
  "Troubleshooting Hardware",
] as const;

export type PortfolioCategory = (typeof PORTFOLIO_CATEGORIES)[number];
export type MediaType = "image" | "video";

/** Folder sumber yang SAH untuk tiap kategori (dicek oleh TypeScript). */
interface CategoryFolderMap {
  Web: "Project/Web";
  Feed: "Project/Feed";
  Leaflet: "Project/Leaflet" | "Project/Poster";
  Logo: "Project/Logo";
  Illustration: "Ilustrasi";
  "Edit Video": "Project/Edit Video";
  Photography: "Project/Photografer";
  "Troubleshooting Hardware": "Project/Trubleshooting Hardware";
}

export type CategoryAssetPath<C extends PortfolioCategory> = AssetPathIn<CategoryFolderMap[C]> | RemoteAsset;

interface PortfolioProjectBase<C extends PortfolioCategory> {
  /** Unik & stabil — dipakai sebagai key React dan slug modal/URL */
  id: string;
  title: string;
  category: C;
  /** Gambar sampul kartu */
  cover: CategoryAssetPath<C>;
  /** Teks alternatif cover (aksesibilitas) */
  alt: string;
  /** Gambar tambahan untuk modal detail / carousel */
  gallery?: readonly CategoryAssetPath<C>[];
  aspect?: AspectRatio;
  featured?: boolean;
  client?: string;
  year?: number;
  role?: string;
  tools?: readonly string[];
  summary?: string;
  highlights?: readonly string[];
  link?: { label: string; href: string };
}

/** Kategori non-video: hanya gambar. */
interface ImageMedia {
  mediaType?: "image";
  videoUrl?: never;
}

/** Kategori 'Edit Video': boleh gambar (thumbnail) atau video. */
type VideoCapableMedia =
  | { mediaType: "image"; videoUrl?: never }
  | {
      mediaType: "video";
      /** File lokal (/Assets/Project/Edit Video/x.mp4) atau URL embed (YouTube/Drive) */
      videoUrl: CategoryAssetPath<"Edit Video"> | `https://${string}`;
    };

type ProjectOf<C extends PortfolioCategory> = PortfolioProjectBase<C> &
  (C extends "Edit Video" ? VideoCapableMedia : ImageMedia);

/** Union terdiskriminasi per kategori — category menentukan path & media yang sah. */
export type PortfolioProject = { [C in PortfolioCategory]: ProjectOf<C> }[PortfolioCategory];

/* ---------- Helper internal untuk seri gambar bernomor ---------- */
const feed = (file: string) => asset("feed", file);
const poster = (file: string) => asset("poster", file);
const illustration = (n: number) => asset("illustration", `ilustrasi_${n}.jpg`);

const ILLUSTRATION_TITLES = [
  "Senja di Bukit Ilalang",
  "Kereta Menuju Kota Awan",
  "Rumah Kayu di Tepi Danau",
  "Gadis dan Kucing Hutan",
  "Pasar Malam Lentera",
  "Hujan Pertama Musim Panas",
  "Perpustakaan di Atas Pohon",
  "Pelabuhan Pagi",
  "Ladang Bunga Matahari",
  "Penjaga Kuil Tua",
  "Sepeda Menuju Sekolah",
  "Langit Penuh Layang-layang",
  "Kafe Kecil di Ujung Gang",
  "Hutan Kabut",
  "Teman dari Langit",
  "Jalan Pulang",
  "Toko Roti Nenek",
  "Malam Berbintang di Desa",
] as const;

const illustrationProjects: readonly ProjectOf<"Illustration">[] = ILLUSTRATION_TITLES.map((title, i) => ({
  id: `ilustrasi-${String(i + 1).padStart(2, "0")}`,
  title,
  category: "Illustration" as const,
  cover: illustration(i + 1),
  alt: `Ilustrasi bergaya anime: ${title}`,
  aspect: "landscape" as const,
  featured: i < 3,
  year: 2026,
  role: "Illustrator",
  tools: ["Ilustrasi Digital"],
  summary: "Ilustrasi bergaya anime Studio Ghibli dengan palet hangat dan detail lingkungan yang kaya.", // TODO
}));

export const projects: readonly PortfolioProject[] = [
  /* ----------------------------- WEB ----------------------------- */
  {
    id: "web-company-profile",
    title: "Website Company Profile",
    category: "Web",
    cover: "/Assets/Project/Web/web 1.JPG",
    alt: "Tampilan halaman utama website company profile",
    aspect: "wide",
    featured: true,
    year: 2026,
    role: "Web Designer & Developer",
    tools: ["Next.js", "Tailwind CSS", "Figma"],
    summary: "Website profil perusahaan yang responsif dengan fokus pada kecepatan muat dan kejelasan informasi layanan.", // TODO
    highlights: ["Desain responsif mobile-first", "Skor Lighthouse 90+", "Struktur konten ramah SEO"],
    link: { label: "Kunjungi situs", href: "https://example.com" }, // TODO
  },
  {
    id: "web-landing-campaign",
    title: "Landing Page Kampanye",
    category: "Web",
    cover: "/Assets/Project/Web/web 2.jpeg",
    alt: "Landing page kampanye promosi",
    aspect: "wide",
    year: 2026,
    role: "UI/UX Designer",
    tools: ["Figma", "HTML", "CSS", "JavaScript"],
    summary: "Landing page satu halaman untuk kampanye promosi dengan CTA pendaftaran yang jelas.", // TODO
    highlights: ["Wireframe → prototipe di Figma", "Form pendaftaran sederhana"],
  },
  {
    id: "web-dashboard-ui",
    title: "Desain UI Dashboard",
    category: "Web",
    cover: "/Assets/Project/Web/web 3.png",
    alt: "Desain antarmuka dashboard",
    aspect: "wide",
    year: 2025,
    role: "UI Designer",
    tools: ["Figma"],
    summary: "Eksplorasi antarmuka dashboard admin dengan hierarki data yang mudah dipindai.", // TODO
  },

  /* ----------------------------- FEED ---------------------------- */
  {
    id: "feed-edukasi-kesehatan",
    title: "Seri Edukasi Kesehatan",
    category: "Feed",
    cover: feed("121.png"),
    alt: "Konten Instagram edukasi kesehatan",
    gallery: ["121", "122", "123", "124", "125", "142", "143", "144", "145", "146", "147", "149", "150"].map((n) => feed(`${n}.png`)),
    aspect: "portrait",
    featured: true,
    client: "RS Budiasih", // TODO: pastikan
    year: 2026,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Rangkaian konten feed Instagram untuk edukasi kesehatan pasien dengan gaya visual yang konsisten.",
    highlights: ["Template visual konsisten per seri", "Bahasa sederhana & mudah dipahami awam"],
  },
  {
    id: "feed-promo-layanan",
    title: "Konten Promo Layanan",
    category: "Feed",
    cover: feed("151.png"),
    alt: "Konten promosi layanan rumah sakit",
    gallery: ["151", "152", "153", "156", "157", "158", "159", "160", "161", "162", "163"].map((n) => feed(`${n}.png`)),
    aspect: "portrait",
    year: 2026,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Konten promosi layanan dan paket pemeriksaan untuk media sosial.", // TODO
  },
  {
    id: "feed-hari-besar",
    title: "Ucapan Hari Besar & Momen",
    category: "Feed",
    cover: feed("169.png"),
    alt: "Konten ucapan hari besar",
    gallery: ["169", "170", "171", "172", "173", "175", "176", "177", "178", "180", "181", "182", "183", "184"].map((n) => feed(`${n}.png`)),
    aspect: "portrait",
    year: 2026,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Konten momen & hari besar nasional dengan identitas brand tetap terjaga.", // TODO
  },
  {
    id: "feed-seri-awal",
    title: "Seri Konten Informasi",
    category: "Feed",
    cover: feed("1.png"),
    alt: "Seri konten informasi media sosial",
    gallery: ["1", "2", "3", "4", "35", "36", "37", "38", "39", "40", "41", "42"].map((n) => feed(`${n}.png`)),
    aspect: "portrait",
    year: 2025,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Konten informasi carousel untuk meningkatkan engagement akun.", // TODO
  },
  {
    id: "feed-ai-visual",
    title: "Eksplorasi Visual AI",
    category: "Feed",
    cover: feed("ChatGPT Image 23 Jul 2026, 12.05.36.png"),
    alt: "Visual konten hasil eksplorasi AI generatif",
    gallery: [
      feed("ChatGPT Image 23 Jul 2026, 12.05.36.png"),
      feed("ChatGPT Image 23 Jul 2026, 13.51.49.png"),
      feed("ChatGPT Image 23 Jul 2026, 13.53.22.png"),
      feed("ChatGPT Image 23 Jul 2026, 14.07.29.png"),
      feed("ChatGPT Image 23 Jul 2026, 14.35.36.png"),
      feed("ChatGPT Image May 21, 2026, 08_50_12 PM.png"),
      feed("ChatGPT Image May 21, 2026, 08_50_22 PM (1).png"),
      feed("ChatGPT Image May 21, 2026, 08_50_23 PM (2).png"),
      feed("ChatGPT Image May 21, 2026, 08_50_23 PM (3).png"),
      feed("ChatGPT Image May 21, 2026, 08_50_25 PM (4).png"),
      feed("ChatGPT Image May 21, 2026, 08_50_26 PM (5).png"),
      feed("ChatGPT Image May 21, 2026, 08_50_27 PM (6).png"),
    ],
    aspect: "square",
    year: 2026,
    role: "Prompt Designer & Editor",
    tools: ["ChatGPT", "Canva"],
    summary: "Eksplorasi visual berbasis AI generatif yang dikurasi dan disunting untuk kebutuhan konten.",
  },
  {
    id: "feed-pengenalan-produk",
    title: "Pengenalan Produk",
    category: "Feed",
    cover: feed("pengenalan Produk.png"),
    alt: "Konten pengenalan produk",
    aspect: "portrait",
    year: 2026,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Konten peluncuran produk dengan fokus pada manfaat utama.", // TODO
  },
  {
    id: "feed-prokes",
    title: "Kampanye Protokol Kesehatan",
    category: "Feed",
    cover: feed("prokes L.png"),
    alt: "Konten kampanye protokol kesehatan",
    gallery: [feed("prokes L.png"), feed("prokes P.png")],
    aspect: "portrait",
    year: 2025,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Konten protokol kesehatan dalam dua versi karakter (laki-laki & perempuan).",
  },

  /* ---------------------- LEAFLET & POSTER ----------------------- */
  {
    id: "leaflet-lansia",
    title: "Leaflet Kesehatan Lansia",
    category: "Leaflet",
    cover: "/Assets/Project/Leaflet/LEAFLET LANSIA (2).png",
    alt: "Leaflet informasi kesehatan untuk lansia",
    aspect: "landscape",
    featured: true,
    year: 2026,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Leaflet edukasi dengan tipografi besar dan kontras tinggi agar nyaman dibaca lansia.",
    highlights: ["Ukuran huruf ramah lansia", "Ilustrasi pendukung yang sederhana"],
  },
  {
    id: "leaflet-trifold-kreatif",
    title: "Brosur Tri-Fold Watercolor",
    category: "Leaflet",
    cover: "/Assets/Project/Leaflet/Turquoise and Red Doodle Watercolors Project Creativity Tri-Fold Brochure (1).png",
    alt: "Brosur tri-fold bergaya watercolor doodle",
    aspect: "landscape",
    year: 2025,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Brosur lipat tiga dengan gaya doodle watercolor yang ceria.", // TODO
  },
  {
    id: "leaflet-informasi-layanan",
    title: "Leaflet Informasi Layanan",
    category: "Leaflet",
    cover: "/Assets/Project/Leaflet/9d60fbb4-56b8-4cfe-8cc1-674b6b69310f.png",
    alt: "Leaflet informasi layanan",
    aspect: "landscape",
    year: 2025,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Leaflet ringkas berisi alur dan jadwal layanan.", // TODO
  },
  {
    id: "poster-rs-series",
    title: "Seri Poster Rumah Sakit",
    category: "Leaflet",
    cover: poster("POSTER RS BUDIASIH (1).png"),
    alt: "Seri poster informasi rumah sakit",
    gallery: ["(1)", "(2)", "(4)", "(5)", "(8)", "(10)"].map((n) => poster(`POSTER RS BUDIASIH ${n}.png`)),
    aspect: "portrait",
    featured: true,
    client: "RS Budiasih", // TODO: pastikan
    year: 2026,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Seri poster cetak & digital untuk informasi layanan dan kampanye internal rumah sakit.",
  },
  {
    id: "poster-promo-fertilitas",
    title: "Promo Klinik Fertilitas",
    category: "Leaflet",
    cover: poster("OKTOBER FERTILITY PROMO (3).png"),
    alt: "Poster promo layanan fertilitas bulan Oktober",
    gallery: [poster("OKTOBER FERTILITY PROMO (3).png"), poster("Sperma Normal, Belum Hamil_.png")],
    aspect: "portrait",
    year: 2026,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Materi promo dan edukasi untuk layanan klinik fertilitas.", // TODO
  },
  {
    id: "poster-kegiatan-internal",
    title: "Poster Kegiatan & Jadwal",
    category: "Leaflet",
    cover: poster("Poster Lomba Cuci Tangan Antar Unit.png"),
    alt: "Poster lomba cuci tangan antar unit",
    gallery: [
      poster("Poster Lomba Cuci Tangan Antar Unit.png"),
      poster("Per 1 kali pertemuan (4).png"),
      poster("Rabu kamis 14.30-16.30 sabtu 13.00-14.00.png"),
      poster("konten prokes (21).png"),
      poster("WhatsApp Image 2026-11-18 at 14.40.35.jpeg"),
      poster("WhatsApp Image 2026-12-02 at 10.20.217.jpeg"),
    ],
    aspect: "portrait",
    year: 2026,
    role: "Graphic Designer",
    tools: ["Canva"],
    summary: "Poster pengumuman kegiatan, lomba, dan jadwal kelas.", // TODO
  },

  /* ----------------------------- LOGO ---------------------------- */
  {
    id: "logo-lencana-selalu-amanah",
    title: "Lencana 3D “Selalu Amanah”",
    category: "Logo",
    cover: "/Assets/Project/Logo/Lencana 3D Selalu Amanah.png",
    alt: "Lencana 3D bertuliskan Selalu Amanah",
    aspect: "square",
    featured: true,
    year: 2026,
    role: "Logo & Badge Designer",
    tools: ["Canva"],
    summary: "Desain lencana 3D untuk nilai budaya kerja.", // TODO
  },
  {
    id: "logo-klien-korporat",
    title: "Penataan Logo Klien Korporat",
    category: "Logo",
    cover: "/Assets/Project/Logo/LOGO PT. NX indonesia.png",
    alt: "Kumpulan logo perusahaan klien",
    gallery: [
      "LOGO PT-Sauhbahtera-Samudera-QrA-LPe.webp",
      "LOGO PT. NX indonesia.png",
      "LOGO PT. PLN Group.png",
      "LOGO PT. Pos Indonesia.jpg",
      "LOGO PT. Styrindo Mono Indonesia.jpg",
      "LOGO PT. Sumber Cipta Multiniaga.jpg",
      "LOGO PT. Super Unggas Jaya.jpg",
      "LOGO PT. siemens.png",
      "LOGO PT.DyStar Colour Indonesia.png",
      "LOGO pT. Yasunaga.png",
      "LOGOPT. Dharma Polimetal.jpg",
      // Nama file asli memakai non-breaking space (U+00A0). Sebaiknya rename
      // menjadi "LOGO PT. Timah Industri.jpg" lalu ganti baris ini.
      "PT. Timah Industri.jpg",
    ].map((file) => asset("logo", file)),
    aspect: "square",
    year: 2025,
    role: "Graphic Designer",
    tools: ["Canva", "Figma"],
    // TODO: jelaskan konteksnya dengan jujur. Logo ini milik perusahaan
    // masing-masing — tulis peran Anda (mis. vektorisasi / penataan untuk
    // materi kerja sama), bukan sebagai pencipta logo aslinya.
    summary: "Penataan dan pengolahan logo perusahaan mitra untuk kebutuhan materi cetak dan digital.",
  },

  /* ------------------------- ILLUSTRATION ------------------------ */
  ...illustrationProjects,

  /* -------------------------- EDIT VIDEO ------------------------- */
  {
    id: "video-animasi-1",
    title: "Animasi Pendek #1",
    category: "Edit Video",
    cover: "/Assets/Project/Edit Video/animasi 1.png",
    alt: "Cuplikan animasi pendek pertama",
    aspect: "wide",
    featured: true,
    year: 2026,
    role: "Video Editor & Motion",
    tools: ["CapCut"],
    summary: "Animasi pendek untuk konten Reels/TikTok dengan transisi dinamis.", // TODO
    // Bila file video sudah ada, ganti dua baris di bawah menjadi:
    //   mediaType: "video",
    //   videoUrl: "/Assets/Project/Edit Video/animasi 1.mp4",
    mediaType: "image",
  },
  {
    id: "video-animasi-2",
    title: "Animasi Pendek #2",
    category: "Edit Video",
    cover: "/Assets/Project/Edit Video/animasi 2.png",
    alt: "Cuplikan animasi pendek kedua",
    aspect: "wide",
    year: 2026,
    role: "Video Editor & Motion",
    tools: ["CapCut"],
    summary: "Motion graphic sederhana untuk materi edukasi.", // TODO
    mediaType: "image",
  },
  {
    id: "video-animasi-3",
    title: "Animasi Pendek #3",
    category: "Edit Video",
    cover: "/Assets/Project/Edit Video/animasi 3.png",
    alt: "Cuplikan animasi pendek ketiga",
    aspect: "wide",
    year: 2025,
    role: "Video Editor & Motion",
    tools: ["CapCut"],
    summary: "Video promosi dengan teks kinetik.", // TODO
    mediaType: "image",
  },
  {
    id: "video-proses-editing",
    title: "Di Balik Layar: Proses Editing",
    category: "Edit Video",
    cover: "/Assets/Project/Edit Video/proses editing.jpeg",
    alt: "Proses editing video di timeline",
    aspect: "landscape",
    year: 2026,
    role: "Video Editor",
    tools: ["CapCut"],
    summary: "Dokumentasi alur kerja editing: rough cut, color, audio, hingga export.",
    highlights: ["Rough cut → fine cut", "Color & audio balancing"],
    mediaType: "image",
  },

  /* ------------------------- PHOTOGRAPHY ------------------------- */
  {
    id: "foto-dsc-6745",
    title: "Potret Cahaya Alami",
    category: "Photography",
    cover: "/Assets/Project/Photografer/DSC_6745.JPG",
    alt: "Foto potret dengan cahaya alami",
    aspect: "landscape",
    featured: true,
    year: 2025,
    role: "Photographer",
    tools: ["Kamera DSLR", "Lightroom"],
    summary: "Potret dengan memanfaatkan cahaya alami dan komposisi sederhana.", // TODO
  },
  {
    id: "foto-dsc-8596",
    title: "Dokumentasi Acara",
    category: "Photography",
    cover: "/Assets/Project/Photografer/DSC_8596.JPG",
    alt: "Foto dokumentasi acara",
    aspect: "landscape",
    year: 2025,
    role: "Photographer",
    tools: ["Kamera DSLR"],
    summary: "Dokumentasi momen acara secara candid.", // TODO
  },
  {
    id: "foto-behind-the-lens",
    title: "Behind the Lens",
    category: "Photography",
    cover: "/Assets/Project/Photografer/Fotografer.jpeg",
    alt: "Fotografer sedang memotret di lapangan",
    aspect: "portrait",
    year: 2026,
    role: "Photographer",
    summary: "Sisi lain saat bertugas sebagai fotografer dokumentasi.", // TODO
  },

  /* ------------------- TROUBLESHOOTING HARDWARE ------------------ */
  {
    id: "hw-kabel-lan",
    title: "Crimping & Instalasi Kabel LAN",
    category: "Troubleshooting Hardware",
    cover: "/Assets/Project/Trubleshooting Hardware/Kabel LAN.jpeg",
    alt: "Pemasangan konektor RJ45 pada kabel LAN",
    aspect: "landscape",
    featured: true,
    year: 2026,
    role: "IT Support",
    tools: ["Crimping Tool", "LAN Tester", "RJ45"],
    summary: "Pembuatan dan pengujian kabel LAN standar T568B untuk jaringan kantor.",
    highlights: ["Standar warna T568B", "Uji konektivitas dengan LAN tester"],
  },
  {
    id: "hw-network",
    title: "Konfigurasi Jaringan Kantor",
    category: "Troubleshooting Hardware",
    cover: "/Assets/Project/Trubleshooting Hardware/Network.jpeg",
    alt: "Perangkat jaringan dan switch",
    aspect: "landscape",
    year: 2026,
    role: "IT Support",
    tools: ["Switch", "Router", "IP Addressing"],
    summary: "Penataan perangkat jaringan dan troubleshooting koneksi antar unit.", // TODO
  },
  {
    id: "hw-os-linux",
    title: "Instalasi OS Linux",
    category: "Troubleshooting Hardware",
    cover: "/Assets/Project/Trubleshooting Hardware/OS Linux.jpeg",
    alt: "Proses instalasi sistem operasi Linux",
    aspect: "landscape",
    year: 2025,
    role: "IT Support",
    tools: ["Linux", "Bootable USB"],
    summary: "Instalasi dan konfigurasi dasar sistem operasi Linux.", // TODO
  },
  {
    id: "hw-os-windows",
    title: "Instalasi & Perawatan Windows",
    category: "Troubleshooting Hardware",
    cover: "/Assets/Project/Trubleshooting Hardware/OS Windows.jpeg",
    alt: "Proses instalasi sistem operasi Windows",
    aspect: "landscape",
    year: 2025,
    role: "IT Support",
    tools: ["Windows", "Driver", "Bootable USB"],
    summary: "Instalasi ulang Windows, update driver, dan optimasi performa perangkat.", // TODO
  },
];

/* ==================================================================
 * 5. TIMELINE KEGIATAN & PENCAPAIAN
 * ================================================================== */

export const TIMELINE_BADGES = ["Workshop", "Pelatihan", "Kegiatan Sosial", "Pencapaian", "Sertifikasi"] as const;
export type TimelineBadge = (typeof TIMELINE_BADGES)[number];

export interface TimelineItem {
  id: string;
  /** Teks periode yang ditampilkan, mis. "Mar 2026" atau "2024 — 2025" */
  period: string;
  /** Tanggal ISO untuk pengurutan (YYYY-MM) */
  sortDate: `${number}-${number}`;
  title: string;
  organization: string;
  description: string;
  image: ActivityAssetPath;
  badge: TimelineBadge;
}

export const timeline: readonly TimelineItem[] = [
  {
    id: "workshop-3",
    period: "Nov 2026",
    sortDate: "2026-11",
    title: "Workshop Desain Konten Digital",
    organization: "Komunitas Kreatif Lokal", // TODO
    description: "Berbagi praktik membuat template konten media sosial yang konsisten untuk peserta UMKM.",
    image: "/Assets/Kegiatan/Workshop 3.jpeg",
    badge: "Workshop",
  },
  {
    id: "pelatihan-2",
    period: "Sep 2026",
    sortDate: "2026-09",
    title: "Pelatihan Jaringan Komputer",
    organization: "Lembaga Pelatihan IT", // TODO
    description: "Pelatihan instalasi jaringan LAN, pengalamatan IP, dan troubleshooting koneksi.",
    image: "/Assets/Kegiatan/pelatihan 2.jpeg",
    badge: "Pelatihan",
  },
  {
    id: "kegiatan-sosial-2",
    period: "Agu 2026",
    sortDate: "2026-08",
    title: "Bakti Sosial Kesehatan",
    organization: "Panitia Bakti Sosial", // TODO
    description: "Terlibat sebagai tim dokumentasi dan publikasi kegiatan pemeriksaan kesehatan gratis.",
    image: "/Assets/Kegiatan/Kegiatan Sosial 2.jpg",
    badge: "Kegiatan Sosial",
  },
  {
    id: "workshop-2",
    period: "Jun 2026",
    sortDate: "2026-06",
    title: "Workshop Fotografi Produk",
    organization: "Komunitas Fotografi", // TODO
    description: "Mempelajari pencahayaan sederhana dan komposisi untuk foto produk media sosial.",
    image: "/Assets/Kegiatan/workshop 2.jpeg",
    badge: "Workshop",
  },
  {
    id: "pelatihan-1",
    period: "Mar 2026",
    sortDate: "2026-03",
    title: "Pelatihan Desain Grafis",
    organization: "Balai Latihan Kerja", // TODO
    description: "Menyelesaikan pelatihan dasar-menengah desain grafis dan layout media cetak.",
    image: "/Assets/Kegiatan/pelatihan 1.jpeg",
    badge: "Sertifikasi",
  },
  {
    id: "kegiatan-sosial-1",
    period: "Des 2025",
    sortDate: "2025-12",
    title: "Kegiatan Sosial Komunitas",
    organization: "Komunitas Relawan", // TODO
    description: "Membantu penyaluran donasi dan membuat materi publikasi kegiatan.",
    image: "/Assets/Kegiatan/Kegiatan Sosial 1.jpg",
    badge: "Kegiatan Sosial",
  },
  {
    id: "workshop-1",
    period: "Okt 2025",
    sortDate: "2025-10",
    title: "Workshop Web Development",
    organization: "Komunitas Developer", // TODO
    description: "Membangun website pertama dengan HTML, CSS, dan JavaScript; berlanjut ke Next.js.",
    image: "/Assets/Kegiatan/workshop 1.jpeg",
    badge: "Pencapaian",
  },
];

/* ==================================================================
 * 6. METADATA KATEGORI & TAB PORTOFOLIO
 * ================================================================== */

export interface CategoryMeta {
  /** Label tampil (Bahasa Indonesia) */
  label: string;
  /** Label pendek untuk tab di layar sempit */
  shortLabel: string;
  description: string;
  icon: LucideIcon;
}

export const CATEGORY_META = {
  Web: { label: "Web & UI/UX", shortLabel: "Web", description: "Website dan desain antarmuka.", icon: Globe },
  Feed: { label: "Feed Sosial Media", shortLabel: "Feed", description: "Konten Instagram, carousel, dan kampanye.", icon: LayoutGrid },
  Leaflet: { label: "Poster & Leaflet", shortLabel: "Cetak", description: "Poster, brosur, dan leaflet.", icon: Newspaper },
  Logo: { label: "Logo & Branding", shortLabel: "Logo", description: "Logo, lencana, dan identitas visual.", icon: PenTool },
  Illustration: { label: "Ilustrasi", shortLabel: "Ilustrasi", description: "Ilustrasi bergaya anime Studio Ghibli.", icon: Brush },
  "Edit Video": { label: "Edit Video & Motion", shortLabel: "Video", description: "Editing video pendek dan animasi.", icon: Clapperboard },
  Photography: { label: "Fotografi", shortLabel: "Foto", description: "Potret dan dokumentasi acara.", icon: Camera },
  "Troubleshooting Hardware": { label: "IT & Hardware", shortLabel: "IT", description: "Jaringan, instalasi OS, dan perbaikan perangkat.", icon: Wrench },
} as const satisfies Record<PortfolioCategory, CategoryMeta>;

export type PortfolioFilter = "all" | PortfolioCategory;

export interface PortfolioTab {
  value: PortfolioFilter;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  count: number;
}

/* ==================================================================
 * 7. HELPER
 * ================================================================== */

export function isPortfolioCategory(value: string): value is PortfolioCategory {
  return (PORTFOLIO_CATEGORIES as readonly string[]).includes(value);
}

/** Type guard: proyek berupa video (punya videoUrl). */
export function isVideoProject(
  project: PortfolioProject,
): project is ProjectOf<"Edit Video"> & { mediaType: "video"; videoUrl: string } {
  return project.mediaType === "video" && typeof project.videoUrl === "string";
}

/** Proyek per kategori, dengan tipe yang ikut menyempit. */
export type ProjectInCategory<C extends PortfolioCategory> = Extract<PortfolioProject, { category: C }>;

export function getProjectsByCategory<C extends PortfolioCategory>(category: C): ProjectInCategory<C>[] {
  return projects.filter((p): p is ProjectInCategory<C> => p.category === category);
}

/** Filter untuk tab ("all" = semua). */
export function filterProjects(filter: PortfolioFilter): readonly PortfolioProject[] {
  return filter === "all" ? projects : projects.filter((p) => p.category === filter);
}

export function getFeaturedProjects(limit?: number): PortfolioProject[] {
  const featured = projects.filter((p) => p.featured);
  return typeof limit === "number" ? featured.slice(0, limit) : featured;
}

export function getProjectById(id: string): PortfolioProject | undefined {
  return projects.find((p) => p.id === id);
}

/** Semua gambar proyek (cover + gallery tanpa duplikat) — untuk modal/lightbox. */
export function getProjectImages(project: PortfolioProject): AssetPath[] {
  return Array.from(new Set<AssetPath>([project.cover, ...(project.gallery ?? [])]));
}

export function getCategoryMeta(category: PortfolioCategory): CategoryMeta {
  return CATEGORY_META[category];
}

/** Timeline terurut terbaru → terlama. */
export function getSortedTimeline(order: "desc" | "asc" = "desc", items: readonly TimelineItem[] = timeline): TimelineItem[] {
  const sorted = [...items].sort((a, b) => a.sortDate.localeCompare(b.sortDate));
  return order === "desc" ? sorted.reverse() : sorted;
}

/** Tab siap pakai: "Semua" + kategori yang punya proyek (otomatis menghitung jumlah). */
export const PORTFOLIO_TABS: readonly PortfolioTab[] = [
  { value: "all", label: "Semua Karya", shortLabel: "Semua", icon: ImageIcon, count: projects.length },
  ...PORTFOLIO_CATEGORIES.map((category) => ({
    value: category,
    label: CATEGORY_META[category].label,
    shortLabel: CATEGORY_META[category].shortLabel,
    icon: CATEGORY_META[category].icon,
    count: projects.filter((p) => p.category === category).length,
  })).filter((tab) => tab.count > 0),
];

/* ---------- Grup tab filter section Projects ---------- */

export interface PortfolioTabGroup {
  value: string;
  label: string;
  icon: LucideIcon;
  /** Kategori yang tercakup; kosong = semua */
  categories: readonly PortfolioCategory[];
}

/** Tab filter section Projects ("Graphic Design" = Feed + Leaflet + Logo). */
export const PORTFOLIO_TAB_GROUPS = [
  { value: "all", label: "All", icon: ImageIcon, categories: [] },
  { value: "web", label: "Web", icon: Globe, categories: ["Web"] },
  { value: "graphic-design", label: "Graphic Design", icon: Palette, categories: ["Feed", "Leaflet", "Logo"] },
  { value: "illustration", label: "Illustration", icon: Brush, categories: ["Illustration"] },
  { value: "edit-video", label: "Edit Video", icon: Clapperboard, categories: ["Edit Video"] },
  { value: "photography", label: "Photography", icon: Camera, categories: ["Photography"] },
  { value: "hardware", label: "Troubleshooting Hardware", icon: Wrench, categories: ["Troubleshooting Hardware"] },
] as const satisfies readonly PortfolioTabGroup[];

export type PortfolioTabValue = (typeof PORTFOLIO_TAB_GROUPS)[number]["value"];

/** Proyek untuk satu grup tab. */
export function getProjectsForTab(
  group: PortfolioTabGroup,
  list: readonly PortfolioProject[] = projects,
): readonly PortfolioProject[] {
  if (group.categories.length === 0) return list;
  return list.filter((project) => group.categories.includes(project.category));
}

export interface NavLink {
  /** id section di halaman (<section id="...">) */
  id: string;
  label: string;
  href: `#${string}`;
  icon: LucideIcon;
}

/** Navigasi utama (anchor section di halaman). Urutan = urutan section. */
export const NAV_LINKS: readonly NavLink[] = [
  { id: "home", label: "Home", href: "#home", icon: House },
  { id: "about", label: "About", href: "#about", icon: UserRound },
  { id: "skills", label: "Skills", href: "#skills", icon: Sparkles },
  { id: "projects", label: "Projects", href: "#projects", icon: LayoutGrid },
  { id: "journey", label: "Journey", href: "#journey", icon: Route },
];

export const SECTION_IDS: readonly string[] = NAV_LINKS.map((link) => link.id);
