import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel.tsx';
import { Footer } from './components/Footer.tsx';
import { ShowcaseView } from './components/ShowcaseView.tsx';
import { TopBar } from './components/TopBar.tsx';
import { DEFAULT_ITEMS, DEFAULT_PROFILE } from './data/defaultPortfolio.ts';
import type { MediaItem, MediaType, ProfileData } from './types/media.ts';

function getBasePath(): string {
  const base =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.BASE_URL === 'string'
      ? import.meta.env.BASE_URL
      : '/';
  return base.endsWith('/') ? base : `${base}/`;
}

function getInitialRoute(): 'showcase' | 'admin' {
  if (typeof window === 'undefined') return 'showcase';
  const pathname = window.location.pathname;
  const hash = window.location.hash;
  if (hash === '#/admin' || pathname.endsWith('/admin') || pathname.endsWith('/admin/')) {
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

  const [profile, setProfile] = useState<ProfileData>(DEFAULT_PROFILE);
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
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        // Static hosting fallback (e.g. GitHub Pages without Node backend)
        setProfile(DEFAULT_PROFILE);
        setItems(DEFAULT_ITEMS);
        return;
      }
      const data = (await res.json()) as { profile: ProfileData; items: MediaItem[] };
      setProfile(data.profile);
      setItems(data.items);
    } catch {
      // Static/offline fallback so the showcase renders reliably
      setProfile(DEFAULT_PROFILE);
      setItems(DEFAULT_ITEMS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  useEffect(() => {
    function handleRouteChange() {
      setRoute(getInitialRoute());
    }
    window.addEventListener('popstate', handleRouteChange);
    window.addEventListener('hashchange', handleRouteChange);
    return () => {
      window.removeEventListener('popstate', handleRouteChange);
      window.removeEventListener('hashchange', handleRouteChange);
    };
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
    const base = getBasePath();
    if (window.location.pathname !== base || window.location.hash) {
      window.history.pushState({}, '', base);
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
    const base = getBasePath();
    const adminUrl = `${base}admin`;
    if (window.location.pathname !== adminUrl) {
      window.history.pushState({}, '', adminUrl);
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
