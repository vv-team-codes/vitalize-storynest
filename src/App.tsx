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
import { DreamJobStoryBookPage } from './pages/DreamJobStoryBookPage';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { MusicVideoPage } from './pages/MusicVideoPage';
import { PricingPage } from './pages/PricingPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StoryPage } from './pages/StoryPage';

const ActiveRouteView: React.FC = () => {
  const { activeRoute } = useEkiddy();

  switch (activeRoute) {
    case 'home':
      return <HomePage />;
    case 'story':
      return <StoryPage />;
    case 'book':
      return <BookStudioPage />;
    case 'dream-job':
      return <DreamJobStoryBookPage />;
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
