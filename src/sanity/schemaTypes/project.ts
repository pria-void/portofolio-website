import { defineArrayMember, defineField, defineType } from "sanity";
import { PORTFOLIO_CATEGORIES } from "@/data/portfolioData";

/** Karya portofolio — satu dokumen per project. */
export const projectType = defineType({
  name: "project",
  title: "Project",
  type: "document",
  groups: [
    { name: "main", title: "Utama", default: true },
    { name: "media", title: "Gambar & Video" },
    { name: "detail", title: "Detail" },
  ],
  fields: [
    defineField({ name: "title", title: "Judul", type: "string", group: "main", validation: (r) => r.required() }),
    defineField({
      name: "slug",
      title: "ID / Slug",
      type: "slug",
      group: "main",
      options: { source: "title", maxLength: 80 },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "category",
      title: "Kategori",
      type: "string",
      group: "main",
      options: { list: PORTFOLIO_CATEGORIES.map((c) => ({ title: c, value: c })), layout: "dropdown" },
      validation: (r) => r.required(),
    }),
    defineField({ name: "featured", title: "Tampilkan sebagai unggulan", type: "boolean", group: "main", initialValue: false }),
    defineField({
      name: "order",
      title: "Urutan",
      description: "Angka kecil tampil lebih dulu. Kosongkan untuk urut berdasarkan tahun terbaru.",
      type: "number",
      group: "main",
    }),
    defineField({
      name: "cover",
      title: "Gambar sampul",
      type: "image",
      group: "media",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", title: "Teks alternatif", type: "string" })],
      validation: (r) => r.required(),
    }),
    defineField({
      name: "gallery",
      title: "Galeri",
      description: "Gambar tambahan di detail project. Seret untuk mengubah urutan.",
      type: "array",
      group: "media",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [defineField({ name: "alt", title: "Teks alternatif", type: "string" })],
        }),
      ],
      options: { layout: "grid" },
    }),
    defineField({
      name: "aspect",
      title: "Rasio kartu",
      type: "string",
      group: "media",
      options: {
        list: [
          { title: "Persegi (1:1)", value: "square" },
          { title: "Potret (4:5)", value: "portrait" },
          { title: "Lanskap (4:3)", value: "landscape" },
          { title: "Lebar (16:9)", value: "wide" },
        ],
        layout: "radio",
      },
      initialValue: "landscape",
    }),
    defineField({
      name: "videoFile",
      title: "File video",
      description: "Untuk kategori Edit Video (MP4). Atau isi link di bawah.",
      type: "file",
      group: "media",
      options: { accept: "video/*" },
      hidden: ({ document }) => document?.category !== "Edit Video",
    }),
    defineField({
      name: "videoUrl",
      title: "Link video (YouTube / Google Drive)",
      type: "url",
      group: "media",
      hidden: ({ document }) => document?.category !== "Edit Video",
    }),
    defineField({ name: "year", title: "Tahun", type: "number", group: "detail" }),
    defineField({ name: "role", title: "Peran", type: "string", group: "detail" }),
    defineField({ name: "client", title: "Klien", type: "string", group: "detail" }),
    defineField({
      name: "tools",
      title: "Tools",
      type: "array",
      group: "detail",
      of: [defineArrayMember({ type: "string" })],
      options: { layout: "tags" },
    }),
    defineField({ name: "summary", title: "Deskripsi singkat", type: "text", rows: 3, group: "detail" }),
    defineField({
      name: "highlights",
      title: "Poin penting",
      type: "array",
      group: "detail",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "link",
      title: "Tautan",
      type: "object",
      group: "detail",
      fields: [
        defineField({ name: "label", title: "Label", type: "string" }),
        defineField({ name: "href", title: "URL", type: "url" }),
      ],
    }),
  ],
  orderings: [
    { title: "Urutan manual", name: "orderAsc", by: [{ field: "order", direction: "asc" }] },
    { title: "Tahun terbaru", name: "yearDesc", by: [{ field: "year", direction: "desc" }] },
  ],
  preview: {
    select: { title: "title", category: "category", year: "year", media: "cover" },
    prepare: ({ title, category, year, media }) => ({
      title,
      subtitle: [category, year].filter(Boolean).join(" · "),
      media,
    }),
  },
});
