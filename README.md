# Portfolio — Pria

Next.js 15 (App Router) · TypeScript · Tailwind CSS 3 · Framer Motion · Lenis · Sanity CMS

## Menjalankan

```bash
npm install
npm run dev
```

- Website: http://localhost:3000
- Panel admin (Sanity Studio): http://localhost:3000/studio

## Mengelola konten

Karya (Project) dan Perjalanan dikelola di `/studio`. Setelah **Publish**,
perubahan tampil di website paling lambat 60 detik — tanpa deploy ulang.

Profil, skill, teks section, dan link sosial masih di `src/data/portfolioData.ts`
(ubah kode → `git push` → Vercel deploy otomatis).

## Struktur

- `src/app/(site)/` — layout & halaman utama website
- `src/app/studio/` — Sanity Studio (panel admin)
- `src/sanity/` — konfigurasi, skema konten, dan query
- `src/components/` — Navbar, Hero, AboutSkills, Portfolio, Timeline, Footer, efek & kursor
- `src/data/portfolioData.ts` — profil, skill, dan data cadangan bila Sanity tidak terjangkau
- `scripts/migrate-to-sanity.ts` — migrasi awal data lokal → Sanity (jangan dijalankan ulang
  setelah konten diedit di Studio, karena akan menimpa)

## Deploy (Vercel)

1. Push repositori ini ke GitHub, lalu import di vercel.com.
2. Environment Variables:
   - `NEXT_PUBLIC_SANITY_PROJECT_ID` = `eobi4xv8`
   - `NEXT_PUBLIC_SANITY_DATASET` = `production`
   - `NEXT_PUBLIC_SITE_URL` = domain sendiri (opsional; default memakai domain Vercel)
3. sanity.io/manage → API → CORS origins → tambahkan domain website (centang *Allow credentials*).

Catatan: gambar karya berukuran besar tidak ikut ke GitHub (lihat `.gitignore`) karena
sudah tersimpan di Sanity.
