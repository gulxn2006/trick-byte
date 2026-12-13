import { useEffect, useState } from 'react';
import { ArrowUpRight, Camera, Check, Copy, Film, X } from 'lucide-react';
import { resolveAssetUrl } from '../data/defaultPortfolio.ts';
import type { MediaItem } from '../types/media.ts';
import { isSafeExternalUrl, isSafeImageSource } from '../utils/instagram.ts';

interface MediaLightboxProps {
  item: MediaItem | null;
  onClose: () => void;
}

export function MediaLightbox({ item, onClose }: MediaLightboxProps) {
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setCopied(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const safeThumbnail =
    !imgFailed && item.thumbnailUrl && isSafeImageSource(item.thumbnailUrl)
      ? resolveAssetUrl(item.thumbnailUrl)
      : '';
  const safeInstagramUrl = isSafeExternalUrl(item.instagramUrl)
    ? item.instagramUrl
    : 'https://www.instagram.com/';

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(safeInstagramUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl md:grid-cols-12 dark:border-zinc-800 dark:bg-[#111114]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close media preview"
          className="absolute top-3 right-3 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Visual Frame */}
        <div className="aspect-[4/5] max-h-[420px] w-full bg-zinc-950 md:col-span-6 md:aspect-auto md:max-h-none md:min-h-[440px]">
          {safeThumbnail ? (
            <img
              src={safeThumbnail}
              alt={item.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-[#141428] to-[#261124] p-8 text-center text-white">
              {item.type === 'reel' ? (
                <Film className="h-12 w-12 text-[#FB7185]" aria-hidden="true" />
              ) : (
                <Camera className="h-12 w-12 text-[#60A5FA]" aria-hidden="true" />
              )}
              <p className="mt-4 font-[family-name:var(--font-mono)] text-xs text-zinc-300">
                {item.shortcode}
              </p>
            </div>
          )}
        </div>

        {/* Details Panel */}
        <div className="flex flex-col justify-between overflow-y-auto p-6 sm:p-8 md:col-span-6">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span>{item.type === 'reel' ? 'Instagram Reel' : 'Instagram Photo'}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{item.category}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-[family-name:var(--font-mono)] tabular-nums">
                {item.publishedAt}
              </span>
            </p>

            <h2
              id="lightbox-title"
              className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-zinc-950 dark:text-white"
            >
              {item.title}
            </h2>

            {item.caption ? (
              <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                {item.caption}
              </p>
            ) : null}

            <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Direct Instagram Link
              </p>
              <p className="mt-1 truncate font-[family-name:var(--font-mono)] text-xs text-zinc-800 dark:text-zinc-200">
                {safeInstagramUrl}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={safeInstagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] whitespace-nowrap"
            >
              <span>Open on Instagram</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
