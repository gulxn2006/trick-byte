import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel.tsx';
import { Footer } from './components/Footer.tsx';
import { ShowcaseView } from './components/ShowcaseView.tsx';
import { TopBar } from './components/TopBar.tsx';
import type { MediaItem, MediaType, ProfileData } from './types/media.ts';

const FALLBACK_PROFILE: ProfileData = {
  displayName: 'Aarav Visuals',
  handle: '@aarav.creates',
  bio: 'Visual storyteller, AI workflow designer, and late-night photographer. Sharing breakdowns, crisp frames, and behind-the-scenes reels from the studio.',
  followersLabel: '48.2K',
  instagramProfileUrl: 'https://www.instagram.com/',
  avatarUrl: '/assets/aistudio/WhatsApp_Image_2026-12-13_at_11.56.54_AM_6ead19fc.jpeg',
  location: 'Mumbai · Digital Studio',
};

function getInitialRoute(): 'showcase' | 'admin' {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
    return 'admin';
  }
  return 'showcase';
}

function getInitialTheme(): 'light' | 'dark' {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

export default function App() {
  const [route, setRoute] = useState<'showcase' | 'admin'>(getInitialRoute);
  const [activeFilter, setActiveFilter] = useState<'all' | MediaType>('all');
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);

  const [profile, setProfile] = useState<ProfileData>(FALLBACK_PROFILE);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Admin auth token held strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUsername, setAuthUsername] = useState<string | null>(null);

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/portfolio');
      if (!res.ok) {
        throw new Error('Could not load showcase items.');
      }
      const data = (await res.json()) as { profile: ProfileData; items: MediaItem[] };
      setProfile(data.profile);
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load showcase.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  useEffect(() => {
    function handlePopState() {
      setRoute(getInitialRoute());
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem('creator_hub_theme', next);
      } catch {
        // Ignore storage write failure
      }
      return next;
    });
  }

  function navigateToShowcase(filter: 'all' | MediaType = 'all') {
    setActiveFilter(filter);
    setRoute('showcase');
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    if (filter !== 'all') {
      requestAnimationFrame(() => {
        const el = document.getElementById('media-showcase-grid');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function navigateToAdmin() {
    setRoute('admin');
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleLogout() {
    const token = authToken;
    setAuthToken(null);
    setAuthUsername(null);
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network failure on logout
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#09090B] transition-colors duration-200 dark:bg-[#050505] dark:text-[#FAFAFA]">
      <TopBar
        handle={profile.handle}
        instagramProfileUrl={profile.instagramProfileUrl}
        activeRoute={route}
        activeFilter={activeFilter}
        onNavigateShowcase={navigateToShowcase}
        onNavigateAdmin={navigateToAdmin}
      />

      <div className="flex-1">
        {route === 'admin' ? (
          <AdminPanel
            profile={profile}
            items={items}
            authToken={authToken}
            authUsername={authUsername}
            theme={theme}
            onToggleTheme={toggleTheme}
            onAuthSuccess={(token, user) => {
              setAuthToken(token);
              setAuthUsername(user);
            }}
            onLogout={handleLogout}
            onItemAdded={(newItem) => setItems((prev) => [newItem, ...prev])}
            onItemDeleted={(deletedId) =>
              setItems((prev) => prev.filter((item) => item.id !== deletedId))
            }
            onProfileUpdated={(updatedProfile) => setProfile(updatedProfile)}
            onBackToShowcase={() => navigateToShowcase('all')}
          />
        ) : (
          <ShowcaseView
            profile={profile}
            items={items}
            loading={loading}
            error={error}
            activeFilter={activeFilter}
            onChangeFilter={setActiveFilter}
            theme={theme}
            onToggleTheme={toggleTheme}
            onRetry={loadPortfolio}
            onOpenAdmin={navigateToAdmin}
          />
        )}
      </div>

      <Footer
        displayName={profile.displayName}
        handle={profile.handle}
        instagramProfileUrl={profile.instagramProfileUrl}
        onNavigateShowcase={navigateToShowcase}
        onNavigateAdmin={navigateToAdmin}
      />
    </div>
  );
}
