import type { MediaItem, MediaType } from '../types/media.ts';

export interface ParsedInstagramResult {
  valid: boolean;
  normalizedUrl: string;
  type: MediaType;
  shortcode: string;
  error?: string;
}

const ALLOWED_INSTAGRAM_HOSTS = new Set([
  'instagram.com',
  'www.instagram.com',
  'm.instagram.com',
  'instagr.am',
  'www.instagr.am',
]);

export function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeImageSource(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseInstagramUrl(rawUrl: string, fallbackType: MediaType = 'reel'): ParsedInstagramResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedUrl: '',
      type: fallbackType,
      shortcode: '',
      error: 'Please enter an Instagram Reel or Photo URL.',
    };
  }

  let candidate = trimmed;
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      type: fallbackType,
      shortcode: '',
      error: 'Please enter a valid URL.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      normalizedUrl: '',
      type: fallbackType,
      shortcode: '',
      error: 'Only http and https URLs are allowed.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_INSTAGRAM_HOSTS.has(host)) {
    return {
      valid: false,
      normalizedUrl: '',
      type: fallbackType,
      shortcode: '',
      error: 'URL must belong to instagram.com or instagr.am.',
    };
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  let detectedType: MediaType = fallbackType;
  let shortcode = '';

  if (segments.length >= 2) {
    const kind = segments[0].toLowerCase();
    const code = segments[1];
    if (kind === 'reel' || kind === 'reels') {
      detectedType = 'reel';
      shortcode = code;
    } else if (kind === 'p') {
      detectedType = 'photo';
      shortcode = code;
    } else if (kind === 'tv') {
      detectedType = 'reel';
      shortcode = code;
    } else if (segments.length >= 3 && (segments[1].toLowerCase() === 'reel' || segments[1].toLowerCase() === 'p')) {
      detectedType = segments[1].toLowerCase() === 'p' ? 'photo' : 'reel';
      shortcode = segments[2];
    }
  }

  if (!shortcode || !/^[A-Za-z0-9_-]{3,40}$/.test(shortcode)) {
    return {
      valid: false,
      normalizedUrl: '',
      type: fallbackType,
      shortcode: '',
      error: 'Enter a direct Instagram link like https://www.instagram.com/reel/CODE/ or /p/CODE/.',
    };
  }

  const pathPrefix = detectedType === 'reel' ? 'reel' : 'p';
  const normalizedUrl = `https://www.instagram.com/${pathPrefix}/${shortcode}/`;

  return {
    valid: true,
    normalizedUrl,
    type: detectedType,
    shortcode,
  };
}

export function filterMediaItems(
  items: MediaItem[],
  filter: 'all' | MediaType,
  query: string
): MediaItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  return items.filter((item) => {
    if (filter !== 'all' && item.type !== filter) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.caption.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery) ||
      item.shortcode.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function countMediaByType(items: MediaItem[]): { total: number; reels: number; photos: number } {
  let reels = 0;
  let photos = 0;
  for (const item of items) {
    if (item.type === 'reel') reels += 1;
    else if (item.type === 'photo') photos += 1;
  }
  return {
    total: items.length,
    reels,
    photos,
  };
}
