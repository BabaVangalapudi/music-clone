import React, { useState } from 'react';
import {
  Clock,
  Compass,
  Download,
  Heart,
  Home,
  ListMusic,
  Menu,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import type { AudioQuality, UserPlaylist } from './types/music';
import { MusicProvider, useMusic } from './context/MusicContext';
import { HomeView } from './components/HomeView';
import { BrowseView } from './components/BrowseView';
import { SearchView } from './components/SearchView';
import {
  CollectionDetailView,
  type DetailTarget,
} from './components/CollectionDetailView';
import {
  LikedSongsView,
  OfflineVaultView,
  PlaylistsHubView,
  RecentlyPlayedView,
} from './components/LibraryViews';
import { AddToPlaylistModal, PlaylistEditorModal } from './components/PlaylistModals';
import { PlayerBar } from './components/PlayerBar';
import { RightDrawer, type DrawerTab } from './components/RightDrawer';

type MainRoute =
  | { view: 'home' }
  | { view: 'browse' }
  | { view: 'search' }
  | { view: 'recent' }
  | { view: 'liked' }
  | { view: 'offline' }
  | { view: 'playlists' }
  | { view: 'detail'; target: DetailTarget };

const QUALITY_OPTIONS: AudioQuality[] = ['96', '160', '320'];

const CadenceShell: React.FC = () => {
  const {
    theme,
    toggleTheme,
    quality,
    setQuality,
    offlineMode,
    setOfflineMode,
    offlineTracks,
    likedSongs,
    userPlaylists,
    smartMixes,
    currentSong,
    toasts,
  } = useMusic();

  const [history, setHistory] = useState<MainRoute[]>([{ view: 'home' }]);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('queue');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<UserPlaylist | null>(null);

  const currentRoute = history[history.length - 1];

  const navigate = (route: MainRoute) => {
    setHistory((prev) => [...prev.slice(-14), route]);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ view: 'home' }]));
  };

  const openAlbum = (albumId: string) =>
    navigate({ view: 'detail', target: { kind: 'album', id: albumId } });
  const openPlaylist = (playlistId: string) =>
    navigate({ view: 'detail', target: { kind: 'playlist', id: playlistId } });
  const openArtist = (artistId: string) =>
    navigate({ view: 'detail', target: { kind: 'artist', id: artistId } });
  const openUserPlaylist = (pl: UserPlaylist) =>
    navigate({ view: 'detail', target: { kind: 'user-playlist', id: pl.id } });

  const handleToggleDrawer = (tab: DrawerTab) => {
    if (drawerOpen && drawerTab === tab) {
      setDrawerOpen(false);
    } else {
      setDrawerTab(tab);
      setDrawerOpen(true);
    }
  };

  const handleSidebarSearchChange = (val: string) => {
    setSearchQuery(val);
    if (currentRoute.view !== 'search') {
      navigate({ view: 'search' });
    }
  };

  const getHeaderTitle = (): string => {
    switch (currentRoute.view) {
      case 'home':
        return 'Listen Now';
      case 'browse':
        return 'Browse';
      case 'search':
        return 'Search';
      case 'recent':
        return 'Recently Played';
      case 'liked':
        return 'Liked Songs';
      case 'offline':
        return 'Offline Downloads';
      case 'playlists':
        return 'Personalized Playlists';
      case 'detail':
        return currentRoute.target.kind === 'album'
          ? 'Album'
          : currentRoute.target.kind === 'artist'
            ? 'Artist'
            : 'Playlist';
    }
  };

  const isNavActive = (view: MainRoute['view']) => currentRoute.view === view;
  const isDetailActive = (kind: DetailTarget['kind'], id: string) =>
    currentRoute.view === 'detail' &&
    currentRoute.target.kind === kind &&
    currentRoute.target.id === id;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#F5F5F7] dark:bg-[#1C1C1F] border-r border-black/8 dark:border-white/8 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-14 shrink-0">
        <button
          type="button"
          onClick={() => navigate({ view: 'home' })}
          className="font-display text-lg font-extrabold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] whitespace-nowrap"
        >
          Cadence
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close sidebar"
          className="md:hidden p-1.5 rounded-lg text-[#6E6E73] dark:text-[#98989D]"
        >
          <X size={18} />
        </button>
      </div>

      {/* Inline Sidebar Search */}
      <div className="px-3.5 pb-3 shrink-0">
        <div className="relative flex items-center">
          <Search
            size={14}
            className="absolute left-3 text-[#86868B] pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSidebarSearchChange(e.target.value)}
            onFocus={() => {
              if (currentRoute.view !== 'search' && searchQuery.trim()) {
                navigate({ view: 'search' });
              }
            }}
            placeholder="Search"
            aria-label="Quick search"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-black/[0.05] dark:bg-white/[0.07] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] focus:outline-none focus:ring-2 focus:ring-[#FA243C]/40"
          />
        </div>
      </div>

      {/* Scrollable Nav Lists */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-6 pb-4">
        {/* Discover */}
        <div>
          <p className="px-2.5 text-[11px] font-semibold text-[#86868B] dark:text-[#787880] mb-1">
            Discover
          </p>
          <div className="space-y-0.5">
            {[
              { view: 'home' as const, label: 'Listen Now', icon: Home },
              { view: 'browse' as const, label: 'Browse', icon: Compass },
              { view: 'search' as const, label: 'Search', icon: Search },
            ].map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.view);
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => navigate({ view: item.view })}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-black/[0.07] dark:bg-white/[0.1] text-[#FA243C] dark:text-[#FA2D48]'
                      : 'text-[#1D1D1F] dark:text-[#E5E5EA] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <Icon size={16} className={active ? 'text-[#FA243C] dark:text-[#FA2D48]' : 'text-[#6E6E73] dark:text-[#98989D]'} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Library */}
        <div>
          <p className="px-2.5 text-[11px] font-semibold text-[#86868B] dark:text-[#787880] mb-1">
            Library
          </p>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => navigate({ view: 'recent' })}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isNavActive('recent')
                  ? 'bg-black/[0.07] dark:bg-white/[0.1] text-[#FA243C] dark:text-[#FA2D48]'
                  : 'text-[#1D1D1F] dark:text-[#E5E5EA] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
              }`}
            >
              <Clock size={16} className={isNavActive('recent') ? 'text-[#FA243C] dark:text-[#FA2D48]' : 'text-[#6E6E73] dark:text-[#98989D]'} />
              <span>Recently Played</span>
            </button>

            <button
              type="button"
              onClick={() => navigate({ view: 'liked' })}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isNavActive('liked')
                  ? 'bg-black/[0.07] dark:bg-white/[0.1] text-[#FA243C] dark:text-[#FA2D48]'
                  : 'text-[#1D1D1F] dark:text-[#E5E5EA] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Heart size={16} className={isNavActive('liked') ? 'text-[#FA243C] dark:text-[#FA2D48]' : 'text-[#6E6E73] dark:text-[#98989D]'} />
                <span>Liked Songs</span>
              </span>
              {likedSongs.length > 0 && (
                <span className="text-xs font-mono-tabular text-[#86868B]">
                  {likedSongs.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate({ view: 'offline' })}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isNavActive('offline')
                  ? 'bg-black/[0.07] dark:bg-white/[0.1] text-[#FA243C] dark:text-[#FA2D48]'
                  : 'text-[#1D1D1F] dark:text-[#E5E5EA] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Download size={16} className={isNavActive('offline') ? 'text-[#FA243C] dark:text-[#FA2D48]' : 'text-[#6E6E73] dark:text-[#98989D]'} />
                <span>Offline Downloads</span>
              </span>
              {offlineTracks.length > 0 && (
                <span className="text-xs font-mono-tabular text-[#86868B]">
                  {offlineTracks.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate({ view: 'playlists' })}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isNavActive('playlists')
                  ? 'bg-black/[0.07] dark:bg-white/[0.1] text-[#FA243C] dark:text-[#FA2D48]'
                  : 'text-[#1D1D1F] dark:text-[#E5E5EA] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
              }`}
            >
              <ListMusic size={16} className={isNavActive('playlists') ? 'text-[#FA243C] dark:text-[#FA2D48]' : 'text-[#6E6E73] dark:text-[#98989D]'} />
              <span>All Playlists</span>
            </button>
          </div>
        </div>

        {/* Personalized & Custom Playlists */}
        <div>
          <div className="flex items-center justify-between px-2.5 mb-1">
            <p className="text-[11px] font-semibold text-[#86868B] dark:text-[#787880]">
              Playlists
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingPlaylist(null);
                setEditorOpen(true);
              }}
              aria-label="Create new playlist"
              title="New Playlist"
              className="p-1 rounded text-[#6E6E73] dark:text-[#98989D] hover:text-[#FA243C] dark:hover:text-[#FA2D48] transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="space-y-0.5">
            {smartMixes.map((mix) => {
              const active = isDetailActive('user-playlist', mix.id);
              return (
                <button
                  key={mix.id}
                  type="button"
                  onClick={() => openUserPlaylist(mix)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors truncate ${
                    active
                      ? 'bg-black/[0.07] dark:bg-white/[0.1] text-[#FA243C] dark:text-[#FA2D48]'
                      : 'text-[#1D1D1F] dark:text-[#D1D1D6] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <Sparkles size={13} className="shrink-0 text-[#FA243C]/80 dark:text-[#FA2D48]/80" />
                  <span className="truncate">{mix.name}</span>
                </button>
              );
            })}

            {userPlaylists.map((pl) => {
              const active = isDetailActive('user-playlist', pl.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => openUserPlaylist(pl)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-black/[0.07] dark:bg-white/[0.1] text-[#FA243C] dark:text-[#FA2D48]'
                      : 'text-[#1D1D1F] dark:text-[#D1D1D6] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="truncate">{pl.name}</span>
                  <span className="text-[11px] font-mono-tabular text-[#86868B] shrink-0">
                    {pl.songs.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Bottom Preferences inside Sidebar */}
      <div className="p-3.5 border-t border-black/8 dark:border-white/8 space-y-2.5 shrink-0">
        {/* Audio Bitrate Quality Segmented Control */}
        <div>
          <p className="text-[11px] text-[#86868B] dark:text-[#787880] mb-1 px-0.5">
            Audio Quality
          </p>
          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06]">
            {QUALITY_OPTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuality(q)}
                className={`py-1 rounded-md text-[11px] font-mono-tabular font-medium transition-colors ${
                  quality === q
                    ? 'bg-white dark:bg-[#2C2C30] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {q}k
              </button>
            ))}
          </div>
        </div>

        {/* Theme & Offline Toggle */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-medium bg-black/[0.05] dark:bg-white/[0.07] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.09] dark:hover:bg-white/[0.12] transition-colors whitespace-nowrap"
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={() => setOfflineMode(!offlineMode)}
            aria-label={offlineMode ? 'Disable offline mode' : 'Enable offline mode'}
            title="Toggle Offline Mode"
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              offlineMode
                ? 'bg-[#FA243C] dark:bg-[#FA2D48] text-white'
                : 'bg-black/[0.05] dark:bg-white/[0.07] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <WifiOff size={13} />
            <span>Offline</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#141416] text-[#1D1D1F] dark:text-[#F5F5F7] flex">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden md:block fixed inset-y-0 left-0 z-30 w-[248px] ${
          currentSong ? 'pb-[76px]' : ''
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" />
          <div
            className="relative w-72 max-w-[82vw] h-full z-10"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 md:pl-[248px] transition-[padding] duration-200 ${
          drawerOpen ? 'xl:pr-80' : ''
        }`}
      >
        {/* Top Bar (slim, clean 3-zone header on mobile / contextual header on desktop) */}
        <header className="sticky top-0 z-20 h-12 md:h-14 bg-white/88 dark:bg-[#141416]/88 backdrop-blur-xl border-b border-black/8 dark:border-white/8 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-1.5 -ml-1.5 rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/5 dark:hover:bg-white/8"
            >
              <Menu size={20} />
            </button>
            <h1 className="font-display text-base md:text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {getHeaderTitle()}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate({ view: 'search' })}
              aria-label="Search catalog"
              className="md:hidden p-2 rounded-lg text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
            >
              <Search size={18} />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingPlaylist(null);
                setEditorOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-92 transition-opacity whitespace-nowrap shrink-0"
            >
              <Plus size={14} />
              <span>New Playlist</span>
            </button>
          </div>
        </header>

        {/* Scrollable Route Content */}
        <main
          className={`flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-6 ${
            currentSong ? 'pb-24 md:pb-28' : 'pb-12'
          }`}
        >
          {currentRoute.view === 'home' && (
            <HomeView
              onOpenAlbum={openAlbum}
              onOpenPlaylist={openPlaylist}
              onOpenUserPlaylist={openUserPlaylist}
              onOpenArtist={openArtist}
              onGoOfflineVault={() => navigate({ view: 'offline' })}
            />
          )}

          {currentRoute.view === 'browse' && (
            <BrowseView
              onOpenAlbum={openAlbum}
              onOpenPlaylist={openPlaylist}
            />
          )}

          {currentRoute.view === 'search' && (
            <SearchView
              query={searchQuery}
              onQueryChange={setSearchQuery}
              onOpenAlbum={openAlbum}
              onOpenPlaylist={openPlaylist}
              onOpenArtist={openArtist}
            />
          )}

          {currentRoute.view === 'recent' && (
            <RecentlyPlayedView
              onOpenAlbum={openAlbum}
              onOpenArtist={openArtist}
              onExplore={() => navigate({ view: 'home' })}
            />
          )}

          {currentRoute.view === 'liked' && (
            <LikedSongsView
              onOpenAlbum={openAlbum}
              onOpenArtist={openArtist}
              onExplore={() => navigate({ view: 'home' })}
            />
          )}

          {currentRoute.view === 'offline' && (
            <OfflineVaultView
              onOpenAlbum={openAlbum}
              onOpenArtist={openArtist}
              onExplore={() => navigate({ view: 'home' })}
            />
          )}

          {currentRoute.view === 'playlists' && (
            <PlaylistsHubView
              onOpenUserPlaylist={openUserPlaylist}
              onCreatePlaylist={() => {
                setEditingPlaylist(null);
                setEditorOpen(true);
              }}
            />
          )}

          {currentRoute.view === 'detail' && (
            <CollectionDetailView
              target={currentRoute.target}
              onBack={goBack}
              onOpenAlbum={openAlbum}
              onOpenArtist={openArtist}
              onEditUserPlaylist={(pl) => {
                setEditingPlaylist(pl);
                setEditorOpen(true);
              }}
            />
          )}
        </main>
      </div>

      {/* Right Queue / Lyrics Drawer */}
      <RightDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
      />

      {/* Persistent Apple Music Player Bar + Fullscreen Modal */}
      <PlayerBar
        drawerOpen={drawerOpen}
        drawerTab={drawerTab}
        onToggleDrawer={handleToggleDrawer}
        onOpenAlbum={openAlbum}
      />

      {/* Modals */}
      <PlaylistEditorModal
        open={editorOpen}
        editingPlaylist={editingPlaylist}
        onClose={() => {
          setEditorOpen(false);
          setEditingPlaylist(null);
        }}
        onSaved={(created) => openUserPlaylist(created)}
      />
      <AddToPlaylistModal />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-24 right-5 z-50 flex flex-col gap-2 pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg backdrop-blur-md border ${
                t.tone === 'error'
                  ? 'bg-red-600 text-white border-red-500/40'
                  : 'bg-[#1D1D1F]/92 dark:bg-[#2C2C30]/95 text-white border-white/10'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <MusicProvider>
      <CadenceShell />
    </MusicProvider>
  );
}
