import Image from 'next/image';
import type { ComponentPropsWithoutRef } from 'react';
import { getImageAsset } from '@/lib/images';
import { cn } from '@/lib/utils';

type Props = Omit<ComponentPropsWithoutRef<'img'>, 'src' | 'srcSet'> & {
  src: string;
  alt: string;
  preload?: boolean;
};

export function OptimizedImage({ src, alt, width, height, loading, className, preload = false, sizes = '(min-width: 1024px) 960px, 92vw', ...props }: Props) {
  const asset = getImageAsset(src);
  const classes = cn('max-w-full h-auto', className);
  if (!asset) {
    // Unknown future sources remain usable until the next asset preparation.
    return <img {...props} className={classes} src={src} alt={alt} width={width} height={height} loading={loading ?? 'lazy'} decoding="async" />;
  }
  return <Image
    {...props}
    className={classes}
    src={asset.src}
    alt={alt}
    width={Number(width) || asset.width}
    height={Number(height) || asset.height}
    sizes={sizes}
    preload={preload}
    loading={preload ? undefined : loading ?? 'lazy'}
    placeholder="blur"
    blurDataURL={asset.blurDataURL}
    unoptimized={asset.animated || asset.src.endsWith('.svg')}
  />;
}
