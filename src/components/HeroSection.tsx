import { useState } from 'react';
import { Check, Copy, Film, ArrowDownRight } from 'lucide-react';
import { resolveAssetUrl } from '../data/defaultPortfolio.ts';
import type { ProfileData } from '../types/media.ts';
import { isSafeImageSource } from '../utils/instagram.ts';

interface HeroSectionProps {
  profile: ProfileData;
  counts: {
    total: number;
    reels: number;
    photos: number;
  };
  onExploreReels: () => void;
}

export function HeroSection({ profile, counts, onExploreReels }: HeroSectionProps) {
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const safeAvatar =
    !avatarFailed && profile.avatarUrl && isSafeImageSource(profile.avatarUrl)
      ? resolveAssetUrl(profile.avatarUrl)
      : '';

  async function handleCopyProfileUrl() {
    const urlToCopy =
      typeof window !== 'undefined' ? window.location.origin : profile.instagramProfileUrl;
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-8 pb-6 sm:px-6 lg:pt-12 lg:pb-10">
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        {/* Left: Typographic Profile Header */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 lg:col-span-7 lg:p-10 dark:border-zinc-800 dark:bg-[#111114]">
          <div>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-zinc-500 dark:text-zinc-400">
              <span>Instagram Creator Archive</span>
              {profile.location ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">{profile.location}</span>
                </>
              ) : null}
            </p>

            <h1 className="mt-4 max-w-xl font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-balance text-zinc-950 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.06] dark:text-white">
              {profile.displayName}
            </h1>

            <p className="mt-2 font-[family-name:var(--font-mono)] text-sm font-medium text-[#E11D48] dark:text-[#FB7185]">
              {profile.handle}
            </p>

            <p className="mt-5 max-w-[60ch] text-[15px] leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-300">
              {profile.bio}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onExploreReels}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] whitespace-nowrap shrink-0"
            >
              <Film className="h-4 w-4" aria-hidden="true" />
              <span>Watch Reels</span>
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleCopyProfileUrl}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 bg-transparent px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Share Page</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Creator Avatar Feature Frame */}
        <div className="flex items-center justify-center rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 lg:col-span-5 dark:border-zinc-800 dark:bg-[#111114]">
          <div className="flex w-full flex-col items-center text-center">
            <div className="relative h-52 w-52 overflow-hidden rounded-full bg-[#09090B] ring-1 ring-zinc-200 sm:h-60 sm:w-60 dark:ring-zinc-800">
              {safeAvatar ? (
                <img
                  src={safeAvatar}
                  alt={`${profile.displayName} Instagram profile portrait`}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-full w-full scale-[1.34] object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-zinc-900 font-[family-name:var(--font-display)] text-4xl font-bold text-white">
                  {profile.displayName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span>Verified Link Directory</span>
              <span aria-hidden="true">·</span>
              <span>Updated Live</span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width 4-Column Metrics Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-[#111114]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total Links</p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
            {counts.total}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-[#111114]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Reels Archived</p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
            {counts.reels}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-[#111114]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Photos Archived</p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
            {counts.photos}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-[#111114]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Community</p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
            {profile.followersLabel}
          </p>
        </div>
      </div>
    </section>
  );
}
