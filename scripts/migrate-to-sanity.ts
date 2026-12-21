/**
 * Migrasi satu kali: portfolioData.ts → Sanity.
 * Jalankan:  npx sanity exec scripts/migrate-to-sanity.ts --with-user-token
 * Aman diulang: ID dokumen tetap, aset yang sudah terunggah disimpan di cache.
 */
import { createReadStream, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getCliClient } from "sanity/cli";
import { projects, timeline } from "../src/data/portfolioData";

const client = getCliClient({ apiVersion: "2025-01-01" });
const ROOT = process.cwd();
const CACHE_FILE = path.join(ROOT, "scripts", ".sanity-asset-cache.json");
const cache: Record<string, string> = existsSync(CACHE_FILE) ? JSON.parse(readFileSync(CACHE_FILE, "utf8")) : {};
const saveCache = () => writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));

let uploaded = 0;
let missing: string[] = [];

async function upload(kind: "image" | "file", publicPath: string): Promise<string | null> {
  if (cache[publicPath]) return cache[publicPath];
  const abs = path.join(ROOT, "public", publicPath);
  if (!existsSync(abs)) {
    missing.push(publicPath);
    return null;
  }
  const doc = await client.assets.upload(kind, createReadStream(abs), { filename: path.basename(abs) });
  cache[publicPath] = doc._id;
  saveCache();
  uploaded++;
  console.log(`  ↑ ${publicPath}`);
  return doc._id;
}

const key = (i: number) => `k${i.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const safeId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "-");

async function imageField(publicPath: string, alt: string) {
  const ref = await upload("image", publicPath);
  return ref ? { _type: "image", asset: { _type: "reference", _ref: ref }, alt } : undefined;
}

async function pool<T>(items: readonly T[], size: number, fn: (item: T, index: number) => Promise<void>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++;
        await fn(items[i], i);
      }
    }),
  );
}

async function main() {
  console.log(`Project: ${projects.length}, Perjalanan: ${timeline.length}`);

  await pool(projects, 3, async (p, index) => {
    const cover = await imageField(p.cover, p.alt);
    const gallery = [];
    for (const [i, g] of (p.gallery ?? []).entries()) {
      if (g === p.cover) continue;
      const img = await imageField(g, `${p.title} — ${i + 1}`);
      if (img) gallery.push({ ...img, _key: key(i) });
    }

    const doc: Record<string, unknown> = {
      _id: `project-${safeId(p.id)}`,
      _type: "project",
      title: p.title,
      slug: { _type: "slug", current: p.id },
      category: p.category,
      featured: p.featured ?? false,
      order: index + 1,
      cover,
      gallery,
      aspect: p.aspect,
      year: p.year,
      role: p.role,
      client: p.client,
      tools: p.tools ? [...p.tools] : undefined,
      summary: p.summary,
      highlights: p.highlights ? [...p.highlights] : undefined,
      link: p.link ? { label: p.link.label, href: p.link.href } : undefined,
    };

    if (p.mediaType === "video" && p.videoUrl) {
      if (p.videoUrl.startsWith("/")) {
        const ref = await upload("file", p.videoUrl);
        if (ref) doc.videoFile = { _type: "file", asset: { _type: "reference", _ref: ref } };
      } else {
        doc.videoUrl = p.videoUrl;
      }
    }

    await client.createOrReplace(JSON.parse(JSON.stringify(doc)));
    console.log(`✓ ${p.title}`);
  });

  for (const t of timeline) {
    const image = await imageField(t.image, t.title);
    await client.createOrReplace(
      JSON.parse(
        JSON.stringify({
          _id: `timeline-${safeId(t.id)}`,
          _type: "timelineItem",
          title: t.title,
          organization: t.organization,
          period: t.period,
          date: `${t.sortDate}-01`,
          badge: t.badge,
          description: t.description,
          image,
        }),
      ),
    );
    console.log(`✓ ${t.title}`);
  }

  console.log(`\nSelesai. Aset baru terunggah: ${uploaded}.`);
  if (missing.length) console.log(`File tidak ditemukan (${missing.length}):\n  ${missing.join("\n  ")}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
