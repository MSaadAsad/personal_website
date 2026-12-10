'use client';

import type { ImageLoaderProps } from 'next/image';

export default function imageLoader({ src, width }: ImageLoaderProps): string {
  const match = src.match(/^\/assets\/optimized\/[^/]+\.(\d+)w\.[a-f0-9]{12}\.webp$/);
  if (!match) return src;
  return src.replace(/\.webp$/, `.w${Math.min(width, Number(match[1]))}.webp`);
}
