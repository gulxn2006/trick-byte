import { useState } from 'react';
import { ArrowUpRight, Camera, Film, Play } from 'lucide-react';
import { resolveAssetUrl } from '../data/defaultPortfolio.ts';
import type { MediaItem } from '../types/media.ts';
import { isSafeExternalUrl, isSafeImageSource } from '../utils/instagram.ts';

interface MediaCardProps {
  item: MediaItem;
  onSelect: (item: MediaItem) => void;
}

export function MediaCard({ item, onSelect }: MediaCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const safeThumbnail =
    !imgFailed && item.thumbnailUrl && isSafeImageSource(item.thumbnailUrl)
      ? resolveAssetUrl(item.thumbnailUrl)
      : '';

  const safeInstagramUrl = isSafeExternalUrl(item.instagramUrl)
    ? item.instagramUrl
    : 'https://www.instagram.com/';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-transform duration-200 hover:-translate-y-0.5 dark:border-zinc-800 dark:bg-[#111114]">
      {/* Media Preview Button */}
      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-label={`Preview ${item.type === 'reel' ? 'reel' : 'photo'}: ${item.title}`}
        className="relative aspect-[4/5] w-full cursor-pointer overflow-hidden bg-zinc-100 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] dark:bg-zinc-900"
      >
        {safeThumbnail ? (
          <img
            src={safeThumbnail}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-[#141428] to-[#261124] p-6 text-center text-white">
            {item.type === 'reel' ? (
              <Film className="h-10 w-10 text-[#FB7185]" aria-hidden="true" />
            ) : (
              <Camera className="h-10 w-10 text-[#60A5FA]" aria-hidden="true" />
            )}
            <p className="mt-4 line-clamp-2 font-[family-name:var(--font-display)] text-base font-semibold text-white">
              {item.title}
            </p>
            <p className="mt-1 font-[family-name:var(--font-mono)] text-xs text-zinc-400">
              {item.shortcode}
            </p>
          </div>
        )}

        {/* Measured scrim for media type contrast */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

        <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between text-xs font-medium text-white">
          <span className="inline-flex items-center gap-1.5">
            {item.type === 'reel' ? (
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{item.type === 'reel' ? 'Reel' : 'Photo'}</span>
          </span>
          <span className="font-[family-name:var(--font-mono)] text-[11px] text-zinc-200 tabular-nums">
            {item.durationOrMeta}
          </span>
        </div>
      </button>

      {/* Card Copy & Actions */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-[family-name:var(--font-mono)] tabular-nums">
              {item.publishedAt}
            </span>
          </div>

          <h3 className="mt-2 line-clamp-2 font-[family-name:var(--font-display)] text-lg font-semibold leading-snug text-zinc-950 dark:text-zinc-50">
            {item.title}
          </h3>

          {item.caption ? (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {item.caption}
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={() => onSelect(item)}
            className="min-h-[40px] cursor-pointer text-xs font-semibold text-zinc-700 transition-colors hover:text-[#E11D48] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] dark:text-zinc-300 dark:hover:text-[#FB7185] whitespace-nowrap shrink-0"
          >
            View Details
          </button>

          <a
            href={safeInstagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${item.title} on Instagram`}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E11D48] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-[#FB7185] whitespace-nowrap shrink-0"
          >
            <span>Open on Instagram</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}
