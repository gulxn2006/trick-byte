import { ArrowUpRight } from 'lucide-react';
import { isSafeExternalUrl } from '../utils/instagram.ts';

interface TopBarProps {
  handle: string;
  instagramProfileUrl: string;
  activeRoute: 'showcase' | 'admin';
  activeFilter: 'all' | 'reel' | 'photo';
  onNavigateShowcase: (filter?: 'all' | 'reel' | 'photo') => void;
  onNavigateAdmin: () => void;
}

export function TopBar({
  handle,
  instagramProfileUrl,
  activeRoute,
  activeFilter,
  onNavigateShowcase,
  onNavigateAdmin,
}: TopBarProps) {
  const safeProfileUrl = isSafeExternalUrl(instagramProfileUrl)
    ? instagramProfileUrl
    : 'https://www.instagram.com/';

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/90 bg-[#FAFAFA]/90 backdrop-blur-md dark:border-zinc-800/90 dark:bg-[#050505]/90">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 md:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigateShowcase('all')}
          className="cursor-pointer font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-zinc-950 transition-colors hover:text-[#E11D48] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48] dark:text-zinc-50 dark:hover:text-[#FB7185] whitespace-nowrap shrink-0"
        >
          {handle}
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          <button
            type="button"
            onClick={() => onNavigateShowcase('all')}
            className={`cursor-pointer text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48] ${
              activeRoute === 'showcase' && activeFilter === 'all'
                ? 'text-zinc-950 underline decoration-[#E11D48] decoration-2 underline-offset-8 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Showcase
          </button>
          <button
            type="button"
            onClick={() => onNavigateShowcase('reel')}
            className={`cursor-pointer text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48] ${
              activeRoute === 'showcase' && activeFilter === 'reel'
                ? 'text-zinc-950 underline decoration-[#E11D48] decoration-2 underline-offset-8 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Reels
          </button>
          <button
            type="button"
            onClick={() => onNavigateShowcase('photo')}
            className={`cursor-pointer text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48] ${
              activeRoute === 'showcase' && activeFilter === 'photo'
                ? 'text-zinc-950 underline decoration-[#E11D48] decoration-2 underline-offset-8 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Photos
          </button>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className={`cursor-pointer text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48] ${
              activeRoute === 'admin'
                ? 'text-zinc-950 underline decoration-[#E11D48] decoration-2 underline-offset-8 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Admin Panel
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <a
            href={safeProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#09090B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E11D48] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#FB7185] dark:hover:text-[#09090B] whitespace-nowrap shrink-0"
          >
            <span>Follow on Instagram</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
