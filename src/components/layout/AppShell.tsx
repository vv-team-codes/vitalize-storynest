import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  BookText,
  Film,
  FolderKanban,
  Home,
  Library,
  LogIn,
  LogOut,
  Menu,
  MessageSquareMore,
  Moon,
  Music,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Tag,
  X,
  Clapperboard,
  type LucideIcon,
} from 'lucide-react';
import { useEkiddy } from '../../context/EkiddyContext';
import { SITE_IMAGES } from '../../data/siteImages';
import type { RouteId } from '../../types/ekiddy';
import { isRouteHidden } from '../../data/hiddenStudios';

interface NavGroup {
  label: string;
  items: {
    id: RouteId;
    label: string;
    shortLabel: string;
    icon: LucideIcon;
    badge?: string;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Studios',
    items: [
      { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
      { id: 'story', label: 'Story Generator', shortLabel: 'Story', icon: BookText },
      { id: 'herobook', label: 'Superhero Book', shortLabel: 'Hero', icon: Shield, badge: 'New' },
      { id: 'heromovie', label: 'Superhero Movie', shortLabel: 'Movie', icon: Clapperboard, badge: 'New' },
      { id: 'book', label: 'Storybook', shortLabel: 'Story', icon: BookOpen },
      { id: 'animation', label: 'Video Studio', shortLabel: 'Video', icon: Film, badge: 'New' },
      { id: 'music', label: 'Music Video', shortLabel: 'Music', icon: Music },
      { id: 'comic', label: 'Comic Creator', shortLabel: 'Comic', icon: MessageSquareMore },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { id: 'library', label: 'Library', shortLabel: 'Library', icon: Library },
      { id: 'projects', label: 'My Creations', shortLabel: 'Creations', icon: FolderKanban },
      { id: 'dashboard', label: 'Dashboard', shortLabel: 'Stats', icon: BarChart3 },
    ],
  },
  {
    label: 'Platform',
    items: [
      { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
      { id: 'pricing', label: 'Pricing', shortLabel: 'Free', icon: Tag, badge: '₹0' },
      { id: 'admin', label: 'Admin', shortLabel: 'Admin', icon: Shield },
    ],
  },
];

const ROUTE_META: Record<RouteId, { title: string; subtitle: string }> = {
  home: { title: 'Home', subtitle: 'One photo — a storybook or an animated film starring your child' },
  herobook: { title: 'Superhero Storybook', subtitle: 'Your child as a real-looking superhero in a 12-page cinematic book' },
  heromovie: { title: 'Superhero Movie', subtitle: 'Your child as the hero of an animated movie with talking characters' },
  story: { title: 'Story Generator', subtitle: 'Chaptered read-aloud tales' },
  book: { title: 'Picture Book Studio', subtitle: 'Write, lock character consistency, illustrate & export PDF' },
  animation: { title: 'Video Studio', subtitle: 'Turn a photo into a real cinematic film — no book needed' },
  music: { title: 'Music Video Creator', subtitle: 'Original kids lyrics, melody synthesizer & visual scenes' },
  comic: { title: 'Comic Creator', subtitle: 'Visual multi-panel comic editor with speech bubbles & PDF' },
  library: { title: 'Storybook Library', subtitle: 'Browse and read shared picture books in fullscreen' },
  projects: { title: 'My Projects', subtitle: 'Search, filter, organize, and manage your local creations' },
  dashboard: { title: 'Creator Dashboard', subtitle: 'Project analytics, saved characters, and generation history' },
  settings: { title: 'Settings', subtitle: 'Themes, optional providers & backup export' },
  pricing: { title: 'Pricing — Free & Private', subtitle: 'Zero-cost creative studio + transparent optional keys' },
  admin: { title: 'Admin Workspace', subtitle: 'Browser profile summary, generation jobs & story templates' },
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeRoute,
    navigate,
    projects,
    characters,
    notifications,
    markAllNotificationsRead,
    user,
    setSignInModalOpen,
    signOutUser,
    settings,
    setTheme,
  } = useEkiddy();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const meta = ROUTE_META[activeRoute];

  useEffect(() => {
    setMobileDrawerOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [activeRoute]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setMobileDrawerOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleNavClick = (id: RouteId) => {
    navigate(id);
    setMobileDrawerOpen(false);
  };

  return (
    <div className="app-shell">
      {/* Mobile Backdrop */}
      <div
        className={`sidebar-backdrop ${mobileDrawerOpen ? 'open' : ''}`}
        onClick={() => setMobileDrawerOpen(false)}
        aria-hidden={!mobileDrawerOpen}
      />

      {/* Left Sidebar (Mobile Drawer / Tablet & Desktop Sticky Rail) */}
      <aside
        className={`app-sidebar no-print ${mobileDrawerOpen ? 'mobile-open' : ''} ${
          sidebarCollapsed ? 'collapsed' : ''
        }`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-header">
          <button
            type="button"
            className="brand-lockup"
            onClick={() => handleNavClick('home')}
            style={{ background: 'transparent', border: 0, padding: 0, textAlign: 'left' }}
            title="eKiddy Home"
          >
            <img src={SITE_IMAGES['logo-ekiddy']} alt="ekiddy" className="brand-logo" />
          </button>

          <button
            type="button"
            className="btn-icon desktop-collapse-btn"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{ width: 34, height: 34, minHeight: 34, borderRadius: 10 }}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>

          <button
            type="button"
            className="btn-icon mobile-close-trigger"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close navigation menu"
            style={{ width: 36, height: 36, minHeight: 36 }}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-scroll" aria-label="Studio destinations">
          {NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((item) => !isRouteHidden(item.id)) })).map((group) => (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              <div className="nav-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.id;
                  const countBadge =
                    item.id === 'projects' && projects.length > 0
                      ? String(projects.length)
                      : item.id === 'library'
                        ? String(projects.filter((p) => p.sharedToLibrary).length || '')
                        : item.badge;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`nav-item ${active ? 'active' : ''}`}
                      onClick={() => handleNavClick(item.id)}
                      aria-current={active ? 'page' : undefined}
                      title={sidebarCollapsed ? item.label : undefined}
                    >
                      <Icon className="nav-item-icon" size={20} />
                      <span className="nav-item-label">{item.label}</span>
                      {countBadge && <span className="nav-badge">{countBadge}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-free-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, fontSize: '0.84rem' }}>
              <Sparkles size={16} style={{ color: 'var(--color-primary)' }} />
              <span>Unlimited · Private</span>
            </div>
            <p style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>
              {projects.length} project{projects.length === 1 ? '' : 's'} · {characters.length} character
              {characters.length === 1 ? '' : 's'} saved in browser.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="app-main">
        <header className="app-topbar no-print">
          <div className="topbar-left">
            <button
              type="button"
              className="btn-icon mobile-menu-trigger"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div className="topbar-title-wrap">
              <h1 className="topbar-title">{meta.title}</h1>
              <p className="topbar-subtitle">{meta.subtitle}</p>
            </div>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="btn-icon"
              onClick={() => setTheme(settings.theme === 'dark' ? 'indigo-coral' : 'dark')}
              aria-label="Toggle color theme"
              title="Switch theme"
            >
              {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Notifications Popover */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn-icon"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      background: 'var(--color-secondary)',
                      border: '2px solid var(--color-surface)',
                    }}
                  />
                )}
              </button>

              {notifOpen && (
                <div
                  className="card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 'calc(100% + 0.5rem)',
                    width: 'min(88vw, 330px)',
                    zIndex: 60,
                    boxShadow: 'var(--shadow-lg)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                  }}
                >
                  <div className="section-header">
                    <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>Activity</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={markAllNotificationsRead}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: 260, overflowY: 'auto' }}>
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (n.route) navigate(n.route);
                          setNotifOpen(false);
                        }}
                        style={{
                          textAlign: 'left',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '0.55rem 0.7rem',
                          background: n.read ? 'transparent' : 'var(--color-primary-soft)',
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{n.title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>{n.message}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Popover */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                style={{
                  minHeight: 40,
                  padding: '0.25rem 0.45rem 0.25rem 0.3rem',
                  borderRadius: 'var(--radius-pill)',
                }}
                aria-label="Account profile menu"
              >
                <span
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    background: 'var(--gradient-brand)',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    flexShrink: 0,
                  }}
                >
                  {user.avatarInitial}
                </span>
                <span className="profile-name-label">
                  {user.signedIn ? user.name : 'Sign In'}
                </span>
              </button>

              {profileOpen && (
                <div
                  className="card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 'calc(100% + 0.5rem)',
                    width: 'min(86vw, 260px)',
                    zIndex: 60,
                    boxShadow: 'var(--shadow-lg)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{user.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>{user.email}</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ justifyContent: 'flex-start' }}
                      onClick={() => navigate('settings')}
                    >
                      <Settings size={15} />
                      Studio Settings
                    </button>
                    {user.signedIn ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ justifyContent: 'flex-start', color: 'var(--color-danger)' }}
                        onClick={signOutUser}
                      >
                        <LogOut size={15} />
                        Sign out
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ justifyContent: 'flex-start' }}
                        onClick={() => setSignInModalOpen(true)}
                      >
                        <LogIn size={15} />
                        Sign in
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <nav className="mobile-bottom-nav no-print" aria-label="Quick mobile navigation">
        {[
          { id: 'home' as RouteId, label: 'Home', icon: Home },
          { id: 'herobook' as RouteId, label: 'Hero Book', icon: Shield },
          { id: 'book' as RouteId, label: 'Storybook', icon: BookOpen },
          { id: 'animation' as RouteId, label: 'Video', icon: Film },
          { id: 'projects' as RouteId, label: 'Creations', icon: FolderKanban },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`bottom-nav-btn ${active ? 'active' : ''}`}
              onClick={() => handleNavClick(item.id)}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={`bottom-nav-btn ${mobileDrawerOpen ? 'active' : ''}`}
          onClick={() => setMobileDrawerOpen(true)}
        >
          <Menu size={19} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
};
