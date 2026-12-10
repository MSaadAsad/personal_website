import createMDX from '@next/mdx';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkNumberHeadings from './src/lib/heading-numbering.mjs';
import remarkOptimizedImages from './src/lib/remark-optimized-images.mjs';
import rehypeKatex from 'rehype-katex';

const withMDX = createMDX({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: [remarkGfm, remarkMath, remarkNumberHeadings, remarkOptimizedImages],
    rehypePlugins: [rehypeKatex],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  pageExtensions: ['js', 'jsx', 'mdx', 'ts', 'tsx'],
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    deviceSizes: [640, 960, 1280, 1920],
    imageSizes: [160, 320, 480],
  },
  async redirects() {
    return [
      // Legacy series URLs redirect to the unified loop-models slugs.
      {
        source: '/writing/looped-system-1-models',
        destination: '/writing/loop-models-part-1',
        permanent: true,
      },
      {
        source: '/writing/looped-system-1-models-part-2',
        destination: '/writing/loop-models-part-2',
        permanent: true,
      },
      {
        source: '/writing/looped-decision-models-part-3',
        destination: '/writing/loop-models-part-3',
        permanent: true,
      },
      // Legacy preprint path redirects to the single stable draft URL.
      {
        source: '/assets/writing/looped-system-1-models-part-2/sources/preprint.pdf',
        destination: '/papers/looped-decision-models.pdf',
        permanent: false,
      },
      // Retired draft figures now open their native article visual.
      {
        source: '/assets/writing/looped-system-1-models-part-2/architecture.svg',
        destination: '/writing/loop-models-part-2#training-the-loop',
        permanent: false,
      },
      {
        source: '/assets/writing/looped-system-1-models-part-2/hops.svg',
        destination: '/writing/loop-models-part-2#increasing-inference-effort',
        permanent: false,
      },
      {
        source: '/assets/writing/looped-system-1-models-part-2/runs.svg',
        destination: '/writing/loop-models-part-2#increasing-inference-effort',
        permanent: false,
      },
      {
        source: '/assets/writing/looped-system-1-models-part-2/controls.svg',
        destination: '/writing/loop-models-part-3#training-a-stronger-baseline',
        permanent: false,
      },
      {
        source: '/assets/writing/looped-system-1-models-part-2/depth_cost.svg',
        destination: '/writing/loop-models-part-2#increasing-inference-effort',
        permanent: false,
      },
      {
        source: '/assets/writing/looped-system-1-models-part-2/mechanism.svg',
        destination: '/writing/loop-models-part-3#what-happens-across-passes',
        permanent: false,
      },
      {
        source: '/projects/making-two-berts-smaller',
        destination: '/projects/two-berts-one-stone',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/assets/optimized/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/projects/lahore-neighbourhoods/map/data/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/papers/looped-decision-models.pdf',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
        ],
      },
    ];
  },
};

export default withMDX(nextConfig);
