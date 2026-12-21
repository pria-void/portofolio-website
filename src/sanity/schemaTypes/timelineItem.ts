import { defineField, defineType } from "sanity";
import { TIMELINE_BADGES } from "@/data/portfolioData";

/** Kegiatan / perjalanan (section Journey). */
export const timelineItemType = defineType({
  name: "timelineItem",
  title: "Perjalanan",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Judul", type: "string", validation: (r) => r.required() }),
    defineField({ name: "organization", title: "Penyelenggara", type: "string" }),
    defineField({ name: "period", title: "Periode (teks)", description: "Mis. \"Nov 2026\" atau \"2024 — 2025\"", type: "string" }),
    defineField({ name: "date", title: "Tanggal (untuk urutan)", type: "date", validation: (r) => r.required() }),
    defineField({
      name: "badge",
      title: "Jenis",
      type: "string",
      options: { list: TIMELINE_BADGES.map((b) => ({ title: b, value: b })) },
    }),
    defineField({ name: "description", title: "Deskripsi", type: "text", rows: 3 }),
    defineField({
      name: "image",
      title: "Foto kegiatan",
      type: "image",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", title: "Teks alternatif", type: "string" })],
    }),
  ],
  orderings: [{ title: "Terbaru", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: {
    select: { title: "title", subtitle: "period", media: "image" },
  },
});
