import { useState } from 'react';
import { Moon, Search, Sun, Lock } from 'lucide-react';
import type { MediaItem, MediaType, ProfileData } from '../types/media.ts';
import { countMediaByType, filterMediaItems } from '../utils/instagram.ts';
import { HeroSection } from './HeroSection.tsx';
import { MediaCard } from './MediaCard.tsx';
import { MediaLightbox } from './MediaLightbox.tsx';

interface ShowcaseViewProps {
  profile: ProfileData;
  items: MediaItem[];
  loading: boolean;
  error: string | null;
  activeFilter: 'all' | MediaType;
  onChangeFilter: (filter: 'all' | MediaType) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onRetry: () => void;
  onOpenAdmin: () => void;
}

export function ShowcaseView({
  profile,
  items,
  loading,
  error,
  activeFilter,
  onChangeFilter,
  theme,
  onToggleTheme,
  onRetry,
  onOpenAdmin,
}: ShowcaseViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);

  const counts = countMediaByType(items);
  const filteredItems = filterMediaItems(items, activeFilter, searchQuery);

  function scrollToGridAndShowReels() {
    onChangeFilter('reel');
    const el = document.getElementById('media-showcase-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <main>
      <HeroSection
        profile={profile}
        counts={counts}
        onExploreReels={scrollToGridAndShowReels}
      />

      {/* Workspace Filter Toolbar + Theme Switch */}
      <section
        id="media-showcase-grid"
        aria-label="Instagram reels and photos gallery"
        className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:py-8"
      >
        <div className="flex flex-col gap-4 border-y border-zinc-200 py-5 md:flex-row md:items-center md:justify-between dark:border-zinc-800">
          {/* Segmented Filter Control */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter showcase by media type"
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <button
                type="button"
                onClick={() => onChangeFilter('all')}
                className={`min-h-[38px] cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeFilter === 'all'
                    ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                All ({counts.total})
              </button>
              <button
                type="button"
                onClick={() => onChangeFilter('reel')}
                className={`min-h-[38px] cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeFilter === 'reel'
                    ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                Reels ({counts.reels})
              </button>
              <button
                type="button"
                onClick={() => onChangeFilter('photo')}
                className={`min-h-[38px] cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeFilter === 'photo'
                    ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                Photos ({counts.photos})
              </button>
            </div>

            {/* Mobile Admin Quick Link */}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 md:hidden dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin</span>
            </button>
          </div>

          {/* Search + Theme Switch */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <label htmlFor="showcase-search" className="sr-only">
                Search reels and photos
              </label>
              <input
                id="showcase-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or category..."
                className="min-h-[40px] w-full rounded-xl border border-zinc-200 bg-white pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-zinc-700" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Loading, Error, Empty, or Grid State */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[460px] animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-900/50 dark:bg-rose-950/20">
            <p className="text-sm font-medium text-rose-800 dark:text-rose-200">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BE123C]"
            >
              Try Again
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-[#111114]">
            <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              No matching reels or photos found
            </p>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              {searchQuery
                ? 'Try clearing your search query or switching to All.'
                : 'Add new Instagram links from the Admin Panel to display them here.'}
            </p>
            {searchQuery || activeFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  onChangeFilter('all');
                }}
                className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Reset Filters
              </button>
            ) : null}
          </div>
        ) : (
          <div
            data-testid="media-grid"
            className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredItems.map((item) => (
              <MediaCard key={item.id} item={item} onSelect={setSelectedItem} />
            ))}
          </div>
        )}
      </section>

      <MediaLightbox item={selectedItem} onClose={() => setSelectedItem(null)} />
    </main>
  );
}
