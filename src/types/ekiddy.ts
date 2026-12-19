import type { StoryboardPanel } from '../data/storyboardFlow';

export type RouteId =
  | 'home'
  | 'herobook'
  | 'heromovie'
  | 'story'
  | 'book'
  | 'animation'
  | 'music'
  | 'comic'
  | 'library'
  | 'projects'
  | 'dashboard'
  | 'settings'
  | 'admin'
  | 'pricing';

export type ProjectType = 'story' | 'book' | 'animation' | 'music' | 'comic';
export type ProjectStatus = 'draft' | 'completed';
export type ThemeMode = 'indigo-coral' | 'light' | 'dark';

export type AgeGroup = '0-3' | '4-6' | '5-7' | '7-9' | '9-12';
export type StoryGenre =
  | 'Fairy Tale'
  | 'Adventure'
  | 'Bedtime'
  | 'Educational'
  | 'Fantasy'
  | 'Funny'
  | 'Moral Story'
  | 'Friendship'
  | 'Family'
  | 'Animals';

export type ArtStyle =
  | 'Realistic (like the photo)'
  | 'Storybook Illustration'
  | '3D Cartoon'
  | 'Pixar-inspired 3D'
  | 'Watercolor'
  | 'Disney-inspired Fairy Tale'
  | 'Anime'
  | 'Clay Animation'
  | 'Paper Cut'
  | 'Hand Drawn'
  | 'Digital Painting';

export type BookLayout = 'top' | 'bottom' | 'left' | 'right';
export type BookBackground = 'cream' | 'white' | 'sky' | 'lavender' | 'mint';
export type BookFont =
  | 'Georgia, serif'
  | 'Verdana, sans-serif'
  | "'Nunito', 'Comic Sans MS', cursive"
  | "'Trebuchet MS', sans-serif";

export type AnimationMotion =
  | 'Talk & smile'
  | 'Wave hello'
  | 'Walk'
  | 'Run'
  | 'Dance'
  | 'Jump for joy';

export type AspectRatio = '9:16' | '16:9' | '1:1';
export type VideoQuality = '720p' | '1080p';
export type ComicLayout = '2-col' | '3-col' | '1-col' | 'hero-grid';

export interface CharacterBible {
  id: string;
  name: string;
  kind: string;
  face: string;
  hair: string;
  outfit: string;
  colors: string;
  accessories: string;
  expression: string;
  imageDataUrl?: string;
}

export interface BookPageItem {
  id: string;
  pageNumber: number;
  title: string;
  text: string;
  illustrationPrompt: string;
  illustrationSvgDataUrl?: string;
  seed: number;
  // Per-scene prompts from the story service, when present: the
  // picture service uses illustrationPrompt, the video service uses
  // videoPrompt, and dialogue is the line spoken aloud on this page.
  videoPrompt?: string;
  dialogue?: string;
}

export interface StoryChapter {
  id: string;
  number: number;
  title: string;
  text: string;
}

export interface AnimationScene {
  id: string;
  index: number;
  title: string;
  dialogue: string;
  narration: string;
  visualPrompt: string;
  durationSec: number;
  motion: AnimationMotion;
  seed: number;
}

export interface MusicScene {
  id: string;
  section: string;
  lyrics: string;
  visualCue: string;
  seed: number;
}

export interface ComicPanel {
  id: string;
  index: number;
  caption: string;
  dialogue: string;
  speaker: string;
  sfx: string;
  scenePrompt: string;
  seed: number;
}

export interface EkiddyProject {
  id: string;
  /** Private username this creation belongs to (My Creations). */
  ownerUsername?: string;
  /** Dream Job Story Book metadata, for reopening/downloading. */
  dreamJob?: {
    jobId: string;
    jobTitle: string;
    childName: string;
    gender: 'boy' | 'girl';
    /** Own generated cover pictures (absent in legacy books). */
    coverImageDataUrl?: string;
    backCoverImageDataUrl?: string;
    /** Typed story pages 5-15 (absent in legacy 10-page books). */
    storyPages?: number;
    /** Chosen job-path option id (absent in legacy books). */
    pathId?: string;
    /** User-typed path idea when pathId is 'custom'. */
    pathIdea?: string;
    /** Storybook engine version that made the saved pictures. */
    engineVersion?: string;
    /** Persistent character profile (photo stays primary reference). */
    characterProfile?: unknown;
    /** Story Bible the pictures were generated from. */
    storyBible?: unknown;
    /** Storyboard sheet + panels (resume Ultra HD / free re-download). */
    storyboardSheets?: string[];
    storyboardPanels?: StoryboardPanel[];
    /** Ultra HD per-panel pictures, cover + chapters + back. */
    ultraHdImages?: (string | null)[];
  };
  superhero?: {
    heroId: string;
    heroName: string;
    universe: 'Marvel' | 'DC' | 'Hybrid';
    childName: string;
    gender: 'boy' | 'girl';
    // Character-specific power-origin id (legacy generic ids may
    // appear in old saved books and fall back per hero).
    powerPath: string;
    /** User-typed power idea when powerPath is 'custom'. */
    powerIdea?: string;
    /** Typed story pages (5-15); front + back covers add 2. */
    storyPages?: number;
    /** Own generated cover pictures (absent in legacy books). */
    coverImageDataUrl?: string;
    backCoverImageDataUrl?: string;
    /** Legacy: typed total book pages in old saved books. */
    totalPages?: number;
    /** Storybook engine version that made the saved pictures. */
    engineVersion?: string;
    characterProfile?: unknown;
    storyBible?: unknown;
    /** Storyboard sheet previews from earlier grid books (kept). */
    storyboardSheets?: string[];
    /** Vision-matched story headings/paragraphs (earlier books). */
    customChapters?: { heading: string; text: string }[];
    customBackBlurb?: string;
    storyboardPanels?: StoryboardPanel[];
    /** Ultra HD per-panel pictures, cover + chapters + back. */
    ultraHdImages?: (string | null)[];
  };
  /** Superhero Storybook (themed, 12 pages): story + finished pictures. */
  heroTheme?: import('../engines/heroThemeProject').HeroThemeSave;
  /** Superhero animated movie (story + scene pictures, so a stopped movie can be finished). */
  heroMovie?: import('../engines/heroThemeProject').HeroThemeSave & { voice?: string; sound?: boolean };
  /** Finished animated film (kept in My Creations to watch/download again). */
  film?: { video: Blob; extension: string; srt?: string; madeAt: string };
  type: ProjectType;
  title: string;
  idea: string;
  status: ProjectStatus;
  sharedToLibrary: boolean;
  createdAt: string;
  updatedAt: string;
  ageGroup?: AgeGroup;
  genre?: StoryGenre;
  language?: string;
  heroName?: string;
  // Template/theme the user picked (stored in the project).
  template?: string;
  // Spoken/typed description of the characters the user wants.
  characterDescription?: string;
  artStyle?: ArtStyle;
  characterId?: string;
  // Story-specific
  chapters?: StoryChapter[];
  storyPictureDataUrl?: string;
  // Book-specific
  pages?: BookPageItem[];
  bookLayout?: BookLayout;
  bookBg?: BookBackground;
  bookFont?: BookFont;
  // Animation-specific
  scenes?: AnimationScene[];
  aspectRatio?: AspectRatio;
  quality?: VideoQuality;
  characterUploadDataUrl?: string;
  sampleCharacterId?: string;
  motion?: AnimationMotion;
  // Music-specific
  musicGenre?: string;
  musicScenes?: MusicScene[];
  // Comic-specific
  comicLayout?: ComicLayout;
  comicPanels?: ComicPanel[];
}

export interface GenerationJob {
  id: string;
  type: ProjectType;
  title: string;
  provider: string;
  status: 'completed' | 'rendering' | 'failed';
  createdAt: string;
  summary: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  route?: RouteId;
}

export interface UserProfile {
  signedIn: boolean;
  name: string;
  email: string;
  avatarInitial: string;
  provider: 'password' | 'local';
}

export interface ProviderConfig {
  mode: 'built-in' | 'hybrid';
  externalProviderName: string;
  externalEndpoint: string;
  externalApiKey: string;
  externalModel: string;
}

export interface AppSettings {
  theme: ThemeMode;
  reducedMotion: boolean;
  autoSave: boolean;
  provider: ProviderConfig;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}
