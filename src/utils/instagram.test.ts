import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countMediaByType,
  filterMediaItems,
  isSafeExternalUrl,
  isSafeImageSource,
  parseInstagramUrl,
} from './instagram.ts';
import type { MediaItem } from '../types/media.ts';

test('parseInstagramUrl parses reel links and normalizes them', () => {
  const res = parseInstagramUrl('https://www.instagram.com/reel/C9xAbCd123/?igsh=xyz');
  assert.equal(res.valid, true);
  assert.equal(res.type, 'reel');
  assert.equal(res.shortcode, 'C9xAbCd123');
  assert.equal(res.normalizedUrl, 'https://www.instagram.com/reel/C9xAbCd123/');
});

test('parseInstagramUrl parses photo post links (/p/)', () => {
  const res = parseInstagramUrl('instagram.com/p/DB2mK9pYz10');
  assert.equal(res.valid, true);
  assert.equal(res.type, 'photo');
  assert.equal(res.shortcode, 'DB2mK9pYz10');
  assert.equal(res.normalizedUrl, 'https://www.instagram.com/p/DB2mK9pYz10/');
});

test('parseInstagramUrl parses user-prefixed links (/username/reel/CODE)', () => {
  const res = parseInstagramUrl('https://www.instagram.com/creator_studio/reel/XYZ_1234/');
  assert.equal(res.valid, true);
  assert.equal(res.type, 'reel');
  assert.equal(res.shortcode, 'XYZ_1234');
});

test('parseInstagramUrl rejects javascript: XSS and non-instagram domains', () => {
  assert.equal(parseInstagramUrl('javascript:alert(1)').valid, false);
  assert.equal(parseInstagramUrl('https://evil.example.com/reel/ABC123/').valid, false);
  assert.equal(parseInstagramUrl('https://www.instagram.com/explore/').valid, false);
});

test('isSafeExternalUrl and isSafeImageSource block dangerous protocols', () => {
  assert.equal(isSafeExternalUrl('https://www.instagram.com/reel/abc/'), true);
  assert.equal(isSafeExternalUrl('/assets/aistudio/avatar.jpeg'), true);
  assert.equal(isSafeExternalUrl('//evil.com/x'), false);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageSource('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageSource(''), true);
});

test('filterMediaItems and countMediaByType work deterministically', () => {
  const items: MediaItem[] = [
    {
      id: '1',
      type: 'reel',
      title: 'Neural Rigging Breakdown',
      caption: 'Behind the scenes',
      instagramUrl: 'https://www.instagram.com/reel/A1111/',
      shortcode: 'A1111',
      thumbnailUrl: '',
      category: 'AI & Tech',
      publishedAt: '2026-12-01',
      durationOrMeta: '0:42',
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: '2',
      type: 'photo',
      title: 'Midnight Desk',
      caption: 'Studio aesthetic',
      instagramUrl: 'https://www.instagram.com/p/B2222/',
      shortcode: 'B2222',
      thumbnailUrl: '',
      category: 'Setup',
      publishedAt: '2026-12-02',
      durationOrMeta: '35mm',
      createdAt: '2026-12-02T00:00:00Z',
    },
  ];

  assert.deepEqual(countMediaByType(items), { total: 2, reels: 1, photos: 1 });
  assert.equal(filterMediaItems(items, 'reel', '').length, 1);
  assert.equal(filterMediaItems(items, 'photo', '').length, 1);
  assert.equal(filterMediaItems(items, 'all', 'midnight').length, 1);
  assert.equal(filterMediaItems(items, 'reel', 'midnight').length, 0);
});
