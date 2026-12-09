import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Container } from '@/components/layout/Container';
import { Tag } from '@/components/ui/Tag';
import { getWritingSlugs, getWritingBySlug, extractHeadings } from '@/lib/mdx';
import { TableOfContents } from '@/components/ui/TableOfContents';
import { formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

export function generateStaticParams() {
  return getWritingSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const result = getWritingBySlug(slug);
  if (!result) return {};
  const { frontmatter } = result;
  const image = frontmatter.coverImage
    ? new URL(frontmatter.coverImage, 'https://www.msaadasad.com').href
    : undefined;

  return {
    title: frontmatter.title,
    description: frontmatter.excerpt,
    ...(image && {
      openGraph: {
        type: 'article',
        title: frontmatter.title,
        description: frontmatter.excerpt,
        url: `https://www.msaadasad.com/writing/${slug}`,
        publishedTime: frontmatter.date,
        images: [{ url: image, alt: frontmatter.title }],
      },
      twitter: {
        card: 'summary_large_image',
        title: frontmatter.title,
        description: frontmatter.excerpt,
        images: [image],
      },
    }),
  };
}

export default async function WritingDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = getWritingBySlug(slug);
  if (!result) notFound();

  const { frontmatter, content } = result;
  const seriesTitle = frontmatter.title.match(/^(Looped Decision Models) (Part \d+)$/);
  const headings = extractHeadings(content);

  let MDXContent;
  try {
    MDXContent = (await import(`@/content/writing/${slug}.mdx`)).default;
  } catch {
    notFound();
  }

  const categoryAccent = {
    technical: 'border-l-[#0000EE]',
    historical: 'border-l-[#0000EE]',
    creative: 'border-l-[#0000EE]',
  };

  return (
    <Container className="pt-10 pb-16 md:pt-12 md:pb-20">
      <Link
        href="/writing"
        className="font-mono text-[0.65rem] text-concrete-700 hover:text-[#0000EE] transition-colors duration-150 mb-10 inline-block tracking-wider"
      >
        &larr; ALL BLOG
      </Link>

      <article className="concrete-block concrete-edge p-8 md:p-10">
        <header className={cn('mb-12 border-l-[6px] pl-8', categoryAccent[frontmatter.category], seriesTitle && 'writing-series-header')}>
          <div className="flex items-center gap-4 mb-5 font-mono text-[0.65rem] text-concrete-700 tracking-wider">
            <span>{formatDate(frontmatter.date)}</span>
            {frontmatter.readingTime && (
              <span>{frontmatter.readingTime} min read</span>
            )}
          </div>
          <h1 className={cn('text-heading font-mono font-bold text-concrete-900 tracking-tight', seriesTitle && 'writing-series-title')}>
            {seriesTitle ? <>{seriesTitle[1]} <span className="whitespace-nowrap">{seriesTitle[2]}</span></> : frontmatter.title}
          </h1>
          {frontmatter.seriesLabel && (
            <p className="mt-3 font-mono text-sm font-semibold text-link-blue">
              {frontmatter.seriesLabel}
            </p>
          )}
          <p className="mt-5 font-serif text-xl text-concrete-800 leading-relaxed">
            {frontmatter.excerpt}
          </p>
          {frontmatter.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-8">
              {frontmatter.tags.map((tag) => (
                <Tag key={tag}>{tag}</Tag>
              ))}
            </div>
          )}
        </header>

        <div className={frontmatter.contentWidth === 'wide' ? 'writing-content-wide w-full' : 'max-w-3xl'}>
          <TableOfContents headings={headings} />
          <MDXContent />
        </div>
      </article>
    </Container>
  );
}
