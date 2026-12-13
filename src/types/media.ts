export type MediaType = 'reel' | 'photo';

export interface MediaItem {
  id: string;
  type: MediaType;
  title: string;
  caption: string;
  instagramUrl: string;
  shortcode: string;
  thumbnailUrl: string;
  category: string;
  publishedAt: string;
  durationOrMeta: string;
  createdAt: string;
}

export interface ProfileData {
  displayName: string;
  handle: string;
  bio: string;
  followersLabel: string;
  instagramProfileUrl: string;
  avatarUrl: string;
  location: string;
}

export interface AdminStatus {
  configured: boolean;
  mode: 'setup' | 'login';
  source: 'env' | 'claimed' | 'unclaimed';
}
