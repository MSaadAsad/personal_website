import { MetadataRoute } from 'next';
import { getPublishedWritingSlugs } from '@/lib/mdx';
import { listedProjects } from '@/content/data/projects';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://saad.dev';

  const staticPages = [
    '',
    '/projects',
    '/writing',
    '/shelf',
    '/about',
    '/contact',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
  }));

  const projectPages = listedProjects.map((project) => ({
    url: `${baseUrl}/projects/${project.slug}`,
    lastModified: new Date(),
  }));

  const writingPages = getPublishedWritingSlugs().map((slug) => ({
    url: `${baseUrl}/writing/${slug}`,
    lastModified: new Date(),
  }));

  return [...staticPages, ...projectPages, ...writingPages];
}
