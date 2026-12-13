import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  Lock,
  LogOut,
  Moon,
  Plus,
  Search,
  Sun,
  Trash2,
  UserCog,
} from 'lucide-react';
import type { AdminStatus, MediaItem, MediaType, ProfileData } from '../types/media.ts';
import {
  countMediaByType,
  filterMediaItems,
  isSafeExternalUrl,
  parseInstagramUrl,
} from '../utils/instagram.ts';

interface AdminPanelProps {
  profile: ProfileData;
  items: MediaItem[];
  authToken: string | null;
  authUsername: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onAuthSuccess: (token: string, username: string) => void;
  onLogout: () => void;
  onItemAdded: (item: MediaItem) => void;
  onItemDeleted: (id: string) => void;
  onProfileUpdated: (profile: ProfileData) => void;
  onBackToShowcase: () => void;
}

export function AdminPanel({
  profile,
  items,
  authToken,
  authUsername,
  theme,
  onToggleTheme,
  onAuthSuccess,
  onLogout,
  onItemAdded,
  onItemDeleted,
  onProfileUpdated,
  onBackToShowcase,
}: AdminPanelProps) {
  const [adminStatus, setAdminStatus] = useState<AdminStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Auth form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard tabs
  const [activeTab, setActiveTab] = useState<'links' | 'profile'>('links');

  // Add item form state
  const [instagramUrl, setInstagramUrl] = useState('');
  const [mediaType, setMediaType] = useState<MediaType>('reel');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [category, setCategory] = useState('');
  const [durationOrMeta, setDurationOrMeta] = useState('');
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);

  // Manage list state
  const [listFilter, setListFilter] = useState<'all' | MediaType>('all');
  const [listQuery, setListQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Profile editor state
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [handle, setHandle] = useState(profile.handle);
  const [location, setLocation] = useState(profile.location);
  const [followersLabel, setFollowersLabel] = useState(profile.followersLabel);
  const [instagramProfileUrl, setInstagramProfileUrl] = useState(profile.instagramProfileUrl);
  const [bio, setBio] = useState(profile.bio);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    setDisplayName(profile.displayName);
    setHandle(profile.handle);
    setLocation(profile.location);
    setFollowersLabel(profile.followersLabel);
    setInstagramProfileUrl(profile.instagramProfileUrl);
    setBio(profile.bio);
  }, [profile]);

  async function fetchAdminStatus() {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const res = await fetch('/api/admin/status');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error(
          'Admin login and live link editing require running the Node/Express server (npm run build && npm start). Static hosts like GitHub Pages only display the public showcase.'
        );
      }
      const data = (await res.json()) as AdminStatus;
      setAdminStatus(data);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Unable to reach server.');
    } finally {
      setStatusLoading(false);
    }
  }

  useEffect(() => {
    fetchAdminStatus();
  }, []);

  const parsedUrlPreview = useMemo(() => {
    if (!instagramUrl.trim()) return null;
    return parseInstagramUrl(instagramUrl, mediaType);
  }, [instagramUrl, mediaType]);

  function handleUrlChange(nextUrl: string) {
    setInstagramUrl(nextUrl);
    const parsed = parseInstagramUrl(nextUrl, mediaType);
    if (parsed.valid) {
      setMediaType(parsed.type);
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setAuthError('Please enter both User ID and Password.');
      return;
    }

    const isSetup = adminStatus?.mode === 'setup';
    if (isSetup) {
      if (!/^[a-zA-Z0-9_.-]{3,40}$/.test(trimmedUser)) {
        setAuthError('User ID must be 3-40 characters (letters, numbers, ., _, -).');
        return;
      }
      if (password.length < 8) {
        setAuthError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint = isSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password }),
      });
      const data = (await res.json()) as { token?: string; username?: string; error?: string };
      if (!res.ok || !data.token || !data.username) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPassword('');
      setConfirmPassword('');
      setAdminStatus({ configured: true, mode: 'login', source: adminStatus?.source || 'claimed' });
      onAuthSuccess(data.token, data.username);
    } catch {
      setAuthError('Network error while authenticating.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!authToken) return;

    setAddError(null);
    setAddSuccess(null);

    const parsed = parseInstagramUrl(instagramUrl, mediaType);
    if (!parsed.valid) {
      setAddError(parsed.error || 'Please enter a valid Instagram link.');
      return;
    }
    if (!title.trim()) {
      setAddError('Please enter a title for this Reel or Photo.');
      return;
    }

    setAddSubmitting(true);
    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          instagramUrl: parsed.normalizedUrl,
          type: mediaType,
          title: title.trim(),
          caption: caption.trim(),
          thumbnailUrl: thumbnailUrl.trim(),
          category: category.trim(),
          durationOrMeta: durationOrMeta.trim(),
        }),
      });
      const data = (await res.json()) as { item?: MediaItem; error?: string };
      if (res.status === 401) {
        onLogout();
        setAuthError('Your session expired. Please sign in again.');
        return;
      }
      if (!res.ok || !data.item) {
        setAddError(data.error || 'Failed to add link.');
        return;
      }

      onItemAdded(data.item);
      setInstagramUrl('');
      setTitle('');
      setCaption('');
      setThumbnailUrl('');
      setCategory('');
      setDurationOrMeta('');
      setAddSuccess(`Added "${data.item.title}" to your showcase.`);
    } catch {
      setAddError('Network error while saving link.');
    } finally {
      setAddSubmitting(false);
    }
  }

  async function handleConfirmDelete(id: string) {
    if (!authToken) return;
    setDeletingId(id);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/items/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setDeleteError(data.error || 'Failed to delete link.');
        return;
      }
      setConfirmDeleteId(null);
      onItemDeleted(id);
    } catch {
      setDeleteError('Network error while deleting link.');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!authToken) return;

    setProfileMessage(null);
    setProfileSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          displayName: displayName.trim(),
          handle: handle.trim(),
          location: location.trim(),
          followersLabel: followersLabel.trim(),
          instagramProfileUrl: instagramProfileUrl.trim(),
          bio: bio.trim(),
        }),
      });
      const data = (await res.json()) as { profile?: ProfileData; error?: string };
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok || !data.profile) {
        setProfileMessage({ type: 'err', text: data.error || 'Could not update profile.' });
        return;
      }
      onProfileUpdated(data.profile);
      setProfileMessage({ type: 'ok', text: 'Profile details updated.' });
    } catch {
      setProfileMessage({ type: 'err', text: 'Network error while updating profile.' });
    } finally {
      setProfileSaving(false);
    }
  }

  const counts = countMediaByType(items);
  const filteredList = filterMediaItems(items, listFilter, listQuery);

  // Unauthenticated View (Setup or Login)
  if (!authToken) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-140px)] max-w-[1200px] items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-[#111114]">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBackToShowcase}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Showcase</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-xl font-bold text-zinc-950 dark:text-white">
                {adminStatus?.mode === 'setup' ? 'Claim Admin Access' : 'Admin Sign In'}
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {adminStatus?.mode === 'setup'
                  ? 'Create your private User ID and Password to manage showcase links.'
                  : 'Enter your private User ID and Password to manage Reels & Photos.'}
              </p>
            </div>
          </div>

          {statusLoading ? (
            <div className="mt-6 space-y-3">
              <div className="h-10 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />
              <div className="h-10 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />
            </div>
          ) : statusError ? (
            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/20 dark:text-rose-200">
              <p>{statusError}</p>
              <button
                type="button"
                onClick={fetchAdminStatus}
                className="mt-3 text-xs font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="admin-userid"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  User ID
                </label>
                <input
                  id="admin-userid"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin user ID"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={adminStatus?.mode === 'setup' ? 'new-password' : 'current-password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      adminStatus?.mode === 'setup'
                        ? 'Minimum 8 characters'
                        : 'Enter your password'
                    }
                    className="min-h-[44px] w-full rounded-xl border border-zinc-300 bg-white pr-11 pl-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {adminStatus?.mode === 'setup' ? (
                <div>
                  <label
                    htmlFor="admin-confirm-password"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
                  />
                </div>
              ) : null}

              {authError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  {authError}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={authSubmitting}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {authSubmitting
                  ? 'Verifying...'
                  : adminStatus?.mode === 'setup'
                    ? 'Save Credentials & Open Admin'
                    : 'Sign In to Admin Panel'}
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  // Authenticated Admin Dashboard
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:py-10">
      {/* Admin Header Bar */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Signed in as <span className="font-[family-name:var(--font-mono)]">{authUsername}</span>
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
            Creator Admin Panel
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToShowcase}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#111114] dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View Showcase</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#111114] dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E11D48] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-[#FB7185] whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="mt-6 flex items-center gap-2">
        <div className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setActiveTab('links')}
            className={`min-h-[38px] cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'links'
                ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Reels &amp; Photos ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'profile'
                ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Profile Details</span>
          </button>
        </div>
      </div>

      {activeTab === 'links' ? (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Add New Link Form */}
          <section
            aria-labelledby="add-link-heading"
            className="rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-5 dark:border-zinc-800 dark:bg-[#111114]"
          >
            <h2
              id="add-link-heading"
              className="font-[family-name:var(--font-display)] text-lg font-bold text-zinc-950 dark:text-white"
            >
              Add Reel or Photo Link
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Paste any Instagram Reel or Photo post link.
            </p>

            <form onSubmit={handleAddItem} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="ig-url-input"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Instagram URL
                </label>
                <input
                  id="ig-url-input"
                  type="url"
                  required
                  value={instagramUrl}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  placeholder="https://www.instagram.com/reel/..."
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
                />
                {parsedUrlPreview ? (
                  parsedUrlPreview.valid ? (
                    <p className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Detected {parsedUrlPreview.type === 'reel' ? 'Reel' : 'Photo'} · Shortcode{' '}
                      <span className="font-[family-name:var(--font-mono)]">
                        {parsedUrlPreview.shortcode}
                      </span>
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                      {parsedUrlPreview.error}
                    </p>
                  )
                ) : null}
              </div>

              <div>
                <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Content Type
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMediaType('reel')}
                    className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors ${
                      mediaType === 'reel'
                        ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#E11D48] dark:text-[#FB7185]'
                        : 'border-zinc-300 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Film className="h-4 w-4" aria-hidden="true" />
                    <span>Reel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaType('photo')}
                    className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors ${
                      mediaType === 'photo'
                        ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#E11D48] dark:text-[#FB7185]'
                        : 'border-zinc-300 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>Photo</span>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="item-title-input"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Title
                </label>
                <input
                  id="item-title-input"
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Color Grading Breakdown"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
                />
              </div>

              <div>
                <label
                  htmlFor="item-caption-input"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Short Caption (Optional)
                </label>
                <textarea
                  id="item-caption-input"
                  rows={2}
                  maxLength={400}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Brief description shown under the title"
                  className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white p-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="item-category-input"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Category (Optional)
                  </label>
                  <input
                    id="item-category-input"
                    type="text"
                    maxLength={40}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g. Studio, Travel"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="item-meta-input"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Duration / Lens (Optional)
                  </label>
                  <input
                    id="item-meta-input"
                    type="text"
                    maxLength={40}
                    value={durationOrMeta}
                    onChange={(e) => setDurationOrMeta(e.target.value)}
                    placeholder="e.g. 0:42 or 35mm"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="item-thumb-input"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Cover Image URL (Optional)
                </label>
                <input
                  id="item-thumb-input"
                  type="url"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://... (leave blank for styled cover)"
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
                />
              </div>

              {addError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  {addError}
                </div>
              ) : null}

              {addSuccess ? (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{addSuccess}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={addSubmitting}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{addSubmitting ? 'Adding...' : 'Add Link to Showcase'}</span>
              </button>
            </form>
          </section>

          {/* Right: Manage Existing Links */}
          <section
            aria-labelledby="manage-links-heading"
            className="rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-7 dark:border-zinc-800 dark:bg-[#111114]"
          >
            <div className="flex flex-col gap-3 border-b border-zinc-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
              <h2
                id="manage-links-heading"
                className="font-[family-name:var(--font-display)] text-lg font-bold text-zinc-950 dark:text-white"
              >
                Manage Published Links
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
                  {(['all', 'reel', 'photo'] as const).map((filterKey) => (
                    <button
                      key={filterKey}
                      type="button"
                      onClick={() => setListFilter(filterKey)}
                      className={`min-h-[32px] cursor-pointer rounded-md px-2.5 text-xs font-semibold capitalize transition-colors ${
                        listFilter === filterKey
                          ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                          : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                      }`}
                    >
                      {filterKey === 'all' ? 'All' : filterKey === 'reel' ? 'Reels' : 'Photos'}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 sm:w-44 sm:flex-none">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
                    aria-hidden="true"
                  />
                  <label htmlFor="admin-list-search" className="sr-only">
                    Search published links
                  </label>
                  <input
                    id="admin-list-search"
                    type="search"
                    value={listQuery}
                    onChange={(e) => setListQuery(e.target.value)}
                    placeholder="Filter links..."
                    className="min-h-[36px] w-full rounded-lg border border-zinc-200 bg-white pr-2.5 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>
            </div>

            {deleteError ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
              >
                {deleteError}
              </div>
            ) : null}

            {filteredList.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  No links match this filter.
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Use the form on the left to add a new Instagram Reel or Photo link.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {filteredList.map((item) => {
                  const safeLink = isSafeExternalUrl(item.instagramUrl)
                    ? item.instagramUrl
                    : 'https://www.instagram.com/';
                  const isConfirming = confirmDeleteId === item.id;

                  return (
                    <li
                      key={item.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-300">
                            {item.type === 'reel' ? (
                              <Film className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
                            ) : (
                              <Camera className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                            )}
                            <span>{item.type === 'reel' ? 'Reel' : 'Photo'}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-[family-name:var(--font-mono)] tabular-nums">
                            {item.publishedAt}
                          </span>
                        </div>

                        <p className="mt-1 truncate font-[family-name:var(--font-display)] text-sm font-semibold text-zinc-950 dark:text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate font-[family-name:var(--font-mono)] text-xs text-zinc-500 dark:text-zinc-400">
                          {safeLink}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${item.title} on Instagram`}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>

                        {isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => handleConfirmDelete(item.id)}
                              className="min-h-[38px] cursor-pointer rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-60 whitespace-nowrap"
                            >
                              {deletingId === item.id ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[38px] cursor-pointer rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/30 whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      ) : (
        /* Profile Settings Tab */
        <section
          aria-labelledby="profile-settings-heading"
          className="mt-6 max-w-2xl rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-[#111114]"
        >
          <h2
            id="profile-settings-heading"
            className="font-[family-name:var(--font-display)] text-lg font-bold text-zinc-950 dark:text-white"
          >
            Instagram Profile Information
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Update the name, handle, bio, and profile URL displayed on your public page.
          </p>

          <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-handle"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Instagram Handle
                </label>
                <input
                  id="profile-handle"
                  type="text"
                  required
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-location"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Location / Tagline
                </label>
                <input
                  id="profile-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-followers"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Followers Display
                </label>
                <input
                  id="profile-followers"
                  type="text"
                  value={followersLabel}
                  onChange={(e) => setFollowersLabel(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-ig-url"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Instagram Profile URL
              </label>
              <input
                id="profile-ig-url"
                type="url"
                required
                value={instagramProfileUrl}
                onChange={(e) => setInstagramProfileUrl(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="profile-bio"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={320}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white p-3.5 text-sm text-zinc-950 focus:border-[#E11D48] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
            </div>

            {profileMessage ? (
              <div
                role="status"
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  profileMessage.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                    : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300'
                }`}
              >
                {profileMessage.text}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={profileSaving}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-60"
            >
              {profileSaving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
