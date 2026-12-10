import type { MDXComponents } from 'mdx/types';
import React from 'react';
import { slugify } from '@/lib/utils';
import { OptimizedImage } from '@/components/ui/OptimizedImage';

function extractText(children: React.ReactNode): string {
  if (typeof children === 'string') return children;
  if (typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(extractText).join('');
  if (React.isValidElement(children)) {
    return extractText((children.props as { children?: React.ReactNode }).children);
  }
  return '';
}

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    OptimizedImage,
    h1: ({ children }) => (
      <h1 className="font-mono text-3xl font-bold tracking-tight text-concrete-900 mb-8 mt-14">
        {children}
      </h1>
    ),
    h2: ({ children, id: anchor }) => {
      const id = anchor ?? slugify(extractText(children));
      return (
        <h2 id={id} className="scroll-mt-20 font-mono text-xl font-bold tracking-tight text-link-blue mb-6 mt-12 border-l-[6px] border-link-blue pl-5">
          <a href={`#${id}`} className="text-link-blue visited:text-link-blue hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">{children}</a>
        </h2>
      );
    },
    h3: ({ children, id: anchor }) => {
      const id = anchor ?? slugify(extractText(children));
      return (
        <h3 id={id} className="scroll-mt-20 font-mono text-lg font-semibold tracking-tight text-link-blue mb-4 mt-10">
          <a href={`#${id}`} className="text-link-blue visited:text-link-blue hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">{children}</a>
        </h3>
      );
    },
    p: ({ children }) => (
      <p className="font-serif text-[22px] leading-[1.8] text-concrete-800 mb-6 break-words">
        {children}
      </p>
    ),
    img: ({ src, alt, className, ...props }) => typeof src === 'string'
      ? <OptimizedImage {...props} src={src} alt={alt ?? ''} className={className ?? 'max-w-full h-auto'} />
      : null,
    a: ({ href, children, ...props }) => (
      <a
        {...props}
        href={href}
        className="text-[#0000EE] underline underline-offset-4 decoration-[#0000EE]/60 hover:decoration-[#0000EE] transition-colors duration-150"
        target={href?.startsWith('http') ? '_blank' : undefined}
        rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
      >
        {children}
      </a>
    ),
    blockquote: ({ children }) => (
      <blockquote className="border-l-[6px] border-steel-500/50 pl-6 my-8 text-concrete-800 font-serif italic">
        {children}
      </blockquote>
    ),
    code: ({ children }) => (
      <code className="font-mono text-sm bg-concrete-100/80 text-steel-600 px-1.5 py-0.5 border border-concrete-400/70">
        {children}
      </code>
    ),
    pre: ({ children }) => (
      <pre className="font-mono text-sm glass-panel p-6 my-10 overflow-x-auto !transform-none">
        {children}
      </pre>
    ),
    ul: ({ children }) => (
      <ul className="font-serif text-[22px] text-concrete-800 mb-6 ml-6 list-disc list-outside space-y-2.5 leading-[1.7]">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="font-serif text-[22px] text-concrete-800 mb-6 ml-6 list-decimal list-outside space-y-2.5 leading-[1.7]">
        {children}
      </ol>
    ),
    table: ({ children }) => (
      <div className="my-10 overflow-x-auto border border-concrete-700/60">
        <table className="w-full border-collapse font-mono text-sm text-concrete-800">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="bg-concrete-300 text-left">{children}</thead>
    ),
    th: ({ children }) => (
      <th className="border-b border-r border-concrete-700/60 px-4 py-3 font-semibold last:border-r-0">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="border-b border-r border-concrete-700/40 px-4 py-3 first:bg-concrete-300 last:border-r-0">
        {children}
      </td>
    ),
    hr: () => (
      <hr className="border-concrete-400/70 my-14" />
    ),
    ...components,
  };
}
