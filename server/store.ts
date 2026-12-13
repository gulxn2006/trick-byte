import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { MediaItem, ProfileData } from '../src/types/media.ts';

export interface StoredAdminCredential {
  username: string;
  passwordHash: string;
  claimedAt: string;
}

export interface PortfolioStoreData {
  profile: ProfileData;
  items: MediaItem[];
  adminCredential: StoredAdminCredential | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'portfolio.json');

const DEFAULT_DATA: PortfolioStoreData = {
  profile: {
    displayName: 'Aarav Visuals',
    handle: '@aarav.creates',
    bio: 'Visual storyteller, AI workflow designer, and late-night photographer. Sharing breakdowns, crisp frames, and behind-the-scenes reels from the studio.',
    followersLabel: '48.2K',
    instagramProfileUrl: 'https://www.instagram.com/',
    avatarUrl: '/assets/aistudio/WhatsApp_Image_2026-12-13_at_11.56.54_AM_6ead19fc.jpeg',
    location: 'Mumbai · Digital Studio',
  },
  items: [
    {
      id: 'seed-reel-1',
      type: 'reel',
      title: 'How I Built a Neural Visual Pipeline in 45 Seconds',
      caption: 'Step-by-step node workflow from raw camera frame to clean atmospheric grade.',
      instagramUrl: 'https://www.instagram.com/reel/C9xNeural01/',
      shortcode: 'C9xNeural01',
      thumbnailUrl: '/src/assets/images/reel_neural_motion_1797143390479.jpg',
      category: 'Workflow',
      publishedAt: '2026-12-10',
      durationOrMeta: '0:45 Reel',
      createdAt: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 'seed-reel-2',
      type: 'reel',
      title: 'Midnight Desk Tour & Dual-Light Color Setup',
      caption: 'Key light ratios, acoustic framing, and monitor calibration for crisp midnight edits.',
      instagramUrl: 'https://www.instagram.com/reel/DB4Studio02/',
      shortcode: 'DB4Studio02',
      thumbnailUrl: '/src/assets/images/reel_studio_setup_1797143390697.jpg',
      category: 'Studio',
      publishedAt: '2026-12-06',
      durationOrMeta: '0:58 Reel',
      createdAt: '2026-12-06T10:00:00.000Z',
    },
    {
      id: 'seed-photo-1',
      type: 'photo',
      title: 'Prism Study — Low-Key Studio Portrait',
      caption: 'Shot on 50mm f/1.4 with a single glass refraction prism and dual rim tubes.',
      instagramUrl: 'https://www.instagram.com/p/DC1Prism03/',
      shortcode: 'DC1Prism03',
      thumbnailUrl: '/src/assets/images/photo_monochrome_portrait_1797143390977.jpg',
      category: 'Portrait',
      publishedAt: '2026-12-02',
      durationOrMeta: '50mm · f/1.4',
      createdAt: '2026-12-02T10:00:00.000Z',
    },
    {
      id: 'seed-photo-2',
      type: 'photo',
      title: 'Rain Reflections After Hours',
      caption: 'Architectural glass geometry and wet asphalt color contrast after midnight rain.',
      instagramUrl: 'https://www.instagram.com/p/DD7Rain04/',
      shortcode: 'DD7Rain04',
      thumbnailUrl: '/src/assets/images/photo_urban_night_1797143392515.jpg',
      category: 'Architecture',
      publishedAt: '2026-11-26',
      durationOrMeta: '35mm · ISO 800',
      createdAt: '2026-11-26T10:00:00.000Z',
    },
  ],
  adminCredential: null,
};

let writeLock: Promise<void> = Promise.resolve();

async function ensureStoreFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(STORE_PATH);
  } catch {
    const tmpPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(DEFAULT_DATA, null, 2), 'utf8');
    await fs.rename(tmpPath, STORE_PATH);
  }
}

export async function readStore(): Promise<PortfolioStoreData> {
  await ensureStoreFile();
  const raw = await fs.readFile(STORE_PATH, 'utf8');
  const parsed = JSON.parse(raw) as Partial<PortfolioStoreData>;
  return {
    profile: { ...DEFAULT_DATA.profile, ...(parsed.profile ?? {}) },
    items: Array.isArray(parsed.items) ? parsed.items : [...DEFAULT_DATA.items],
    adminCredential: parsed.adminCredential ?? null,
  };
}

export async function mutateStore<T>(
  mutator: (current: PortfolioStoreData) => Promise<{ next: PortfolioStoreData; result: T }> | { next: PortfolioStoreData; result: T }
): Promise<T> {
  let result!: T;
  writeLock = writeLock.then(async () => {
    const current = await readStore();
    const updated = await mutator(current);
    const tmpPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(updated.next, null, 2), 'utf8');
    await fs.rename(tmpPath, STORE_PATH);
    result = updated.result;
  });
  await writeLock;
  return result;
}
