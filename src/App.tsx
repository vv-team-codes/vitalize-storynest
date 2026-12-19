import React from 'react';
import { ToastViewport } from './components/common/ToastViewport';
import { AppShell } from './components/layout/AppShell';
import { AuthModal } from './components/modals/AuthModal';
import { BookReaderModal } from './components/modals/BookReaderModal';
import { InstallAppModal } from './components/modals/InstallAppModal';
import { EkiddyProvider, useEkiddy } from './context/EkiddyContext';
import { AdminPage } from './pages/AdminPage';
import { AnimationStudioPage } from './pages/AnimationStudioPage';
import { BookStudioPage } from './pages/BookStudioPage';
import { ComicCreatorPage } from './pages/ComicCreatorPage';
import { DashboardPage } from './pages/DashboardPage';
import { HeroBookPage } from './pages/HeroBookPage';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { MusicVideoPage } from './pages/MusicVideoPage';
import { PricingPage } from './pages/PricingPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StoryPage } from './pages/StoryPage';
import { HeroMoviePage } from './pages/HeroMoviePage';

const ActiveRouteView: React.FC = () => {
  const { activeRoute, navigate, user } = useEkiddy();
  // Shareable link ekiddy.com/#/hero-book opens the Superhero Storybook
  // (after sign-in when login is required).
  React.useEffect(() => {
    if (window.location.hash === '#/hero-book' && activeRoute !== 'herobook' && user.signedIn) navigate('herobook');
    if (window.location.hash === '#/hero-movie' && activeRoute !== 'heromovie' && user.signedIn) navigate('heromovie');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.signedIn]);

  switch (activeRoute) {
    case 'home':
      return <HomePage />;
    case 'herobook':
      return <HeroBookPage />;
    case 'heromovie':
      return <HeroMoviePage />;
    case 'story':
      return <StoryPage />;
    case 'book':
      return <BookStudioPage />;
    case 'animation':
      return <AnimationStudioPage />;
    case 'music':
      return <MusicVideoPage />;
    case 'comic':
      return <ComicCreatorPage />;
    case 'library':
      return <LibraryPage />;
    case 'projects':
      return <ProjectsPage />;
    case 'dashboard':
      return <DashboardPage />;
    case 'settings':
      return <SettingsPage />;
    case 'pricing':
      return <PricingPage />;
    case 'admin':
      return <AdminPage />;
    default:
      return <HomePage />;
  }
};

export const App: React.FC = () => {
  return (
    <EkiddyProvider>
      <AppShell>
        <ActiveRouteView />
      </AppShell>
      <AuthModal />
      <InstallAppModal />
      <BookReaderModal />
      <ToastViewport />
    </EkiddyProvider>
  );
};

export default App;
