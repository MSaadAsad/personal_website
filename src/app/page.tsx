import Link from 'next/link';
import { Container } from '@/components/layout/Container';
import { BrutalistCard } from '@/components/ui/BrutalistCard';
import { listedProjects } from '@/content/data/projects';
import { getAllWriting } from '@/lib/mdx';
import { formatDate } from '@/lib/utils';
import { OptimizedImage } from '@/components/ui/OptimizedImage';

export default function Home() {
  const featuredSlugs = [
    'x-raying-multi-head-attention',
    'efficient-transformers-gqa-mod',
    'two-berts-one-stone',
  ];
  const featuredProjects = featuredSlugs
    .map((slug) => listedProjects.find((p) => p.slug === slug)!)
    .filter(Boolean)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const allWriting = getAllWriting();
  const decisionSlugs = ['loop-models-part-1', 'loop-models-part-2', 'loop-models-part-3'];
  const latestDecisionPost = allWriting.find(post => decisionSlugs.includes(post.slug));
  const recentWriting = allWriting.filter(post => !decisionSlugs.includes(post.slug) || post.slug === latestDecisionPost?.slug).slice(0, 3);

  return (
    <div className="relative">
      <div>
      <div className="min-h-[calc(100svh-3.5rem)] flex flex-col">
        {/* Hero */}
        <section className="flex items-center pt-16 pb-0">
          <Container>
            <div className="flex flex-col items-center text-center">
              <OptimizedImage
                src="/assets/c.png"
                alt="Pixel hero artwork"
                preload
                sizes="(min-width: 480px) 384px, 90vw"
                className="w-full h-auto max-w-sm drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]"
              />
              <h1 className="mt-7 mb-2 font-mono text-[0.9rem] text-concrete-200 tracking-[0.3em]">
                M. SAAD ASAD
              </h1>
            </div>
          </Container>
        </section>

        <section className="py-0 mt-auto pt-12 md:pt-14">
          <Container>
            <div className="concrete-block concrete-edge border-b-2 border-concrete-900/70 shadow-[inset_0_-18px_0_rgba(46,46,44,0.45)] bg-[linear-gradient(to_bottom,rgba(0,0,0,0)_0%,rgba(46,46,44,0.18)_100%)]">
              <div className="flex flex-col md:flex-row">
                <Link
                  href="/about"
                  className="w-full px-6 py-5 text-center font-mono text-[0.75rem] text-[#0000EE] tracking-[0.25em] uppercase bg-[var(--color-concrete-block)] hover:border-concrete-900/70 hover:shadow-[inset_0_-2px_0_rgba(46,46,44,0.25)] transition-colors duration-150 md:border-r md:border-concrete-700/60"
                >
                  About
                </Link>
              </div>
            </div>
          </Container>
        </section>
      </div>

      {/* Featured Projects */}
      {featuredProjects.length > 0 && (
        <section className="py-0">
          <Container>
            <div className="concrete-block concrete-edge">
              <div className="px-6 py-5 border-b border-concrete-700/60 concrete-edge bg-[var(--color-concrete-block)]">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-mono text-[0.7rem] text-concrete-800 tracking-[0.3em] uppercase">
                    SELECTED PROJECTS
                  </h2>
                  <Link
                    href="/projects"
                    className="font-mono text-[0.6rem] text-[#0000EE] tracking-[0.25em] uppercase"
                  >
                    VIEW ALL &rarr;
                  </Link>
                </div>
              </div>
              <div className="grid gap-0 grid-cols-1">
                {featuredProjects.map((project) => (
                  <BrutalistCard
                    key={project.slug}
                    href={`/projects/${project.slug}`}
                  >
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-4 mb-2">
                          <h3 className="font-mono text-sm font-semibold text-[#0000EE]">
                            {project.title}
                          </h3>
                          <span className="font-mono text-[0.6rem] text-concrete-700 tracking-wider shrink-0">
                            {project.date}
                          </span>
                        </div>
                        <p className="font-serif text-xs text-concrete-800 line-clamp-2 leading-relaxed">
                          {project.description}
                        </p>
                      </div>
                    </div>
                  </BrutalistCard>
                ))}
              </div>
            </div>
          </Container>
        </section>
      )}

      {/* Recent Writing */}
      {recentWriting.length > 0 && (
        <section className="py-0">
          <Container>
            <div className="concrete-block concrete-edge">
              <div className="px-6 py-5 border-b border-concrete-700/60 concrete-edge bg-[var(--color-concrete-block)]">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-mono text-[0.7rem] text-concrete-800 tracking-[0.3em] uppercase">
                    LATEST BLOG
                  </h2>
                  <Link
                    href="/writing"
                    className="font-mono text-[0.6rem] text-[#0000EE] tracking-[0.25em] uppercase"
                  >
                    VIEW ALL &rarr;
                  </Link>
                </div>
              </div>
              <div className="space-y-0">
                {recentWriting.map((post) => decisionSlugs.includes(post.slug) ? (
                  <BrutalistCard key="decision-models-series">
                    <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-3">
                      <h3 className="font-mono text-sm font-semibold text-[#0000EE]">Looped Decision Models</h3>
                      <span className="font-mono text-[0.6rem] text-concrete-700 tracking-wider shrink-0">{formatDate(post.date)}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 mt-3 font-mono text-xs text-[#0000EE]">
                      {decisionSlugs.map((slug, index) => (
                        <Link key={slug} href={`/writing/${slug}`} className="underline underline-offset-4">Part {index + 1}</Link>
                      ))}
                    </div>
                  </BrutalistCard>
                ) : (
                  <BrutalistCard key={post.slug} href={`/writing/${post.slug}`}>
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-mono text-sm font-semibold text-[#0000EE]">
                          {post.title}
                        </h3>
                        <p className="font-serif text-xs text-concrete-800 mt-1.5 leading-relaxed">
                          {post.excerpt}
                        </p>
                      </div>
                      <span className="font-mono text-[0.6rem] text-concrete-700 tracking-wider shrink-0">
                        {formatDate(post.date)}
                      </span>
                    </div>
                  </BrutalistCard>
                ))}
              </div>
            </div>
          </Container>
        </section>
      )}

      </div>
    </div>
  );
}
