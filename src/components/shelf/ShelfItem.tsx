import Link from 'next/link';
import Image from 'next/image';
import { ShelfItem as ShelfItemType } from '@/types/content';

export function ShelfItemCard({ item, priority = false }: { item: ShelfItemType; priority?: boolean }) {
  const content = (
    <>
      <div className="aspect-[4/3] bg-concrete-300/70 border-b border-concrete-700/50 shadow-[inset_0_3px_10px_rgba(46,46,44,0.28),inset_0_-1px_4px_rgba(255,255,255,0.2)] flex items-center justify-center p-3">
        {item.coverImage ? (
          <div className="relative h-[92%] aspect-[2/3] max-w-full overflow-hidden border-2 border-concrete-900/70 bg-concrete-200 shadow-[0_5px_10px_rgba(46,46,44,0.22)]">
            <Image
              src={item.coverAsset?.src ?? item.coverImage}
              alt={item.title}
              fill
              preload={priority}
              sizes="(min-width: 1024px) 180px, (min-width: 768px) 28vw, 55vw"
              placeholder={item.coverAsset ? 'blur' : 'empty'}
              blurDataURL={item.coverAsset?.blurDataURL}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="text-center px-6">
            <div className="font-mono text-[0.65rem] text-concrete-700 tracking-[0.2em] uppercase">
              {item.type}
            </div>
            <div className="font-mono text-[0.65rem] text-concrete-600 mt-2">
              {item.year}
            </div>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3 min-w-0">
        <div className="min-w-0 flex-1">
          <h3 className="font-mono text-[0.75rem] font-semibold text-concrete-900 truncate">
            {item.title}
          </h3>
          <p className="mt-1 font-mono text-[0.65rem] text-concrete-800 line-clamp-2">
            {item.creator}
          </p>
          <span className="mt-1 block font-mono text-[0.6rem] text-concrete-700 tracking-wider">
            {item.year}
          </span>
        </div>
        <span className="font-mono text-[0.65rem] text-concrete-800 border border-concrete-700/70 px-3 py-1 bg-concrete-300/70 group-hover:bg-[#0000EE] group-hover:text-white group-hover:border-[#0000EE] transition-colors duration-150 shrink-0">
          OPEN
        </span>
      </div>
    </>
  );

  if (item.reviewSlug) {
    return (
      <Link
        href={`/shelf/${item.reviewSlug}`}
        className="group concrete-card concrete-edge overflow-hidden block h-full"
      >
        {content}
      </Link>
    );
  }

  if (item.url) {
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group concrete-card concrete-edge overflow-hidden block h-full"
      >
        {content}
      </a>
    );
  }

  return <div className="concrete-card concrete-edge overflow-hidden">{content}</div>;
}
