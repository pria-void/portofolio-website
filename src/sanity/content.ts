/**
 * Ambil konten dari Sanity dan ubah ke bentuk yang dipakai komponen.
 * Bila Sanity kosong / gagal dihubungi → pakai data lokal portfolioData.ts.
 */
import { groq } from "next-sanity";
import {
  projects as localProjects,
  timeline as localTimeline,
  type PortfolioProject,
  type TimelineItem,
} from "@/data/portfolioData";
import { client } from "./client";

interface SanityImage {
  url?: string;
  alt?: string;
}

interface SanityProject {
  slug?: string;
  title: string;
  category: PortfolioProject["category"];
  featured?: boolean;
  cover?: SanityImage;
  gallery?: SanityImage[];
  aspect?: PortfolioProject["aspect"];
  videoFileUrl?: string;
  videoUrl?: string;
  year?: number;
  role?: string;
  client?: string;
  tools?: string[];
  summary?: string;
  highlights?: string[];
  link?: { label?: string; href?: string };
  _id: string;
}

interface SanityTimeline {
  _id: string;
  title: string;
  organization?: string;
  period?: string;
  date: string;
  badge?: TimelineItem["badge"];
  description?: string;
  image?: SanityImage;
}

const PROJECTS_QUERY = groq`*[_type == "project" && defined(cover.asset)] | order(coalesce(order, 9999) asc, year desc, _createdAt desc){
  _id, title, "slug": slug.current, category, featured, aspect, year, role, client, tools, summary, highlights, link, videoUrl,
  "cover": { "url": cover.asset->url, "alt": cover.alt },
  "gallery": gallery[]{ "url": asset->url, alt },
  "videoFileUrl": videoFile.asset->url
}`;

const TIMELINE_QUERY = groq`*[_type == "timelineItem"] | order(date desc){
  _id, title, organization, period, date, badge, description,
  "image": { "url": image.asset->url, "alt": image.alt }
}`;

type Url = `https://${string}`;
const asUrl = (url?: string) => (url?.startsWith("https://") ? (url as Url) : undefined);

function toProject(doc: SanityProject): PortfolioProject | null {
  const cover = asUrl(doc.cover?.url);
  if (!cover) return null;
  const video = asUrl(doc.videoFileUrl) ?? asUrl(doc.videoUrl);
  const gallery = (doc.gallery ?? []).map((g) => asUrl(g.url)).filter((u): u is Url => Boolean(u));

  return {
    id: doc.slug || doc._id,
    title: doc.title,
    category: doc.category,
    cover,
    alt: doc.cover?.alt || doc.title,
    gallery: gallery.length ? gallery : undefined,
    aspect: doc.aspect,
    featured: doc.featured,
    client: doc.client,
    year: doc.year,
    role: doc.role,
    tools: doc.tools,
    summary: doc.summary,
    highlights: doc.highlights,
    link: doc.link?.href ? { label: doc.link.label || "Kunjungi", href: doc.link.href } : undefined,
    ...(doc.category === "Edit Video" && video ? { mediaType: "video" as const, videoUrl: video } : { mediaType: "image" as const }),
  } as PortfolioProject;
}

function toTimeline(doc: SanityTimeline): TimelineItem | null {
  const image = asUrl(doc.image?.url);
  if (!image) return null;
  const [year, month] = doc.date.split("-");
  return {
    id: doc._id,
    title: doc.title,
    organization: doc.organization ?? "",
    period: doc.period ?? `${month}/${year}`,
    sortDate: `${Number(year)}-${month}` as TimelineItem["sortDate"],
    description: doc.description ?? "",
    image,
    badge: doc.badge ?? "Pencapaian",
  };
}

export async function getPortfolioContent(): Promise<{ projects: readonly PortfolioProject[]; timeline: readonly TimelineItem[] }> {
  try {
    const [projectDocs, timelineDocs] = await Promise.all([
      client.fetch<SanityProject[]>(PROJECTS_QUERY, {}, { next: { revalidate: 60 } }),
      client.fetch<SanityTimeline[]>(TIMELINE_QUERY, {}, { next: { revalidate: 60 } }),
    ]);
    const projects = projectDocs.map(toProject).filter((p): p is PortfolioProject => p !== null);
    const timeline = timelineDocs.map(toTimeline).filter((t): t is TimelineItem => t !== null);
    return {
      projects: projects.length ? projects : localProjects,
      timeline: timeline.length ? timeline : localTimeline,
    };
  } catch (error) {
    console.warn("[sanity] gagal mengambil konten, memakai data lokal:", error);
    return { projects: localProjects, timeline: localTimeline };
  }
}
