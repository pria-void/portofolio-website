/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Folder build bisa dipisah (mis. cek build saat dev server jalan): NEXT_DIST_DIR=.next-build
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    // Gambar dari Sanity CMS
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
  },
};

export default nextConfig;
