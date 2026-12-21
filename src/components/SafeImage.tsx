"use client";

import Image, { type ImageLoader, type ImageProps } from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { assetUrl, type AssetPath } from "@/data/portfolioData";

type SafeImageProps = Omit<ImageProps, "src" | "alt" | "onError"> & {
  /** Path mentah dari portfolioData (boleh berisi spasi) */
  src: AssetPath | null | undefined;
  alt: string;
  /** Ditampilkan bila src kosong atau file gagal dimuat (404/placeholder) */
  fallback: ReactNode;
};

/**
 * next/image dengan fallback aman.
 * - Path di-encode via assetUrl() (spasi, &, koma, kurung).
 * - Menangkap error yang terjadi SEBELUM hidrasi (React belum memasang
 *   onError) dengan memeriksa img.complete && naturalWidth === 0.
 * - State disimpan per-src, jadi ganti src otomatis mencoba ulang.
 */
/** Gambar Sanity diubah ukurannya langsung oleh CDN Sanity (lebih cepat, tanpa membebani server Next). */
const sanityLoader: ImageLoader = ({ src, width, quality }) =>
  `${src}?w=${width}&q=${quality ?? 75}&fit=max&auto=format`;

export function SafeImage({ src, alt, fallback, ...rest }: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (src && img && img.complete && img.naturalWidth === 0) {
      setFailedSrc(src);
    }
  }, [src]);

  if (!src || failedSrc === src) {
    return <>{fallback}</>;
  }

  return <Image
      ref={imgRef}
      src={assetUrl(src)}
      alt={alt}
      onError={() => setFailedSrc(src)}
      loader={src.startsWith("https://cdn.sanity.io/") ? sanityLoader : undefined}
      {...rest}
    />;
}
