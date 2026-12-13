import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Dice5,
  Download,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Mic,
  Palette,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { GenerationSkeleton } from '../components/common/GenerationSkeleton';
import {
  BrandedPageFallback,
  ImageNotReady,
  ImageProcessing,
  imageStageForPct,
  isBuiltInIllustration,
} from '../components/common/ImageProcessing';
import { HeroPicker } from '../components/common/HeroPicker';
import { PictureIdeaDropZone } from '../components/common/PictureIdeaDropZone';
import { useEkiddy } from '../context/EkiddyContext';
import {
  AGE_GROUPS,
  ART_STYLES,
  BOOK_BG_OPTIONS,
  BOOK_FONT_OPTIONS,
  BOOK_LANGUAGES,
  BOOK_LAYOUT_OPTIONS,
  HERO_CHARACTERS,
  STORY_GENRES,
  SUGGESTED_IDEAS,
  pickRandomIdea,
  type HeroCharacter,
} from '../data/presets';
import { generateIllustrationSvg } from '../engines/illustrationEngine';
import {
  downscaleDataUrl,
  realImageErrorText,
  peekFinishedImage,
  submitRealImage,
  waitForRealImage,
} from '../engines/realImage';
import { downloadSvgAsPng, downloadTextFile } from '../engines/mediaEngine';
import {
  NARRATION_FALLBACK_NOTE,
  playNarration,
  playNarrationSequence,
  stopNarration,
} from '../engines/narration';
import { generatePictureBookPages } from '../engines/storyEngine';
import { characterBibleLine, fetchRemoteStory, pageTitleFromText } from '../engines/storyBrain';
import type { PictureDescription } from '../engines/storyBrain';
import { buildPagePrompt, nameFromBible, REALISTIC_STYLE } from '../engines/likenessPrompt';
import { HERO_COSTUME, superheroIdea } from '../engines/superhero';
import { fillHeroText, findHeroStyle, type HeroStyle } from '../data/heroStories';
import { fillCareerText, findCareer, type CareerTemplate } from '../data/careerTemplates';
import { submitVideoClip, videoServiceErrorText, waitForVideoClip } from '../engines/videoService';
import { useVoiceInput } from '../engines/voiceInput';
import type {
  AgeGroup,
  ArtStyle,
  BookBackground,
  BookFont,
  BookLayout,
  BookPageItem,
  CharacterBible,
  EkiddyProject,
  StoryGenre,
} from '../types/ekiddy';

type StudioTab = 'story' | 'characters' | 'illustrate' | 'design';

export const BookStudioPage: React.FC = () => {
  const {
    projects,
    characters,
    editingProjectId,
    templateSeed,
    clearTemplateSeed,
    saveProject,
    saveCharacter,
    logGenerationJob,
    setReaderProject,
    pushToast,
    settings,
  } = useEkiddy();

  const [projectId, setProjectId] = useState<string>(() => `book-${Date.now()}`);
  const [title, setTitle] = useState('Batman and the Starlight Lantern');
  const [idea, setIdea] = useState(SUGGESTED_IDEAS[0]);
  const [manuscript, setManuscript] = useState('');
  // Speak the idea: the mic fills this field with the spoken words,
  // exactly like typed text. Hidden entirely when the browser has
  // no speech recognition.
  const voiceIdea = useVoiceInput((spoken) => {
    setIdea((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
  });
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('4-6');
  const [genre, setGenre] = useState<StoryGenre>('Fairy Tale');
  const [language, setLanguage] = useState('English');
  const [pagesCount, setPagesCount] = useState(6);
  const [artStyle, setArtStyle] = useState<ArtStyle>('Storybook Illustration');
  const [heroName, setHeroName] = useState('Batman');
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);

  const [pages, setPages] = useState<BookPageItem[]>([]);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<StudioTab>('story');
  const [bookLayout, setBookLayout] = useState<BookLayout>('top');
  const [bookBg, setBookBg] = useState<BookBackground>('cream');
  const [bookFont, setBookFont] = useState<BookFont>('Georgia, serif');
  const [sharedToLibrary, setSharedToLibrary] = useState(false);

  const [selectedCharId, setSelectedCharId] = useState<string>(characters[0]?.id || 'hero-superman');
  const [charDraft, setCharDraft] = useState<CharacterBible>(
    characters[0] || {
      id: 'hero-batman',
      name: 'Batman',
      kind: 'Night-time detective superhero',
      face: 'calm, determined eyes under a pointed-ear cowl',
      hair: 'covered by a dark cowl',
      outfit: 'dark grey and black superhero suit with a flowing cape and yellow belt',
      colors: 'dark grey, black, yellow',
      accessories: 'utility belt and flowing cape',
      expression: 'calm, clever',
    }
  );

  const [generating, setGenerating] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Per-page picture jobs: a page shows Processing (staged %) until
  // its real picture — or, when the service cannot make one, its
  // built-in illustration — is actually ready. No placeholder
  // picture is shown before that.
  type PageImageJob = {
    phase: 'queued' | 'sending' | 'drawing' | 'finishing';
    pct: number;
    error?: string | null;
  };
  const [imageJobs, setImageJobs] = useState<Record<string, PageImageJob>>({});
  // Staged progress for the story-writing phase (0-90, estimate).
  const [genProgress, setGenProgress] = useState<number | null>(null);

  // Drag-and-drop picture idea: the user's own picture becomes the
  // first page. The story service reads the picture when it can and
  // describes it — the story and the pictures then follow the
  // dropped character and style. When it cannot read the picture,
  // the picture is used as inspiration as-is.
  const [ideaImage, setIdeaImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [ideaImageStatus, setIdeaImageStatus] = useState<'idle' | 'reading' | 'ready' | 'fallback'>('idle');
  const [pictureNotes, setPictureNotes] = useState<PictureDescription | null>(null);
  // Set by a one-shot start from the home page: make the book as soon
  // as the photo and idea are in place.
  const [autoGenerate, setAutoGenerate] = useState(false);
  // Hero picked on the home page, and whether to use its own story.
  const [heroStyle, setHeroStyle] = useState<HeroStyle | undefined>(undefined);
  const [usePresetStory, setUsePresetStory] = useState(false);
  // Career storybook template (Doctor, Police, Armed Forces, Teacher,
  // Fashion Designer) picked on the home page.
  const [career, setCareer] = useState<CareerTemplate | undefined>(undefined);

  // Sample video from the dropped picture: the story service
  // describes the picture and writes the clip prompt, then the
  // video service makes one short clip with the picture as the
  // first frame. Any failure shows an honest note and keeps the
  // picture — generation never breaks.
  const [sampleVideoStatus, setSampleVideoStatus] = useState<'idle' | 'working' | 'ready' | 'error'>('idle');
  const [sampleVideoUrl, setSampleVideoUrl] = useState<string | null>(null);
  const [sampleVideoPct, setSampleVideoPct] = useState(0);
  const [sampleVideoNote, setSampleVideoNote] = useState<string | null>(null);
  const sampleVideoCancelRef = useRef(false);
  const sampleVideoRunRef = useRef(0);

  // Real pictures: after a book is generated with built-in
  // illustrations, each page is upgraded to a real picture from the
  // image service in the background. Any page the service cannot
  // make keeps its built-in illustration.
  const [realImageStatus, setRealImageStatus] = useState<'idle' | 'loading' | 'done' | 'unavailable'>('idle');
  const realImageRunRef = useRef(0);
  const pagesRef = useRef<BookPageItem[]>([]);
  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  // Read-aloud: premium narration per page (narrator voice) or the
  // whole book in order. Falls back to the browser voice when the
  // narration service is unavailable, with an honest note.
  const [narratingPage, setNarratingPage] = useState<number | null>(null);
  const [narratingAll, setNarratingAll] = useState(false);
  const [narrationNote, setNarrationNote] = useState<string | null>(null);
  const narratingAllRef = useRef(false);

  useEffect(() => () => stopNarration(), []);

  // Staged progress ticker for per-page pictures: the % is an
  // estimate that climbs on a timer toward a cap for its phase and
  // only hits 100% when the picture is actually ready.
  useEffect(() => {
    const t = window.setInterval(() => {
      setImageJobs((prev) => {
        const ids = Object.keys(prev);
        if (ids.length === 0) return prev;
        let changed = false;
        const next: Record<string, PageImageJob> = { ...prev };
        for (const id of ids) {
          const job = prev[id];
          if (job.error || job.phase === 'finishing') continue;
          const cap = job.phase === 'queued' ? 10 : job.phase === 'sending' ? 25 : 80;
          if (job.pct < cap) {
            next[id] = { ...job, pct: Math.min(cap, job.pct + 1) };
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 300);
    return () => window.clearInterval(t);
  }, []);

  // Story-writing progress while the book generates (staged estimate,
  // capped at 90 until the pages land).
  useEffect(() => {
    if (!generating) {
      setGenProgress(null);
      return;
    }
    setGenProgress(0);
    const t = window.setInterval(() => {
      setGenProgress((prev) => (prev === null ? null : Math.min(90, prev + 2)));
    }, 250);
    return () => window.clearInterval(t);
  }, [generating]);

  useEffect(() => {
    if (editingProjectId) {
      const found = projects.find((p) => p.id === editingProjectId && p.type === 'book');
      if (found) {
        setProjectId(found.id);
        setTitle(found.title);
        setIdea(found.idea);
        if (found.ageGroup) setAgeGroup(found.ageGroup);
        if (found.genre) setGenre(found.genre);
        if (found.language) setLanguage(found.language);
        if (found.artStyle) setArtStyle(found.artStyle);
        if (found.heroName) setHeroName(found.heroName);
        if (found.bookLayout) setBookLayout(found.bookLayout);
        if (found.bookBg) setBookBg(found.bookBg);
        if (found.bookFont) setBookFont(found.bookFont);
        setSharedToLibrary(found.sharedToLibrary);
        setPages(found.pages || []);
        setActivePageIdx(0);
      }
    }
  }, [editingProjectId, projects]);

  useEffect(() => {
    if (templateSeed && templateSeed.route === 'book') {
      setIdea(templateSeed.idea);
      if (templateSeed.genre) setGenre(templateSeed.genre);
      if (templateSeed.ageGroup) setAgeGroup(templateSeed.ageGroup);
      if (templateSeed.photo) {
        // One-shot start from the home page: the photo is the hero.
        const notes = templateSeed.photoNotes || null;
        setIdeaImage(templateSeed.photo);
        setPictureNotes(notes);
        setIdeaImageStatus(notes ? 'ready' : 'fallback');
        setArtStyle(REALISTIC_STYLE);
        setSelectedHeroId(null);
        const pictured = notes ? nameFromBible(notes.character) : '';
        setHeroName(templateSeed.childName || pictured || 'the child');
        setPages([]);
        setProjectId(`book-${Date.now()}`);
        const hs = findHeroStyle(templateSeed.heroStyleId);
        setHeroStyle(hs);
        const ct = findCareer(templateSeed.careerId);
        setCareer(ct);
        setUsePresetStory(!ct && !!(hs && templateSeed.presetStory));
        if (ct) setPagesCount(ct.fallback.pages.length);
        else if (hs && templateSeed.presetStory) setPagesCount(hs.story.pages.length);
        if (templateSeed.autoStart) setAutoGenerate(true);
      }
      const hero = HERO_CHARACTERS.find((h) => h.id === templateSeed.heroId);
      if (hero) {
        setSelectedHeroId(hero.id);
        setHeroName(hero.name);
        setCharDraft(hero.character);
        setSelectedCharId(hero.id);
      }
      clearTemplateSeed();
    }
  }, [templateSeed, clearTemplateSeed]);

  const activePage = pages[activePageIdx] || null;
  const bgMeta = BOOK_BG_OPTIONS.find((b) => b.value === bookBg) || BOOK_BG_OPTIONS[0];

  const buildCurrentProject = (overridePages = pages, overrideShared = sharedToLibrary): EkiddyProject => {
    const now = new Date().toISOString();
    const existing = projects.find((p) => p.id === projectId);
    return {
      id: projectId,
      type: 'book',
      title: title.trim() || `${heroName} Picture Book`,
      idea,
      status: overridePages.length > 0 ? 'completed' : 'draft',
      sharedToLibrary: overrideShared,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      ageGroup,
      genre,
      language,
      heroName,
      artStyle,
      characterId: charDraft.id,
      pages: overridePages,
      bookLayout,
      bookBg,
      bookFont,
    };
  };

  const handleHeroPick = (hero: HeroCharacter) => {
    setSelectedHeroId(hero.id);
    setHeroName(hero.name);
    setCharDraft(hero.character);
    setSelectedCharId(hero.id);
    setIdea(hero.storyIdea);
    setGenre('Adventure');
  };

  const handleGenerateBook = async () => {
    stopPageNarration();
    setGenerating(true);
    await new Promise((r) => window.setTimeout(r, 450));

    // The story service writes the story first when it answers; any
    // failure (not set up, out of credits, network) falls back
    // silently to the built-in engine. A pasted manuscript is the
    // user's own story, so it always uses the built-in engine.
    // A described picture seeds the story: its Character Bible
    // keeps the dropped character in every scene prompt, and its
    // description keeps the story following the picture.
    // With an uploaded photo, the child in the photo IS the hero — never
    // the default superhero name, or the story and pictures drift away
    // from the customer's child.
    // If the photo couldn't be described, still don't fall back to the
    // default superhero unless the customer picked a hero themselves.
    // With a photo the child is always the hero, as they look in the
    // photo (the customer asked for their own child, not a superhero).
    const typedHero = heroName.trim() && !/^(batman|superman|spider-?man|iron ?man)$/i.test(heroName.trim()) ? heroName.trim() : '';
    const pictureHero = ideaImage
      ? typedHero || (pictureNotes ? nameFromBible(pictureNotes.character) : '') || 'the child'
      : '';
    const hero = pictureHero || heroName.trim() || charDraft.name || 'Batman';
    // A described photo gives the bible. An undescribed photo has no
    // bible: the photo itself is the identity reference, and the
    // default hero's description would contradict it.
    const bible = pictureNotes?.character || (ideaImage ? '' : characterBibleLine(charDraft));
    const hasReference = !!ideaImage;
    // Career storybook: the ChatGPT API writes a fresh story on the
    // career theme for US families; the template's own story is the
    // fallback if no writer answers.
    const careerBook = hasReference ? career : undefined;
    const careerName = hero === 'the child' ? '' : hero;
    // With a photo: a superhero storybook, realistic movie look, the child
    // in an original hero costume (user, 5 Dec 2026).
    const pagePrompt = (scene: string) =>
      buildPagePrompt({
        style: artStyle,
        bible,
        scene,
        name: hero,
        hasReference,
        outfit: hasReference ? (careerBook ? careerBook.outfit : heroStyle?.costume || HERO_COSTUME) : undefined,
        cinematic: hasReference && artStyle === REALISTIC_STYLE,
        careerLook: careerBook ? careerBook.look : undefined,
      });
    // The hero's own hand-written story when no idea was typed.
    const preset = hasReference && usePresetStory && heroStyle ? heroStyle.story : null;
    const careerRemote = careerBook && !manuscript.trim()
      ? await fetchRemoteStory({
          idea: idea.trim() || `A day as a ${careerBook.label.toLowerCase()} in America, starring ${careerName || 'the child'}.`,
          ageGroup,
          storyType: genre,
          pages: pagesCount,
          language,
          hero,
          character: bible,
          picture: pictureNotes?.description || '',
          photoHero: true,
          outfit: careerBook.outfit,
          career: fillCareerText(careerBook.brief, careerName || 'the child'),
          region: 'US',
          prefer: 'openai',
        })
      : null;
    const careerFallback = careerBook && !manuscript.trim() && !careerRemote
      ? {
          title: fillCareerText(careerBook.fallback.title, careerName),
          pages: careerBook.fallback.pages.map((p) => ({
            text: fillCareerText(p.text, careerName),
            imagePrompt: fillCareerText(p.scene, careerName || 'the child'),
            videoPrompt: fillCareerText(p.motion, careerName || 'the child'),
            dialogue: '',
          })),
        }
      : null;
    const remote = manuscript.trim()
      ? null
      : careerBook
      ? careerRemote || careerFallback
      : preset
      ? {
          title: fillHeroText(preset.title, hero === 'the child' ? '' : hero),
          pages: preset.pages.map((p) => ({
            text: fillHeroText(p.text, hero === 'the child' ? '' : hero),
            imagePrompt: fillHeroText(p.scene, hero === 'the child' ? 'the child' : hero),
            videoPrompt: fillHeroText(p.motion, hero === 'the child' ? 'the child' : hero),
            dialogue: '',
          })),
        }
      : await fetchRemoteStory({
          idea: hasReference ? superheroIdea(idea, hero, heroStyle?.costume) : idea,
          ageGroup,
          storyType: genre,
          pages: pagesCount,
          language,
          hero,
          character: bible,
          picture: pictureNotes?.description || '',
          photoHero: hasReference,
        });

    let generatedPages: BookPageItem[];
    let nextTitle: string;
    let usedProvider: string;
    if (remote) {
      generatedPages = remote.pages.map((p, idx) => {
        const seed = (idx + 1) * 97 + hero.length * 13;
        const illustrationPrompt = pagePrompt(p.imagePrompt);
        return {
          id: `pg-${Date.now()}-${idx + 1}`,
          pageNumber: idx + 1,
          title: pageTitleFromText(p.text, idx + 1),
          text: p.text,
          illustrationPrompt,
          illustrationSvgDataUrl: generateIllustrationSvg({
            prompt: illustrationPrompt,
            style: artStyle,
            character: charDraft,
            seed,
            label: `Page ${idx + 1} · ${artStyle}`,
          }),
          seed,
          videoPrompt: p.videoPrompt,
          dialogue: p.dialogue,
        };
      });
      nextTitle = remote.title;
      usedProvider = careerBook
        ? `${careerBook.label} template · ${careerRemote?.brain === 'chatgpt' ? 'ChatGPT story' : careerRemote ? 'Story Brain' : 'built-in story'}`
        : 'Story Brain + Illustration Engine';
    } else {
      generatedPages = generatePictureBookPages({
        idea,
        manuscript,
        ageGroup,
        genre,
        language,
        count: pagesCount,
        heroName: hero,
        style: artStyle,
        character: charDraft,
      }).map((pg) => ({ ...pg, illustrationPrompt: pagePrompt(pg.illustrationPrompt) }));
      nextTitle = `${hero} — ${genre} Picture Book`;
      usedProvider = ideaImage
        ? 'Your picture + Storybook'
        : 'Storybook + Illustration Engine';
    }

    // No picture is shown until it is really ready: pages start
    // without an illustration. The real-picture upgrade below fills
    // each page in.
    generatedPages = generatedPages.map((pg) => ({ ...pg, illustrationSvgDataUrl: undefined }));

    // Every page, page 1 included, is drawn in the book's style from
    // the uploaded photo, so the whole book looks like one book. If a
    // page 1 picture can't be made, the photo itself is the fallback.

    setTitle(nextTitle);
    setPages(generatedPages);
    setActivePageIdx(0);
    setImageJobs(
      Object.fromEntries(
        generatedPages
          .filter((pg) => !pg.illustrationSvgDataUrl)
          .map((pg) => [pg.id, { phase: 'queued', pct: 0 } as PageImageJob])
      )
    );
    setGenerating(false);

    logGenerationJob({
      type: 'book',
      title: nextTitle,
      provider: usedProvider,
      status: 'completed',
      summary: `${generatedPages.length} illustrated pages · ${artStyle}`,
    });

    if (settings.autoSave) {
      saveProject({
        ...buildCurrentProject(generatedPages),
        title: nextTitle,
        status: 'completed',
      });
    }

    pushToast({
      type: 'success',
      title: 'Picture book generated!',
      description: `${generatedPages.length} illustrated pages ready to customize.`,
    });

    // Upgrade the built-in illustrations to real pictures in the
    // background; any page the service cannot make keeps its
    // built-in illustration.
    void upgradePagesToRealPictures(generatedPages, nextTitle);
  };

  // One-shot start: once the photo, notes and idea from the home page
  // are in state, make the whole book.
  useEffect(() => {
    if (!autoGenerate || !ideaImage || generating) return;
    setAutoGenerate(false);
    void handleGenerateBook();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoGenerate, ideaImage, generating]);

  // Built-in illustration for one page, made only when it is
  // actually needed as the fallback — never as a placeholder shown
  // while a real picture is still on its way.
  const fallbackIllustrationFor = (pg: BookPageItem): string => {
    if (ideaImage && pg.pageNumber === 1) return ideaImage.dataUrl;
    try {
      return generateIllustrationSvg({
        prompt: pg.illustrationPrompt,
        style: artStyle,
        character: charDraft,
        seed: pg.seed,
        label: `Page ${pg.pageNumber} · ${artStyle}`,
      });
    } catch {
      return '';
    }
  };

  // Swap a finished picture in: mark 100% first so the user sees
  // the processing complete, then show the picture a beat later.
  // An empty image means even the fallback failed — an error state,
  // not a placeholder picture.
  const applyPageImage = (pageId: string, imageUrl: string, errorText?: string) => {
    if (!imageUrl) {
      setImageJobs((prev) => ({
        ...prev,
        [pageId]: { phase: 'finishing', pct: 100, error: errorText || 'Could not make a picture for this page.' },
      }));
      return;
    }
    setPages((prevPages) =>
      prevPages.map((p) => (p.id === pageId ? { ...p, illustrationSvgDataUrl: imageUrl } : p))
    );
    setImageJobs((prev) => ({ ...prev, [pageId]: { phase: 'finishing', pct: 100 } }));
    window.setTimeout(() => {
      setImageJobs((prev) => {
        if (!(pageId in prev)) return prev;
        const next = { ...prev };
        delete next[pageId];
        return next;
      });
    }, 500);
  };

  const handleRetryPageImage = async (pageId: string) => {
    const idx = pagesRef.current.findIndex((p) => p.id === pageId);
    if (idx < 0) return;
    const pg = pagesRef.current[idx];
    const run = ++realImageRunRef.current;
    setImageJobs((prev) => ({ ...prev, [pageId]: { phase: 'sending', pct: 10 } }));
    const res = await submitRealImage({
      prompt: pg.illustrationPrompt,
      aspectRatio: '16:9',
      seed: pg.seed,
      referenceImage: ideaImage?.dataUrl,
    });
    if (realImageRunRef.current !== run) return;
    if (!('jobId' in res)) {
      applyPageImage(pageId, fallbackIllustrationFor(pg), realImageErrorText(res.error));
      return;
    }
    setImageJobs((prev) => ({ ...prev, [pageId]: { phase: 'drawing', pct: 25 } }));
    const r = await waitForRealImage(
      res.jobId,
      () => undefined,
      () => realImageRunRef.current !== run,
      180000
    );
    if (realImageRunRef.current !== run) return;
    if ('image' in r) {
      try {
        const small = await downscaleDataUrl(r.image, 1280);
        applyPageImage(pageId, small);
        return;
      } catch {
        // Fall through to the built-in illustration.
      }
    }
    applyPageImage(pageId, fallbackIllustrationFor(pg));
  };

  const upgradePagesToRealPictures = async (bookPages: BookPageItem[], bookTitle: string) => {
    const run = ++realImageRunRef.current;
    const targets = bookPages.map((pg, idx) => ({ pg, idx }));
    if (targets.length === 0) return;
    setRealImageStatus('loading');
    // Submit one at a time with a small gap (the service allows one
    // request per IP every few seconds), then poll them all together.
    const jobs: { idx: number; jobId: string }[] = [];
    const resolved = new Set<number>();
    // The first finished page is shown to the picture service with every
    // later page, so the child's look and outfit stay the same.
    let firstRef: string | undefined;
    for (const { pg, idx } of targets) {
      if (realImageRunRef.current !== run) return;
      setImageJobs((prev) => ({
        ...prev,
        [pg.id]: { phase: 'sending', pct: Math.max(prev[pg.id]?.pct ?? 0, 10) },
      }));
      const res = await submitRealImage({
        prompt:
          ideaImage && firstRef
            ? `${pg.illustrationPrompt} Same child, outfit and look as in the second reference picture.`.slice(0, 1190)
            : pg.illustrationPrompt,
        aspectRatio: '16:9',
        seed: pg.seed,
        referenceImage: ideaImage?.dataUrl,
        extraReferences: ideaImage && firstRef ? [firstRef] : undefined,
      });
      if (realImageRunRef.current !== run) return;
      if ('jobId' in res) {
        jobs.push({ idx, jobId: res.jobId });
        if (ideaImage && !firstRef) {
          const ready = peekFinishedImage(res.jobId);
          if (ready) {
            try {
              firstRef = await downscaleDataUrl(ready, 1024);
            } catch {
              firstRef = undefined;
            }
          }
        }
        setImageJobs((prev) => ({
          ...prev,
          [pg.id]: { phase: 'drawing', pct: Math.max(prev[pg.id]?.pct ?? 0, 25) },
        }));
      } else {
        // The service could not take this page: the built-in
        // illustration is ready now, so it becomes the picture.
        applyPageImage(pg.id, fallbackIllustrationFor(pg), realImageErrorText(res.error));
        resolved.add(idx);
      }
      await new Promise((r) => window.setTimeout(r, 3500));
    }
    const pending = jobs.filter((j) => !resolved.has(j.idx));
    if (pending.length === 0) {
      if (realImageRunRef.current !== run) return;
      setRealImageStatus('unavailable');
      return;
    }
    const results = await Promise.all(
      pending.map(async ({ idx, jobId }) => {
        const r = await waitForRealImage(
          jobId,
          () => undefined,
          () => realImageRunRef.current !== run,
          180000
        );
        if ('image' in r) {
          try {
            const small = await downscaleDataUrl(r.image, 1280);
            return { idx, image: small };
          } catch {
            return { idx, image: null };
          }
        }
        return { idx, image: null };
      })
    );
    if (realImageRunRef.current !== run) return;
    const done = new Map<number, string>();
    results.forEach(({ idx, image }) => {
      if (image) done.set(idx, image);
    });
    // Pages without a real picture fall back to the built-in
    // illustration — only now, when the fallback is ready.
    const finalPages = pagesRef.current.map((p, i) => {
      const target = targets.find((t) => t.idx === i);
      if (!target || resolved.has(i)) return p;
      if (done.has(i)) return { ...p, illustrationSvgDataUrl: done.get(i) as string };
      const fallback = fallbackIllustrationFor(target.pg);
      return fallback ? { ...p, illustrationSvgDataUrl: fallback } : p;
    });
    // Mark every finished job at 100% so the user sees it complete,
    // then clear the processing boxes so the real pictures show.
    setImageJobs((prev) => {
      const next = { ...prev };
      targets.forEach(({ pg, idx }) => {
        if (resolved.has(idx)) return;
        const hasImage = done.has(idx) || !!finalPages[idx]?.illustrationSvgDataUrl;
        next[pg.id] = hasImage
          ? { phase: 'finishing', pct: 100 }
          : { phase: 'finishing', pct: 100, error: 'Could not make a picture for this page.' };
      });
      return next;
    });
    setPages(finalPages);
    setRealImageStatus(done.size === 0 ? 'unavailable' : 'done');
    if (settings.autoSave) {
      saveProject({
        ...buildCurrentProject(finalPages),
        title: bookTitle,
        status: 'completed',
      });
    }
    if (done.size > 0) {
      pushToast({
        type: 'success',
        title: 'Real pictures ready',
        description: `${done.size} of ${targets.length} pages now use real pictures.`,
      });
    }
    window.setTimeout(() => {
      if (realImageRunRef.current !== run) return;
      setImageJobs((prev) => {
        const next = { ...prev };
        targets.forEach(({ pg }) => {
          delete next[pg.id];
        });
        return next;
      });
    }, 500);
  };

  const handleManuscriptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = String(reader.result || '');
      setManuscript(txt);
      pushToast({ type: 'info', title: 'Manuscript loaded', description: file.name });
    };
    reader.readAsText(file);
  };

  // Picture-idea drop zone callbacks (shared zone component):
  // a new picture cancels any sample video in progress.
  const handlePictureReading = () => {
    sampleVideoRunRef.current += 1;
    sampleVideoCancelRef.current = true;
    setSampleVideoStatus('idle');
    setSampleVideoUrl(null);
    setSampleVideoPct(0);
    setSampleVideoNote(null);
    setIdeaImageStatus('reading');
  };

  const handlePictureReady = (pic: { name: string; dataUrl: string }, notes: PictureDescription | null) => {
    setIdeaImage(pic);
    // An uploaded photo means "make the book look like this photo":
    // default to the true-to-photo style (the customer can still pick
    // another style before generating).
    setArtStyle(REALISTIC_STYLE);
    // The suggested ideas name superheroes; with a photo the child is
    // the hero, so swap an untouched suggestion for a neutral one.
    setIdea((prev) =>
      !prev.trim() || SUGGESTED_IDEAS.includes(prev)
        ? notes?.idea || 'The child from the photo goes on a gentle, magical adventure and makes a new friend.'
        : prev
    );
    if (!notes) {
      setPictureNotes(null);
      setIdeaImageStatus('fallback');
      pushToast({
        type: 'info',
        title: 'Using your picture as inspiration',
        description: 'Your picture is the first page — the story will be built around it.',
      });
      return;
    }
    setPictureNotes(notes);
    setIdea((prev) => (prev.trim() ? prev : notes.idea));
    // Name the hero after the child in the picture. (The art style was
    // already set to "Realistic (like the photo)" above.)
    const pictured = nameFromBible(notes.character);
    if (pictured) setHeroName(pictured);
    setIdeaImageStatus('ready');
    pushToast({
      type: 'success',
      title: 'Picture understood',
      description: `Story idea filled in · style: ${notes.style}. Tap Generate when ready.`,
    });
  };

  // One page's picture area: Processing with staged % while the
  // picture is being made, the real picture once it is ready, an
  // error state when it failed — never a placeholder picture.
  const renderPageImage = (
    pg: BookPageItem,
    aspectRatio: string,
    compact = false,
    imgStyle: React.CSSProperties = {}
  ) => {
    const job = imageJobs[pg.id];
    if (job) {
      return (
        <ImageProcessing
          pct={job.pct}
          stage={job.error ? undefined : imageStageForPct(job.pct)}
          error={job.error ?? null}
          onRetry={job.error ? () => void handleRetryPageImage(pg.id) : undefined}
          aspectRatio={aspectRatio}
          compact={compact}
        />
      );
    }
    if (pg.illustrationSvgDataUrl) {
      // Built-in placeholder art is never shown as a finished
      // picture: a clean ekiddy-branded cover stands in for it, at
      // the same ratio as the real pictures around it.
      if (isBuiltInIllustration(pg.illustrationSvgDataUrl)) {
        return (
          <BrandedPageFallback
            title={pg.title}
            pageNumber={pg.pageNumber}
            aspectRatio={aspectRatio}
            compact={compact}
          />
        );
      }
      return (
        <img
          src={pg.illustrationSvgDataUrl}
          alt={pg.title}
          style={{
            display: 'block',
            width: '100%',
            aspectRatio,
            objectFit: 'cover',
            objectPosition: 'center',
            ...imgStyle,
          }}
        />
      );
    }
    return <ImageNotReady aspectRatio={aspectRatio} note="This page's picture isn't ready yet." />;
  };

  const removeIdeaImage = () => {
    sampleVideoRunRef.current += 1;
    sampleVideoCancelRef.current = true;
    setSampleVideoStatus('idle');
    setSampleVideoUrl(null);
    setSampleVideoPct(0);
    setSampleVideoNote(null);
    setIdeaImage(null);
    setPictureNotes(null);
    setIdeaImageStatus('idle');
  };

  const handleSampleVideo = async () => {
    if (!ideaImage || sampleVideoStatus === 'working') return;
    const runId = ++sampleVideoRunRef.current;
    sampleVideoCancelRef.current = false;
    setSampleVideoStatus('working');
    setSampleVideoPct(0);
    setSampleVideoNote('Making your sample video…');
    // Clip prompt from the picture reading when the story service
    // wrote one; otherwise the description, the character, or the
    // typed idea — the picture itself is always the first frame.
    const base =
      pictureNotes?.videoPrompt ||
      (pictureNotes ? `${pictureNotes.description} ${pictureNotes.character}` : '') ||
      idea.trim() ||
      "A gentle children's picture-book scene";
    const prompt = `${base} Gentle slow movement, warm light, camera drifts gently closer.`.slice(0, 1150);
    const submitted = await submitVideoClip({
      prompt,
      duration: 8,
      aspectRatio: '16:9',
      withAudio: true,
      firstFrameImage: ideaImage.dataUrl,
      identityLock: true,
    });
    if (runId !== sampleVideoRunRef.current) return;
    if ('error' in submitted) {
      setSampleVideoStatus('error');
      setSampleVideoNote(videoServiceErrorText(submitted.error));
      return;
    }
    const waited = await waitForVideoClip(
      submitted.jobId,
      (pct) => {
        if (runId === sampleVideoRunRef.current) setSampleVideoPct(pct);
      },
      () => sampleVideoCancelRef.current
    );
    if (runId !== sampleVideoRunRef.current) return;
    if ('error' in waited) {
      setSampleVideoStatus('error');
      setSampleVideoNote(videoServiceErrorText(waited.error));
      return;
    }
    setSampleVideoUrl(waited.videoUrl);
    setSampleVideoStatus('ready');
    setSampleVideoNote('Sample video ready — made from your photo.');
    pushToast({ type: 'success', title: 'Sample video ready', description: 'Made from your photo.' });
  };

  const cancelSampleVideo = () => {
    sampleVideoCancelRef.current = true;
    setSampleVideoStatus('idle');
    setSampleVideoNote(null);
  };

  const stopPageNarration = () => {
    stopNarration();
    setNarratingPage(null);
    setNarratingAll(false);
    narratingAllRef.current = false;
  };

  const handleListenPage = () => {
    const page = pages[activePageIdx];
    if (!page) return;
    if (narratingPage === activePageIdx && !narratingAll) {
      stopPageNarration();
      return;
    }
    stopPageNarration();
    setNarrationNote(null);
    setNarratingPage(activePageIdx);
    playNarration(`${page.title}. ${page.text}`, 'narrator', {
      onEnd: () => setNarratingPage(null),
      onFallback: () => setNarrationNote(NARRATION_FALLBACK_NOTE),
    });
  };

  const handleListenAll = () => {
    if (pages.length === 0) return;
    if (narratingAll) {
      stopPageNarration();
      return;
    }
    stopPageNarration();
    setNarrationNote(null);
    setNarratingAll(true);
    narratingAllRef.current = true;
    playNarrationSequence(
      pages.map((p) => ({ text: `${p.title}. ${p.text}`, voice: 'narrator' as const })),
      (idx) => {
        if (idx >= 0) {
          setActivePageIdx(idx);
          setNarratingPage(idx);
        }
      },
      () => {
        setNarratingPage(null);
        setNarratingAll(false);
        narratingAllRef.current = false;
      },
      () => setNarrationNote(NARRATION_FALLBACK_NOTE)
    );
  };

  const handleIllustratePage = (index: number, seedOffset = 31) => {
    setPages((prev) =>
      prev.map((pg, i) => {
        if (i !== index) return pg;
        const nextSeed = pg.seed + seedOffset;
        const prompt = `${artStyle} of ${charDraft.name} (${charDraft.kind}, ${charDraft.outfit}, ${charDraft.colors}) — ${pg.title}`;
        return {
          ...pg,
          seed: nextSeed,
          illustrationPrompt: prompt,
          illustrationSvgDataUrl: generateIllustrationSvg({
            prompt,
            style: artStyle,
            character: charDraft,
            seed: nextSeed,
            label: `Page ${pg.pageNumber} · ${artStyle}`,
          }),
        };
      })
    );
    pushToast({ type: 'success', title: `Re-illustrated Page ${index + 1}` });
  };

  const handleIllustrateAll = () => {
    if (pages.length === 0) return;
    const updated = pages.map((pg, idx) => {
      const nextSeed = pg.seed + 17 + idx * 5;
      const prompt = `${artStyle} of ${charDraft.name} (${charDraft.kind}, ${charDraft.outfit}, ${charDraft.colors}) — ${pg.title}`;
      return {
        ...pg,
        seed: nextSeed,
        illustrationPrompt: prompt,
        illustrationSvgDataUrl: generateIllustrationSvg({
          prompt,
          style: artStyle,
          character: charDraft,
          seed: nextSeed,
          label: `Page ${pg.pageNumber} · ${artStyle}`,
        }),
      };
    });
    setPages(updated);
    pushToast({
      type: 'success',
      title: 'All pages illustrated!',
      description: `Character "${charDraft.name}" applied consistently across ${updated.length} pages.`,
    });
  };

  const handleAddPage = () => {
    const num = pages.length + 1;
    const newPage: BookPageItem = {
      id: `pg-${Date.now()}`,
      pageNumber: num,
      title: `Page ${num}: New Scene`,
      text: `${charDraft.name} paused to gaze at the glowing horizon, ready for what comes next.`,
      illustrationPrompt: `${artStyle} of ${charDraft.name} gazing at glowing horizon`,
      illustrationSvgDataUrl: generateIllustrationSvg({
        prompt: `${charDraft.name} glowing horizon`,
        style: artStyle,
        character: charDraft,
        seed: num * 111,
        label: `Page ${num} · ${artStyle}`,
      }),
      seed: num * 111,
    };
    const next = [...pages, newPage];
    setPages(next);
    setActivePageIdx(next.length - 1);
  };

  const handleMovePage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pages.length) return;
    const copy = [...pages];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    const renumbered = copy.map((p, i) => ({ ...p, pageNumber: i + 1 }));
    setPages(renumbered);
    setActivePageIdx(target);
  };

  const handleDeletePage = (idx: number) => {
    if (pages.length <= 1) {
      setPages([]);
      return;
    }
    const filtered = pages.filter((_, i) => i !== idx).map((p, i) => ({ ...p, pageNumber: i + 1 }));
    setPages(filtered);
    setActivePageIdx(Math.max(0, Math.min(idx, filtered.length - 1)));
  };

  const handleSaveCharacterBible = () => {
    saveCharacter(charDraft);
    setHeroName(charDraft.name);
  };

  const handleApplyBibleToBook = () => {
    saveCharacter(charDraft);
    setHeroName(charDraft.name);
    handleIllustrateAll();
  };

  const handleSaveProject = () => {
    const proj = buildCurrentProject();
    saveProject(proj);
    pushToast({ type: 'success', title: 'Picture book saved!' });
  };

  const handleToggleShare = () => {
    const nextShared = !sharedToLibrary;
    setSharedToLibrary(nextShared);
    saveProject(buildCurrentProject(pages, nextShared));
    pushToast({
      type: 'success',
      title: nextShared ? 'Shared to Storybook Library!' : 'Removed from Library',
    });
  };

  const handleDownloadImages = async () => {
    if (pages.length === 0) return;
    for (const pg of pages) {
      const svgUrl =
        pg.illustrationSvgDataUrl ||
        generateIllustrationSvg({ prompt: pg.illustrationPrompt, style: artStyle, character: charDraft, seed: pg.seed });
      await downloadSvgAsPng(svgUrl, `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-page-${pg.pageNumber}.png`);
    }
    pushToast({ type: 'success', title: 'Exported page PNG images' });
  };

  const handleDownloadTxt = () => {
    const content = [title, '', ...pages.map((p) => `Page ${p.pageNumber}: ${p.title}\n${p.text}\n`)].join('\n');
    downloadTextFile(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`, content);
    pushToast({ type: 'success', title: 'Downloaded story text (.txt)' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Reference picture — drop zone at the top of the page */}
      <div className="card no-print" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <div className="field-group">
        <PictureIdeaDropZone
          label="Drop a reference picture"
          picture={ideaImage}
          status={ideaImageStatus}
          onReading={handlePictureReading}
          onPictureReady={handlePictureReady}
          onReadFailed={() => setIdeaImageStatus('idle')}
          onInvalid={(t, d) => pushToast({ type: 'error', title: t, description: d })}
          onRemove={removeIdeaImage}
        />
        {ideaImage && (
          <div style={{ marginTop: '0.6rem' }}>
            {sampleVideoStatus === 'ready' && sampleVideoUrl ? (
              <div>
                <video
                  src={sampleVideoUrl}
                  controls
                  playsInline
                  style={{ width: '100%', borderRadius: 10, display: 'block' }}
                />
                <div
                  style={{
                    display: 'flex',
                    gap: '0.5rem',
                    marginTop: '0.5rem',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: '0.85rem', flex: 1 }}>{sampleVideoNote}</span>
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleSampleVideo}>
                    Make again
                  </button>
                </div>
              </div>
            ) : sampleVideoStatus === 'working' ? (
              <div>
                <div style={{ fontSize: '0.85rem' }}>
                  {sampleVideoNote}
                  {sampleVideoPct > 0 ? ` ${sampleVideoPct}%` : ''}
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={cancelSampleVideo}>
                  Cancel
                </button>
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSampleVideo();
                  }}
                  disabled={ideaImageStatus === 'reading'}
                >
                  <Clapperboard size={14} /> Make a sample video from this photo
                </button>
                {sampleVideoStatus === 'error' && sampleVideoNote && (
                  <div style={{ fontSize: '0.85rem', marginTop: '0.4rem' }}>{sampleVideoNote}</div>
                )}
              </div>
            )}
          </div>
        )}
        {realImageStatus === 'loading' && (
          <p style={{ fontSize: '0.85rem', margin: 0 }}>Real pictures loading…</p>
        )}
        {realImageStatus === 'done' && (
          <p style={{ fontSize: '0.85rem', margin: 0 }}>Real pictures ready for this book.</p>
        )}
        {realImageStatus === 'unavailable' && (
          <p style={{ fontSize: '0.85rem', margin: 0 }}>
            Real pictures unavailable — illustrations kept.
          </p>
        )}
      </div>
      </div>

      {/* Top Save & Export Studio Toolbar */}
      <div
        className="card no-print"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem', flex: '1 1 260px', minWidth: 0 }}>
          <input
            aria-label="Picture book title"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ fontWeight: 800, fontFamily: 'var(--font-heading)', maxWidth: 380 }}
          />
          <span className="badge badge-primary">{pages.length} pages</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleSaveProject}>
            <Save size={15} />
            Save
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={pages.length === 0}
            onClick={() => setReaderProject(buildCurrentProject())}
          >
            <BookOpen size={15} />
            Reader
          </button>
          <button
            type="button"
            className={`btn btn-sm ${sharedToLibrary ? 'btn-accent' : 'btn-outline'}`}
            disabled={pages.length === 0}
            onClick={handleToggleShare}
          >
            <Share2 size={15} />
            {sharedToLibrary ? 'In Library' : 'Share to Library'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={pages.length === 0}
            onClick={() => window.print()}
          >
            <Printer size={15} />
            PDF
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={pages.length === 0}
            onClick={handleDownloadImages}
          >
            <Download size={15} />
            PNGs
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={pages.length === 0}
            onClick={handleDownloadTxt}
          >
            <Download size={15} />
            .txt
          </button>
        </div>
      </div>

      {/* 3-Pane Studio Workspace (Left Thumbnails, Center Live Book Preview, Right Inspector) */}
      <div className="book-studio-grid no-print">
        {/* LEFT PANEL: Page Thumbnails */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="section-header">
            <h2 style={{ fontSize: '0.96rem', fontWeight: 800 }}>Pages</h2>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleAddPage}>
              <Plus size={14} />
              Add
            </button>
          </div>

          {pages.length === 0 ? (
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
              Generate a story on the right or tap <strong>Add</strong> to create your first page.
            </p>
          ) : (
            <div className="book-page-list">
              {pages.map((pg, idx) => {
                const active = idx === activePageIdx;
                return (
                  <div key={pg.id} className={`book-page-card${active ? ' active' : ''}`}>
                    <button
                      type="button"
                      className="book-page-card-thumb"
                      onClick={() => setActivePageIdx(idx)}
                      aria-label={`Open page ${pg.pageNumber}: ${pg.title}`}
                    >
                      {renderPageImage(pg, '16 / 9', true, { borderRadius: 8 })}
                    </button>
                    <div className="book-page-card-footer">
                      <button
                        type="button"
                        className="book-page-card-title"
                        onClick={() => setActivePageIdx(idx)}
                      >
                        {pg.pageNumber}. {pg.title}
                      </button>
                      <div className="book-page-card-controls">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleMovePage(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move page up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleMovePage(idx, 1)}
                          disabled={idx === pages.length - 1}
                          aria-label="Move page down"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--color-danger)' }}
                          onClick={() => handleDeletePage(idx)}
                          aria-label="Delete page"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* CENTER PANEL: Large Live Book Page Preview & Inline Editing */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', minWidth: 0 }}>
          {generating ? (
            <GenerationSkeleton
              lines={5}
              withMedia
              label="Illustrating & composing picture book..."
              progress={genProgress ?? undefined}
              stage={
                genProgress === null
                  ? undefined
                  : genProgress < 55
                    ? 'Writing your story…'
                    : 'Drawing your pictures…'
              }
            />
          ) : !activePage ? (
            <EmptyState
              title="Picture Book Canvas"
              description="Write a story idea or upload a .txt manuscript, pick an art style, and generate illustrated storybook pages."
              action={
                <button type="button" className="btn btn-primary" onClick={handleGenerateBook}>
                  <Sparkles size={17} />
                  Generate Picture Book
                </button>
              }
            />
          ) : (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              <div className="section-header">
                <span className="badge badge-primary">
                  Page {activePage.pageNumber} of {pages.length}
                </span>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${narratingPage !== null ? 'btn-secondary' : 'btn-primary'}`}
                    onClick={handleListenPage}
                    disabled={!activePage}
                  >
                    {narratingPage !== null ? <Square size={15} /> : <Volume2 size={15} />}
                    {narratingPage !== null ? 'Stop' : 'Listen'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleListenAll}
                    disabled={pages.length === 0}
                  >
                    {narratingAll ? <Square size={15} /> : <Volume2 size={15} />}
                    {narratingAll ? 'Stop book' : 'Listen to whole book'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      if (!narratingAllRef.current) stopPageNarration();
                      setActivePageIdx((i) => Math.max(0, i - 1));
                    }}
                    disabled={activePageIdx === 0}
                  >
                    <ChevronLeft size={15} />
                    Prev
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      if (!narratingAllRef.current) stopPageNarration();
                      setActivePageIdx((i) => Math.min(pages.length - 1, i + 1));
                    }}
                    disabled={activePageIdx >= pages.length - 1}
                  >
                    Next
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
              {narrationNote && (
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', margin: 0 }}>
                  {narrationNote}
                </p>
              )}

              {/* Book Spread Surface */}
              <div
                style={{
                  background: bgMeta.bg,
                  color: bgMeta.text,
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--color-border)',
                  padding: 'clamp(1rem, 2vw, 1.5rem)',
                  display: 'grid',
                  gap: '1.1rem',
                  gridTemplateColumns:
                    bookLayout === 'left' || bookLayout === 'right'
                      ? 'repeat(auto-fit, minmax(220px, 1fr))'
                      : '1fr',
                  alignItems: 'center',
                }}
              >
                <div style={{ order: bookLayout === 'bottom' || bookLayout === 'right' ? 2 : 1 }}>
                  {renderPageImage(activePage, '16 / 9', false, {
                    borderRadius: 'var(--radius-md)',
                    boxShadow: 'var(--shadow-sm)',
                  })}
                </div>

                <div
                  style={{
                    order: bookLayout === 'bottom' || bookLayout === 'right' ? 1 : 2,
                    fontFamily: bookFont,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem',
                  }}
                >
                  <input
                    aria-label="Current page title"
                    value={activePage.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPages((prev) =>
                        prev.map((p, idx) => (idx === activePageIdx ? { ...p, title: val } : p))
                      );
                    }}
                    style={{
                      background: 'transparent',
                      border: '1px dashed rgba(36,36,58,0.2)',
                      borderRadius: 8,
                      padding: '0.35rem 0.5rem',
                      fontWeight: 800,
                      fontSize: '1.15rem',
                      color: bgMeta.text,
                    }}
                  />
                  <textarea
                    aria-label="Current page story text"
                    value={activePage.text}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPages((prev) =>
                        prev.map((p, idx) => (idx === activePageIdx ? { ...p, text: val } : p))
                      );
                    }}
                    style={{
                      background: 'rgba(255,255,255,0.55)',
                      border: '1px solid rgba(36,36,58,0.14)',
                      borderRadius: 10,
                      padding: '0.65rem 0.75rem',
                      minHeight: 112,
                      lineHeight: 1.65,
                      color: bgMeta.text,
                      resize: 'vertical',
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PANEL: Tabbed Editing Tools */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div className="tabs-bar" role="tablist">
            {(
              [
                { id: 'story', label: 'Story', icon: Sparkles },
                { id: 'illustrate', label: 'Art', icon: ImageIcon },
                { id: 'design', label: 'Style', icon: Palette },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'story' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div className="field-group">
                <div className="field-label">
                  <span>Book prompt — type or speak</span>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowSuggestions((s) => !s)}
                    >
                      <Lightbulb size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      title="Random idea — tap again for another one"
                      aria-label="Random idea"
                      onClick={() => setIdea(pickRandomIdea(idea))}
                    >
                      <Dice5 size={13} />
                      Random idea
                    </button>
                    {voiceIdea.supported && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title={voiceIdea.listening ? 'Stop listening' : 'Speak your idea'}
                        aria-label={voiceIdea.listening ? 'Stop listening' : 'Speak your idea'}
                        onClick={voiceIdea.toggle}
                      >
                        {voiceIdea.listening ? <Square size={13} /> : <Mic size={13} />}
                        {voiceIdea.listening ? 'Stop' : 'Mic'}
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  className="textarea"
                  style={{ minHeight: 82 }}
                  value={idea}
                  onChange={(e) => setIdea(e.target.value)}
                  placeholder="Describe your picture book — e.g. Batman finds a glowing lantern, or turn this picture into Superman"
                />
                {voiceIdea.listening && (
                  <p style={{ fontSize: '0.85rem', margin: 0 }}>Listening… speak your idea, then tap Stop.</p>
                )}
                {showSuggestions && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    {SUGGESTED_IDEAS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ whiteSpace: 'normal', textAlign: 'left', height: 'auto' }}
                        onClick={() => {
                          setIdea(s);
                          setShowSuggestions(false);
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="bkFile">
                  <span>Optional .txt manuscript</span>
                  <Upload size={14} />
                </label>
                <input id="bkFile" type="file" accept=".txt,text/plain" onChange={handleManuscriptUpload} />
                {manuscript && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setIdea(manuscript.slice(0, 260))}
                  >
                    Use manuscript as idea
                  </button>
                )}
              </div>


              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.6rem' }}>
                <div className="field-group">
                  <label className="field-label" htmlFor="bkAge">
                    Age group
                  </label>
                  <select
                    id="bkAge"
                    className="select"
                    value={ageGroup}
                    onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
                  >
                    {AGE_GROUPS.map((a) => (
                      <option key={a.value} value={a.value}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="bkType">
                    Story type
                  </label>
                  <select
                    id="bkType"
                    className="select"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value as StoryGenre)}
                  >
                    {STORY_GENRES.map((g) => (
                      <option key={g.genre} value={g.genre}>
                        {g.genre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="bkLang">
                    Language
                  </label>
                  <select
                    id="bkLang"
                    className="select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    {BOOK_LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="bkPages">
                    Pages (4–12)
                  </label>
                  <input
                    id="bkPages"
                    type="number"
                    min={4}
                    max={12}
                    className="input"
                    value={pagesCount}
                    onChange={(e) => setPagesCount(Math.max(4, Math.min(12, Number(e.target.value) || 6)))}
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="bkStyle">
                  Art style
                </label>
                <select
                  id="bkStyle"
                  className="select"
                  value={artStyle}
                  onChange={(e) => setArtStyle(e.target.value as ArtStyle)}
                >
                  {ART_STYLES.map((s) => (
                    <option key={s.style} value={s.style}>
                      {s.style}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="bkHero">
                  Main character
                </label>
                <input
                  id="bkHero"
                  className="input"
                  value={heroName}
                  onChange={(e) => setHeroName(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleGenerateBook}
                disabled={generating}
              >
                <Sparkles size={16} />
                {generating ? 'Generating...' : 'Generate Story & Pages'}
              </button>
            </div>
          )}

          {activeTab === 'characters' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <HeroPicker selectedId={selectedHeroId} onPick={handleHeroPick} />
              <div className="field-group">
                <label className="field-label" htmlFor="savedCharSelect">
                  Saved Characters ({characters.length})
                </label>
                <select
                  id="savedCharSelect"
                  className="select"
                  value={selectedCharId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedCharId(id);
                    const found = characters.find((c) => c.id === id);
                    if (found) setCharDraft(found);
                  }}
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.kind})
                    </option>
                  ))}
                </select>
              </div>

              {(
                [
                  ['name', 'Name'],
                  ['kind', 'Kind / Species'],
                  ['face', 'Face & Eyes'],
                  ['hair', 'Hair / Fur'],
                  ['outfit', 'Outfit'],
                  ['colors', 'Signature Colors'],
                  ['accessories', 'Accessories'],
                  ['expression', 'Personality'],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="field-group">
                  <label className="field-label" htmlFor={`char-${field}`}>
                    {label}
                  </label>
                  <input
                    id={`char-${field}`}
                    className="input"
                    style={{ minHeight: 38 }}
                    value={charDraft[field] || ''}
                    onChange={(e) => setCharDraft((prev) => ({ ...prev, [field]: e.target.value }))}
                  />
                </div>
              ))}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleSaveCharacterBible}>
                  <Save size={14} />
                  Save Character
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleApplyBibleToBook}
                  disabled={pages.length === 0}
                >
                  Apply Bible to Book
                </button>
              </div>
            </div>
          )}

          {activeTab === 'illustrate' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <p className="field-hint">
                The illustration engine keeps <strong>{charDraft.name}</strong> consistent in{' '}
                <strong>{artStyle}</strong> across every page — unlimited & private in browser.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleIllustrateAll}
                  disabled={pages.length === 0}
                >
                  <Layers size={15} />
                  Illustrate All Pages
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => activePage && handleIllustratePage(activePageIdx, 43)}
                  disabled={!activePage}
                >
                  <RefreshCw size={15} />
                  Regenerate Current
                </button>
              </div>

              {activePage && (
                <div className="field-group">
                  <label className="field-label" htmlFor="pgPrompt">
                    Page {activePage.pageNumber} Illustration Prompt
                  </label>
                  <textarea
                    id="pgPrompt"
                    className="textarea"
                    style={{ minHeight: 84 }}
                    value={activePage.illustrationPrompt}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPages((prev) =>
                        prev.map((p, i) => (i === activePageIdx ? { ...p, illustrationPrompt: val } : p))
                      );
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === 'design' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div className="field-group">
                <label className="field-label" htmlFor="edLayout">
                  Page Layout
                </label>
                <select
                  id="edLayout"
                  className="select"
                  value={bookLayout}
                  onChange={(e) => setBookLayout(e.target.value as BookLayout)}
                >
                  {BOOK_LAYOUT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="edBg">
                  Page Background
                </label>
                <select
                  id="edBg"
                  className="select"
                  value={bookBg}
                  onChange={(e) => setBookBg(e.target.value as BookBackground)}
                >
                  {BOOK_BG_OPTIONS.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="edFont">
                  Storybook Font
                </label>
                <select
                  id="edFont"
                  className="select"
                  value={bookFont}
                  onChange={(e) => setBookFont(e.target.value as BookFont)}
                >
                  {BOOK_FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* The finished book, read top to bottom: every page's picture
          with its story right underneath. */}
      {pages.length > 0 && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="section-header">
            <h2 className="section-title">📖 {title || 'Your story'}</h2>
          </div>
          {pages.map((p) => (
            <article
              key={`story-${p.id}`}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxWidth: 820, margin: '0 auto', width: '100%' }}
            >
              {renderPageImage(p, '16 / 9', false, { borderRadius: 'var(--radius-md)' })}
              <h3 style={{ fontFamily: bookFont, fontWeight: 800, fontSize: '1.1rem', margin: 0 }}>
                {p.pageNumber}. {p.title}
              </h3>
              <p style={{ fontFamily: bookFont, fontSize: '1.08rem', lineHeight: 1.65, margin: 0 }}>{p.text}</p>
            </article>
          ))}
        </section>
      )}

      {/* Print-Only Full Book Spreads */}
      <div className="print-only" style={{ display: 'none' }}>
        <style>{`@media print { .print-only { display: block !important; } }`}</style>
        <h1>{title}</h1>
        {pages.map((p) => (
          <div key={p.id} style={{ pageBreakAfter: 'always', marginBottom: '2rem' }}>
            {p.illustrationSvgDataUrl ? (
              isBuiltInIllustration(p.illustrationSvgDataUrl) ? (
                <BrandedPageFallback title={p.title} pageNumber={p.pageNumber} />
              ) : (
                <img
                  src={p.illustrationSvgDataUrl}
                  alt={p.title}
                  style={{
                    display: 'block',
                    width: '100%',
                    aspectRatio: '16 / 9',
                    objectFit: 'cover',
                    objectPosition: 'center',
                  }}
                />
              )
            ) : null}
            <h2 style={{ marginTop: '1rem' }}>
              Page {p.pageNumber}: {p.title}
            </h2>
            <p style={{ fontSize: '1.1rem', lineHeight: 1.6 }}>{p.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
