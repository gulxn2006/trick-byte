import { Lock } from 'lucide-react';
import { isSafeExternalUrl } from '../utils/instagram.ts';

interface FooterProps {
  displayName: string;
  handle: string;
  instagramProfileUrl: string;
  onNavigateShowcase: (filter?: 'all' | 'reel' | 'photo') => void;
  onNavigateAdmin: () => void;
}

export function Footer({
  displayName,
  handle,
  instagramProfileUrl,
  onNavigateShowcase,
  onNavigateAdmin,
}: FooterProps) {
  const safeProfileUrl = isSafeExternalUrl(instagramProfileUrl)
    ? instagramProfileUrl
    : 'https://www.instagram.com/';

  return (
    <footer className="mt-16 border-t border-zinc-200 bg-white/70 dark:border-zinc-800 dark:bg-[#050505]">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-zinc-400">
        <div>
          <span className="font-semibold text-zinc-800 dark:text-zinc-200">{displayName}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span className="font-[family-name:var(--font-mono)]">{handle}</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => onNavigateShowcase('reel')}
            className="cursor-pointer transition-colors hover:text-zinc-950 dark:hover:text-white"
          >
            Reels
          </button>
          <button
            type="button"
            onClick={() => onNavigateShowcase('photo')}
            className="cursor-pointer transition-colors hover:text-zinc-950 dark:hover:text-white"
          >
            Photos
          </button>
          <a
            href={safeProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-zinc-950 dark:hover:text-white"
          >
            Instagram
          </a>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="inline-flex cursor-pointer items-center gap-1 font-medium text-zinc-700 transition-colors hover:text-[#E11D48] dark:text-zinc-300 dark:hover:text-[#FB7185]"
          >
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Admin Panel</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
