import assets from '@/generated/image-assets.json';
import type { ImageAsset } from '@/types/images';

// Resolve on the server so each page sends only the image metadata it needs.
export function getImageAsset(src: string, staticPreview = false): ImageAsset | undefined {
  const asset = (assets as Record<string, ImageAsset>)[src];
  if (!asset) return undefined;
  return staticPreview && asset.previewSrc
    ? { ...asset, src: asset.previewSrc, animated: false }
    : asset;
}
