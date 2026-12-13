import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  constantTimeEqualStrings,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './server/auth.ts';
import { mutateStore, readStore } from './server/store.ts';
import { isSafeExternalUrl, isSafeImageSource, parseInstagramUrl } from './src/utils/instagram.ts';
import type { AdminStatus, MediaItem, MediaType } from './src/types/media.ts';

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const revokedTokens = new Set<string>();

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const authAttempts = new Map<string, RateLimitEntry>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_AUTH_ATTEMPTS = 25;

function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_AUTH_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getEnvAdminCredentials(): { username: string; passwordHash: string } | null {
  const username = process.env.ADMIN_USERNAME?.trim() || '';
  const passwordHashEnv = process.env.ADMIN_PASSWORD_HASH?.trim() || '';
  const password = process.env.ADMIN_PASSWORD?.trim() || '';
  if (!username) return null;
  if (passwordHashEnv.startsWith('scrypt:')) {
    return { username, passwordHash: passwordHashEnv };
  }
  if (password) {
    return { username, passwordHash: hashPassword(password) };
  }
  return null;
}

const ENV_ADMIN_CREDENTIALS = getEnvAdminCredentials();

async function computeAdminStatus(): Promise<AdminStatus> {
  if (ENV_ADMIN_CREDENTIALS) {
    return { configured: true, mode: 'login', source: 'env' };
  }
  const store = await readStore();
  if (store.adminCredential) {
    return { configured: true, mode: 'login', source: 'claimed' };
  }
  return { configured: false, mode: 'setup', source: 'unclaimed' };
}

interface AuthenticatedRequest extends Request {
  adminUser?: string;
  tokenJti?: string;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token, SESSION_SECRET);
  if (!payload || revokedTokens.has(payload.jti)) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.adminUser = payload.sub;
  req.tokenJti = payload.jti;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Public portfolio data (never exposes adminCredential)
  app.get('/api/portfolio', async (_req: Request, res: Response) => {
    try {
      const store = await readStore();
      res.json({
        profile: store.profile,
        items: store.items,
      });
    } catch {
      res.status(500).json({ error: 'Unable to load showcase data.' });
    }
  });

  app.get('/api/admin/status', async (_req: Request, res: Response) => {
    try {
      const status = await computeAdminStatus();
      res.json(status);
    } catch {
      res.status(500).json({ error: 'Unable to check admin status.' });
    }
  });

  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkAuthRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait before trying again.' });
      return;
    }

    if (ENV_ADMIN_CREDENTIALS) {
      res.status(403).json({ error: 'Admin credentials are already managed by environment configuration.' });
      return;
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!/^[a-zA-Z0-9_.-]{3,40}$/.test(rawUsername)) {
      res.status(400).json({ error: 'User ID must be 3-40 characters (letters, numbers, ., _, -).' });
      return;
    }
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    try {
      const claimed = await mutateStore((current) => {
        if (current.adminCredential) {
          return { next: current, result: false };
        }
        const passwordHash = hashPassword(rawPassword);
        return {
          next: {
            ...current,
            adminCredential: {
              username: rawUsername,
              passwordHash,
              claimedAt: new Date().toISOString(),
            },
          },
          result: true,
        };
      });

      if (!claimed) {
        res.status(409).json({ error: 'Admin account is already set up. Please sign in.' });
        return;
      }

      const token = signSessionToken(rawUsername, SESSION_SECRET);
      res.status(201).json({ token, username: rawUsername });
    } catch {
      res.status(500).json({ error: 'Failed to save admin credentials.' });
    }
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkAuthRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
      return;
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'User ID and password are required.' });
      return;
    }

    try {
      if (ENV_ADMIN_CREDENTIALS) {
        const userOk = constantTimeEqualStrings(username, ENV_ADMIN_CREDENTIALS.username);
        const passOk = verifyPassword(password, ENV_ADMIN_CREDENTIALS.passwordHash);
        if (!userOk || !passOk) {
          res.status(401).json({ error: 'Invalid User ID or password.' });
          return;
        }
        const token = signSessionToken(ENV_ADMIN_CREDENTIALS.username, SESSION_SECRET);
        res.json({ token, username: ENV_ADMIN_CREDENTIALS.username });
        return;
      }

      const store = await readStore();
      if (!store.adminCredential) {
        res.status(409).json({ error: 'Admin account has not been claimed yet.' });
        return;
      }

      const userOk = constantTimeEqualStrings(username, store.adminCredential.username);
      const passOk = verifyPassword(password, store.adminCredential.passwordHash);
      if (!userOk || !passOk) {
        res.status(401).json({ error: 'Invalid User ID or password.' });
        return;
      }

      const token = signSessionToken(store.adminCredential.username, SESSION_SECRET);
      res.json({ token, username: store.adminCredential.username });
    } catch {
      res.status(500).json({ error: 'Unable to sign in.' });
    }
  });

  app.get('/api/admin/session', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    res.json({ authenticated: true, username: req.adminUser });
  });

  app.post('/api/admin/logout', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    if (req.tokenJti) {
      revokedTokens.add(req.tokenJti);
    }
    res.json({ ok: true });
  });

  app.post('/api/items', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const rawUrl = typeof req.body?.instagramUrl === 'string' ? req.body.instagramUrl : '';
    const requestedType: MediaType = req.body?.type === 'photo' ? 'photo' : 'reel';
    const parsedUrl = parseInstagramUrl(rawUrl, requestedType);

    if (!parsedUrl.valid) {
      res.status(400).json({ error: parsedUrl.error || 'Invalid Instagram URL.' });
      return;
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const caption = typeof req.body?.caption === 'string' ? req.body.caption.trim() : '';
    const thumbnailUrl = typeof req.body?.thumbnailUrl === 'string' ? req.body.thumbnailUrl.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const durationOrMeta =
      typeof req.body?.durationOrMeta === 'string' ? req.body.durationOrMeta.trim() : '';
    const finalType: MediaType =
      req.body?.type === 'photo' || req.body?.type === 'reel' ? req.body.type : parsedUrl.type;

    if (!title || title.length > 140) {
      res.status(400).json({ error: 'Title is required (max 140 characters).' });
      return;
    }
    if (caption.length > 400) {
      res.status(400).json({ error: 'Caption must be 400 characters or fewer.' });
      return;
    }
    if (!isSafeImageSource(thumbnailUrl)) {
      res.status(400).json({ error: 'Thumbnail URL must be a valid http(s) or relative image path.' });
      return;
    }

    const newItem: MediaItem = {
      id: `ig-${crypto.randomUUID().slice(0, 8)}`,
      type: finalType,
      title,
      caption,
      instagramUrl: parsedUrl.normalizedUrl,
      shortcode: parsedUrl.shortcode,
      thumbnailUrl,
      category: category || 'Featured',
      publishedAt: new Date().toISOString().slice(0, 10),
      durationOrMeta: durationOrMeta || (finalType === 'reel' ? 'Instagram Reel' : 'Instagram Post'),
      createdAt: new Date().toISOString(),
    };

    try {
      await mutateStore((current) => ({
        next: {
          ...current,
          items: [newItem, ...current.items],
        },
        result: newItem,
      }));
      res.status(201).json({ item: newItem });
    } catch {
      res.status(500).json({ error: 'Failed to save link.' });
    }
  });

  app.delete('/api/items/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!id) {
      res.status(400).json({ error: 'Item ID is required.' });
      return;
    }

    try {
      const removed = await mutateStore((current) => {
        const exists = current.items.some((item) => item.id === id);
        if (!exists) {
          return { next: current, result: false };
        }
        return {
          next: {
            ...current,
            items: current.items.filter((item) => item.id !== id),
          },
          result: true,
        };
      });

      if (!removed) {
        res.status(404).json({ error: 'Item not found.' });
        return;
      }

      res.json({ deletedId: id });
    } catch {
      res.status(500).json({ error: 'Failed to delete link.' });
    }
  });

  app.patch('/api/profile', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
    const handle = typeof req.body?.handle === 'string' ? req.body.handle.trim() : '';
    const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim() : '';
    const followersLabel =
      typeof req.body?.followersLabel === 'string' ? req.body.followersLabel.trim() : '';
    const instagramProfileUrl =
      typeof req.body?.instagramProfileUrl === 'string' ? req.body.instagramProfileUrl.trim() : '';
    const location = typeof req.body?.location === 'string' ? req.body.location.trim() : '';

    if (!displayName || displayName.length > 80) {
      res.status(400).json({ error: 'Display name is required (max 80 characters).' });
      return;
    }
    if (!handle || handle.length > 50) {
      res.status(400).json({ error: 'Instagram handle is required (max 50 characters).' });
      return;
    }
    if (!isSafeExternalUrl(instagramProfileUrl)) {
      res.status(400).json({ error: 'Instagram profile URL must use http or https.' });
      return;
    }

    try {
      const updatedProfile = await mutateStore((current) => {
        const nextProfile = {
          ...current.profile,
          displayName,
          handle: handle.startsWith('@') ? handle : `@${handle}`,
          bio: bio.slice(0, 320),
          followersLabel: followersLabel.slice(0, 20) || current.profile.followersLabel,
          instagramProfileUrl,
          location: location.slice(0, 60),
        };
        return {
          next: { ...current, profile: nextProfile },
          result: nextProfile,
        };
      });
      res.json({ profile: updatedProfile });
    } catch {
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Creator Reel & Photo Hub running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
