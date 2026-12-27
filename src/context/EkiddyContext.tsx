import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { DEFAULT_CHARACTER } from '../data/presets';
import { firebaseAuth, PRIVATE_LOGIN_DOMAIN } from '../lib/firebase';
import { hiddenRouteRedirect, isRouteHidden } from '../data/hiddenStudios';
import { LOGIN_REQUIRED } from '../data/siteConfig';
import { mergeProjects, normalizeOwner, projectStore, stampProjectOwner } from '../engines/projectStore';
import { pullProjectsFromCloud, pushProjectToCloud, removeProjectFromCloud } from '../engines/cloudSync';
import { listFilmJobs, stepFilmJob } from '../engines/filmJobApi';
import type {
  AppNotification,
  AppSettings,
  CharacterBible,
  EkiddyProject,
  GenerationJob,
  RouteId,
  ThemeMode,
  ToastItem,
  UserProfile,
} from '../types/ekiddy';

const STORAGE_KEY = 'ekiddy_studio_state_v1';

export interface StudioTemplateSeed {
  route: RouteId;
  idea: string;
  genre?: EkiddyProject['genre'];
  heroId?: string;
  /** One-shot start from the home page: the child's photo (already cleaned up and read). */
  photo?: { name: string; dataUrl: string };
  photoNotes?: import('../engines/storyBrain').PictureDescription | null;
  ageGroup?: EkiddyProject['ageGroup'];
  /** Animation length in seconds (30, 60 or 90). */
  durationSec?: number;
  /** Hero style picked on the home page (see data/heroStories.ts). */
  heroStyleId?: string;
  /** Career storybook template picked on the home page (see data/careerTemplates.ts). */
  careerId?: string;
  /** Use that hero's hand-written story (no idea was typed). */
  presetStory?: boolean;
  /** The child's first name, used in the story and the end title. */
  childName?: string;
  /** Make the book / film straight away, no more steps. */
  autoStart?: boolean;
}

interface PersistedState {
  projects: EkiddyProject[];
  characters: CharacterBible[];
  jobs: GenerationJob[];
  notifications: AppNotification[];
  user: UserProfile;
  settings: AppSettings;
}

const DEFAULT_STATE: PersistedState = {
  projects: [],
  characters: [DEFAULT_CHARACTER],
  jobs: [],
  notifications: [
    {
      id: 'notif-welcome',
      title: 'Welcome to eKiddy Studio',
      message: 'All creative studios run privately in your browser — unlimited and free.',
      time: 'Just now',
      read: false,
      route: 'book',
    },
  ],
  user: {
    signedIn: false,
    name: 'Guest Creator',
    email: 'Not signed in',
    avatarInitial: 'G',
    provider: 'local',
  },
  settings: {
    theme: 'indigo-coral',
    reducedMotion: false,
    autoSave: true,
    provider: {
      mode: 'built-in',
      externalProviderName: '',
      externalEndpoint: '',
      externalApiKey: '',
      externalModel: '',
    },
  },
};

// Projects saved by the old global-localStorage build, captured before
// the provider's persistence effect rewrites the state blob. They are
// migrated into the per-username IndexedDB store on first sign-in.
const LEGACY_PROJECTS: EkiddyProject[] = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<PersistedState>) : null;
    return Array.isArray(parsed?.projects)
      ? parsed.projects.filter((pr) => pr && pr.id !== 'sample-book-lantern' && pr.id !== 'sample-book-pip')
      : [];
  } catch {
    return [];
  }
})();

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    // One-time cleanup (3 Dec 2026): only the four heroes are named
    // on the site now. Drop the old seeded sample books/characters
    // from saved state (they re-seed in hero form); projects and
    // characters the user made themselves are untouched.
    const OLD_CHARACTER_IDS = new Set([
      'char-luna', 'sample-max', 'sample-lily', 'sample-pip',
      'sample-luna', 'sample-zara', 'sample-milo',
    ]);
    const keptCharacters = Array.isArray(parsed.characters)
      ? parsed.characters.filter((c) => c && !OLD_CHARACTER_IDS.has(c.id))
      : [];
    return {
      // Loaded per logged-in username from IndexedDB (see below);
      // legacy localStorage projects migrate on first sign-in.
      projects: [],
      characters: keptCharacters.length > 0 ? keptCharacters : DEFAULT_STATE.characters,
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : DEFAULT_STATE.jobs,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : DEFAULT_STATE.notifications,
      // Only the private password sign-in survives a reload. Any stored
      // signed-in state from another path is treated as signed out.
      user:
        parsed.user && parsed.user.provider === 'password' && parsed.user.signedIn
          ? { ...DEFAULT_STATE.user, ...parsed.user }
          : DEFAULT_STATE.user,
      settings: parsed.settings
        ? {
            ...DEFAULT_STATE.settings,
            ...parsed.settings,
            provider: { ...DEFAULT_STATE.settings.provider, ...parsed.settings.provider },
          }
        : DEFAULT_STATE.settings,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface EkiddyContextValue extends PersistedState {
  activeRoute: RouteId;
  navigate: (route: RouteId, seed?: StudioTemplateSeed | null) => void;
  templateSeed: StudioTemplateSeed | null;
  clearTemplateSeed: () => void;
  editingProjectId: string | null;
  openProjectInStudio: (project: EkiddyProject) => void;
  saveProject: (project: EkiddyProject) => void;
  deleteProject: (id: string) => void;
  duplicateProject: (id: string) => void;
  toggleShareToLibrary: (id: string) => void;
  saveCharacter: (char: CharacterBible) => void;
  logGenerationJob: (job: Omit<GenerationJob, 'id' | 'createdAt'>) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  setTheme: (theme: ThemeMode) => void;
  signInWithPassword: (username: string, password: string) => Promise<void>;
  signOutUser: () => void;
  signInModalOpen: boolean;
  setSignInModalOpen: (open: boolean) => void;
  installModalOpen: boolean;
  setInstallModalOpen: (open: boolean) => void;
  readerProject: EkiddyProject | null;
  setReaderProject: (project: EkiddyProject | null) => void;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  exportAllData: () => string;
  importAllData: (jsonText: string) => boolean;
  deleteAllLocalData: () => void;
}

const EkiddyContext = createContext<EkiddyContextValue | null>(null);

export const EkiddyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeRoute, setActiveRoute] = useState<RouteId>('home');
  const [templateSeed, setTemplateSeed] = useState<StudioTemplateSeed | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [signInModalOpen, setSignInModalOpen] = useState(LOGIN_REQUIRED);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [readerProject, setReaderProject] = useState<EkiddyProject | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      // Projects live in IndexedDB per username; keeping image data
      // URLs out of localStorage avoids silent quota save failures.
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, projects: [] }));
    } catch {
      // Ignore quota warnings gracefully
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
  }, [state.settings.theme]);

  // My Creations: load only the logged-in username's projects from
  // IndexedDB; migrate any legacy global-localStorage projects to
  // that username once. Signed out shows nothing.
  const currentUsername = state.user.signedIn ? normalizeOwner(state.user.name) : '';
  useEffect(() => {
    let cancelled = false;
    if (!currentUsername) {
      setState((prev) => (prev.projects.length ? { ...prev, projects: [] } : prev));
      return;
    }
    void (async () => {
      let migrated: EkiddyProject[] = [];
      try {
        if (LEGACY_PROJECTS.length > 0 && !localStorage.getItem('ekiddy_projects_migrated_v1')) {
          migrated = LEGACY_PROJECTS.map((pr) => stampProjectOwner(pr, currentUsername));
          for (const pr of migrated) await projectStore.save(currentUsername, pr);
          localStorage.setItem('ekiddy_projects_migrated_v1', currentUsername);
        }
      } catch {
        // Migration is best-effort; listing below still runs.
      }
      const saved = await projectStore.list(currentUsername).catch(() => [] as EkiddyProject[]);
      if (!cancelled) {
        setState((prev) => ({ ...prev, projects: mergeProjects(saved, migrated) }));
      }
      // Cloud library: pull this account's creations from Firebase
      // Storage so a login on any browser/device sees the same
      // library, then mirror local-only creations up. Best-effort —
      // any failure leaves the local library untouched.
      try {
        const local = mergeProjects(saved, migrated);
        const remote = await pullProjectsFromCloud(local);
        if (remote.length) {
          const localById = new Map(local.map((p) => [p.id, p]));
          const merged = mergeProjects(
            local,
            remote.filter((rp) => {
              const lp = localById.get(rp.id);
              return !lp || new Date(rp.updatedAt).getTime() > new Date(lp.updatedAt).getTime();
            }),
          );
          for (const p of merged) await projectStore.save(currentUsername, p).catch(() => undefined);
          if (!cancelled) setState((prev) => ({ ...prev, projects: merged }));
        }
        for (const p of local) void pushProjectToCloud(p);
      } catch {
        // Cloud sync is best-effort; local storage remains the fallback.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUsername]);

  // Background film jobs: while any tab of the site is open, advance
  // the signed-in user's queued/working jobs one step every 30 s
  // (best-effort and silent). A scheduled driver also steps jobs when
  // no tab is open; the finished assets are joined from My Creations.
  const filmJobUsername = state.user.signedIn ? state.user.name : '';
  useEffect(() => {
    if (!filmJobUsername) return;
    let stopped = false;
    const tick = async () => {
      try {
        const jobs = await listFilmJobs(filmJobUsername);
        for (const j of jobs) {
          if (stopped) return;
          if (j.status === 'queued' || j.status === 'working') {
            await stepFilmJob(j.id, filmJobUsername).catch(() => null);
          }
        }
      } catch {
        // Background stepping is best-effort; failures stay silent.
      }
    };
    const first = window.setTimeout(() => { void tick(); }, 5000);
    const iv = window.setInterval(() => { void tick(); }, 30000);
    return () => {
      stopped = true;
      window.clearTimeout(first);
      window.clearInterval(iv);
    };
  }, [filmJobUsername]);

  // Private username/password sign-in (Firebase Auth). Only the single
  // owner account is accepted; any other Firebase session, including an
  // old Google session, is signed out immediately.
  useEffect(() => {
    // Login switched off (data/siteConfig.ts): everyone gets in.
    if (!LOGIN_REQUIRED) {
      setSignInModalOpen(false);
      setState((prev) => ({
        ...prev,
        user: {
          signedIn: true,
          name: 'Creator',
          email: 'Open access',
          avatarInitial: 'C',
          provider: 'local',
        },
      }));
      return;
    }
    const unsub = onAuthStateChanged(firebaseAuth, (fbUser) => {
      const privateEmail = fbUser?.email?.toLowerCase() || '';
      const isPrivateOwner =
        privateEmail.endsWith(`@${PRIVATE_LOGIN_DOMAIN}`) &&
        fbUser?.providerData.some((provider) => provider.providerId === 'password');

      if (fbUser && isPrivateOwner) {
        const username = privateEmail.slice(0, -(`@${PRIVATE_LOGIN_DOMAIN}`.length));
        setSignInModalOpen(false);
        setState((prev) => ({
          ...prev,
          user: {
            signedIn: true,
            name: username,
            email: 'Private account',
            avatarInitial: username.charAt(0).toUpperCase() || 'E',
            provider: 'password',
          },
        }));
        return;
      }

      if (fbUser) {
        signOut(firebaseAuth).catch(() => {
          // The local signed-out state below still applies.
        });
      }
      setSignInModalOpen(true);
      setState((prev) =>
        prev.user.signedIn
          ? {
              ...prev,
              user: {
                signedIn: false,
                name: 'Guest Creator',
                email: 'Not signed in',
                avatarInitial: 'G',
                provider: 'local',
              },
            }
          : prev
      );
    });
    return unsub;
  }, []);

  const pushToast = (toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const navigate = (requested: RouteId, seed?: StudioTemplateSeed | null) => {
    // Hidden studios (see data/hiddenStudios.ts) open the Picture Book instead.
    const route: RouteId = isRouteHidden(requested) ? hiddenRouteRedirect(requested) : requested;
    // Studios need the private sign-in; the welcome page stays open.
    if (route !== 'home' && route !== 'pricing' && !state.user.signedIn) {
      setSignInModalOpen(true);
      return;
    }
    if (seed) {
      setTemplateSeed(seed);
      setEditingProjectId(null);
    }
    setActiveRoute(route);
    // Superhero Storybook has a shareable link: ekiddy.com/#/hero-book
    if (typeof window !== 'undefined') {
      const wantHash = route === 'herobook' ? '#/hero-book' : route === 'heromovie' ? '#/hero-movie' : '';
      if (window.location.hash !== wantHash) window.history.replaceState(null, '', window.location.pathname + window.location.search + wantHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearTemplateSeed = () => setTemplateSeed(null);

  const openProjectInStudio = (project: EkiddyProject) => {
    // Same sign-in gate as navigate(): studios need a real sign-in.
    if (!state.user.signedIn) {
      setSignInModalOpen(true);
      return;
    }
    setEditingProjectId(project.id);
    setTemplateSeed(null);
    if (project.heroMovie) {
      setActiveRoute('heromovie');
      window.history.replaceState(null, '', window.location.pathname + window.location.search + '#/hero-movie');
    } else if (project.heroTheme) {
      setActiveRoute('herobook');
      window.history.replaceState(null, '', window.location.pathname + window.location.search + '#/hero-book');
    } else {
      setActiveRoute(project.type);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveProject = (rawProject: EkiddyProject) => {
    const owner = currentUsername || normalizeOwner(rawProject.ownerUsername);
    const project = stampProjectOwner(rawProject, owner);
    void projectStore.save(owner, project).catch(() => {
      pushToast({ type: 'error', title: 'Could not save to My Creations', description: 'Browser storage is full or unavailable.' });
    });
    void pushProjectToCloud(project);
    setState((prev) => {
      const exists = prev.projects.some((p) => p.id === project.id);
      const updated = exists
        ? prev.projects.map((p) => (p.id === project.id ? project : p))
        : [project, ...prev.projects];
      const notif: AppNotification = {
        id: `notif-${Date.now()}`,
        title: exists ? 'Project updated' : 'Project saved',
        message: `"${project.title}" was saved to My Creations.`,
        time: 'Just now',
        read: false,
        route: 'projects',
      };
      return {
        ...prev,
        projects: updated,
        notifications: [notif, ...prev.notifications].slice(0, 12),
      };
    });
  };

  const deleteProject = (id: string) => {
    void projectStore.remove(id).catch(() => undefined);
    void removeProjectFromCloud(id);
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
    if (editingProjectId === id) setEditingProjectId(null);
    pushToast({ type: 'info', title: 'Project removed', description: 'Removed from My Creations.' });
  };

  const duplicateProject = (id: string) => {
    setState((prev) => {
      const target = prev.projects.find((p) => p.id === id);
      if (!target) return prev;
      const now = new Date().toISOString();
      const copy: EkiddyProject = {
        ...target,
        id: `${target.type}-${Date.now()}`,
        title: `${target.title} (Copy)`,
        sharedToLibrary: false,
        createdAt: now,
        updatedAt: now,
      };
      void projectStore.save(currentUsername || normalizeOwner(copy.ownerUsername), copy).catch(() => undefined);
      return { ...prev, projects: [copy, ...prev.projects] };
    });
    pushToast({ type: 'success', title: 'Project duplicated' });
  };

  const toggleShareToLibrary = (id: string) => {
    setState((prev) => {
      const projects = prev.projects.map((p) =>
        p.id === id ? { ...p, sharedToLibrary: !p.sharedToLibrary, updatedAt: new Date().toISOString() } : p
      );
      const changed = projects.find((p) => p.id === id);
      if (changed) {
        void projectStore.save(currentUsername || normalizeOwner(changed.ownerUsername), changed).catch(() => undefined);
      }
      return { ...prev, projects };
    });
    pushToast({ type: 'success', title: 'Library visibility updated' });
  };

  const saveCharacter = (char: CharacterBible) => {
    setState((prev) => {
      const exists = prev.characters.some((c) => c.id === char.id);
      const updated = exists
        ? prev.characters.map((c) => (c.id === char.id ? char : c))
        : [char, ...prev.characters];
      return { ...prev, characters: updated };
    });
    pushToast({ type: 'success', title: 'Character saved', description: `${char.name} added to Character Bible.` });
  };

  const logGenerationJob = (job: Omit<GenerationJob, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      jobs: [
        {
          ...job,
          id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.jobs,
      ].slice(0, 40),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const updateSettings = (partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
        provider: partial.provider ? { ...prev.settings.provider, ...partial.provider } : prev.settings.provider,
      },
    }));
  };

  const setTheme = (theme: ThemeMode) => {
    updateSettings({ theme });
  };

  const signInWithPassword = async (username: string, password: string) => {
    const normalizedUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9._-]{1,31}$/.test(normalizedUsername)) {
      throw new Error('Invalid username or password.');
    }
    try {
      await signInWithEmailAndPassword(
        firebaseAuth,
        `${normalizedUsername}@${PRIVATE_LOGIN_DOMAIN}`,
        password
      );
    } catch {
      throw new Error('Invalid username or password.');
    }
    setSignInModalOpen(false);
    pushToast({ type: 'success', title: 'Signed in privately' });
  };

  const signOutUser = () => {
    if (!LOGIN_REQUIRED) return; // nothing to sign out of while login is off
    signOut(firebaseAuth).catch(() => {
      // Local sign-out still applies even if the server call fails.
    });
    setState((prev) => ({
      ...prev,
      projects: [],
      user: {
        signedIn: false,
        name: 'Guest Creator',
        email: 'Not signed in',
        avatarInitial: 'G',
        provider: 'local',
      },
    }));
    setSignInModalOpen(true);
    pushToast({ type: 'info', title: 'Signed out', description: 'Your creations stay saved under your username in this browser.' });
  };

  const exportAllData = () => JSON.stringify(state, null, 2);

  const importAllData = (jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<PersistedState>;
      if (!parsed || typeof parsed !== 'object') return false;
      const imported = Array.isArray(parsed.projects)
        ? parsed.projects.map((pr) => stampProjectOwner(pr, currentUsername || normalizeOwner(pr.ownerUsername)))
        : null;
      if (imported) {
        for (const pr of imported) {
          void projectStore.save(normalizeOwner(pr.ownerUsername), pr).catch(() => undefined);
        }
      }
      setState((prev) => ({
        ...prev,
        projects: imported ? mergeProjects(prev.projects, imported) : prev.projects,
        characters: Array.isArray(parsed.characters) ? parsed.characters : prev.characters,
        jobs: Array.isArray(parsed.jobs) ? parsed.jobs : prev.jobs,
        settings: parsed.settings ? { ...prev.settings, ...parsed.settings } : prev.settings,
      }));
      pushToast({ type: 'success', title: 'Backup imported successfully' });
      return true;
    } catch {
      pushToast({ type: 'error', title: 'Invalid backup JSON file' });
      return false;
    }
  };

  const deleteAllLocalData = () => {
    if (currentUsername) void projectStore.clear(currentUsername).catch(() => undefined);
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    setEditingProjectId(null);
    pushToast({ type: 'warning', title: 'Local data cleared', description: 'Reset to fresh workspace.' });
  };

  return (
    <EkiddyContext.Provider
      value={{
        ...state,
        activeRoute,
        navigate,
        templateSeed,
        clearTemplateSeed,
        editingProjectId,
        openProjectInStudio,
        saveProject,
        deleteProject,
        duplicateProject,
        toggleShareToLibrary,
        saveCharacter,
        logGenerationJob,
        markAllNotificationsRead,
        updateSettings,
        setTheme,
        signInWithPassword,
        signOutUser,
        signInModalOpen,
        setSignInModalOpen,
        installModalOpen,
        setInstallModalOpen,
        readerProject,
        setReaderProject,
        toasts,
        pushToast,
        dismissToast,
        exportAllData,
        importAllData,
        deleteAllLocalData,
      }}
    >
      {children}
    </EkiddyContext.Provider>
  );
};

export function useEkiddy(): EkiddyContextValue {
  const ctx = useContext(EkiddyContext);
  if (!ctx) throw new Error('useEkiddy must be used within EkiddyProvider');
  return ctx;
}
