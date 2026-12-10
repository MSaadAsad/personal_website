import { createHash } from 'node:crypto';
import { access, copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const output = path.join(root, 'public/assets/optimized');
const widths = [160, 320, 480, 640, 960, 1280, 1920];
const backgrounds = ['/assets/homepage-background.webp', '/assets/site-background.webp'];
const remoteSources = {
  'https://images.squarespace-cdn.com/content/5b18735a3917ee20d18a2117/1600186296590-SPQYCE4TH2G3PSUEMBO8/stilllife_poster_lrg.jpg?format=1500w&content-type=image%2Fjpeg': '/assets/image-sources/still-life-poster.jpg',
  'https://cdn.i-scmp.com/sites/default/files/styles/1200x800/public/images/methode/2017/08/02/60ebae4c-75c8-11e7-84d9-df29f06febc3_1280x720_142552.jpg?itok=ZMoHVVjg': '/assets/image-sources/still-life-scene.jpg',
};
const sources = new Map(backgrounds.map((src) => [src, src]));
for (const name of await readdir(path.join(root, 'src'), { recursive: true })) {
  if (!/\.(tsx?|mdx)$/.test(name)) continue;
  const text = await readFile(path.join(root, 'src', name), 'utf8');
  for (const match of text.matchAll(/\/(?:assets|images)\/[^\s"'`<>]*?\.(?:png|jpe?g|webp|gif|svg)/g)) {
    const src = match[0];
    try {
      await readFile(path.join(root, 'public', decodeURIComponent(src)));
      sources.set(src, src);
    } catch {
      // A remote URL can contain /images/. Only existing local paths belong here.
    }
  }
}
// Fort photo paths are composed from filenames at render time.
for (const name of await readdir(path.join(root, 'public/assets/writing/bhimber-forts'))) {
  if (!/\.(png|jpe?g|webp)$/i.test(name)) continue;
  const src = `/assets/writing/bhimber-forts/${name}`;
  sources.set(src, src);
}
for (const [url, local] of Object.entries(remoteSources)) sources.set(url, local);

await mkdir(output, { recursive: true });
await mkdir(path.join(root, 'src/generated'), { recursive: true });
const assets = {};
const version = `webp-82-v1-sharp-${sharp.versions.sharp}`;
let previousAssets = {};
try {
  previousAssets = JSON.parse(await readFile(path.join(root, 'src/generated/image-assets.json'), 'utf8'));
} catch {
  // A fresh checkout can prepare its first manifest without an existing cache.
}

function assetFiles(asset) {
  return [asset.src, asset.previewSrc].filter(Boolean).flatMap((src) => {
    const match = src.match(/\.(\d+)w\.[a-f0-9]{12}\.webp$/);
    return match ? [src, ...new Set(widths.map((width) => src.replace('.webp', `.w${Math.min(width, Number(match[1]))}.webp`)))] : [src];
  });
}

async function saveStatic(input, slug, hash, page = 0, maxWidth = 1920) {
  const options = { page };
  const base = await sharp(input, options).rotate().resize({ width: maxWidth, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  const name = `${slug}.${base.info.width}w.${hash}.webp`;
  await writeFile(path.join(output, name), base.data);
  for (const width of new Set(widths.map((width) => Math.min(width, base.info.width)))) {
    const buffer = width === base.info.width ? base.data : await sharp(input, options).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    await writeFile(path.join(output, name.replace('.webp', `.w${width}.webp`)), buffer);
  }
  return { src: `/assets/optimized/${name}`, width: base.info.width, height: base.info.height };
}

for (const [src, local] of [...sources].sort(([a], [b]) => a.localeCompare(b))) {
  const filename = path.join(root, 'public', decodeURIComponent(local));
  const input = await readFile(filename);
  const slug = local.replace(/^\//, '').replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  const hash = createHash('sha256').update(input).update(version).digest('hex').slice(0, 12);
  const cached = previousAssets[src];
  if (cached?.src.includes(`.${hash}.`)) {
    try {
      await Promise.all(assetFiles(cached).map((src) => access(path.join(root, 'public', src))));
      assets[src] = cached;
      continue;
    } catch {
      // Missing generated files are recreated below.
    }
  }
  const meta = await sharp(input).metadata();
  const animated = (meta.pages ?? 1) > 1;
  const page = animated ? Math.floor((meta.pages - 1) / 2) : 0;
  const blur = await sharp(input, { page }).rotate().resize({ width: 16, withoutEnlargement: true }).webp({ quality: 35 }).toBuffer();
  let asset;
  if (animated || meta.format === 'svg') {
    const extension = path.extname(local).toLowerCase();
    const name = `${slug}.${hash}${extension}`;
    await copyFile(filename, path.join(output, name));
    asset = { src: `/assets/optimized/${name}`, width: meta.width, height: meta.pageHeight ?? meta.height };
    if (animated) asset.previewSrc = (await saveStatic(input, `${slug}-preview`, hash, page, 768)).src;
  } else {
    asset = await saveStatic(input, slug, hash);
  }
  assets[src] = { ...asset, blurDataURL: `data:image/webp;base64,${blur.toString('base64')}`, animated };
}

await writeFile(path.join(root, 'src/generated/image-assets.json'), `${JSON.stringify(assets, null, 2)}\n`);
await writeFile(path.join(root, 'src/generated/background-images.json'), `${JSON.stringify(Object.fromEntries(backgrounds.map((src) => [src, assets[src]])), null, 2)}\n`);
console.log(`Prepared ${Object.keys(assets).length} images with responsive sizes, blur previews, and content hashes`);
