import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Download, Sparkles, Wand2 } from 'lucide-react';
import { useEkiddy } from '../context/EkiddyContext';
import { DREAM_JOBS } from '../data/dreamJobs';
import {
  CUSTOM_IDEA_MAX,
  CUSTOM_POWER_ID,
  DEFAULT_STORY_PAGES,
  MAX_STORY_PAGES,
  MIN_STORY_PAGES,
  RANDOM_POWER_ID,
  SUPERHEROES,
  bookTotalPages,
  storyPagesError,
  customPowerOrigin,
  isStoryPageOption,
  heroBackHeading,
  heroBookFileName,
  heroBookImageSlots,
  heroCoverSubtitle,
  heroAction,
  heroBookTitle,
  heroChapters,
  heroSuitRule,
  heroProp,
  heroDisplayName,
  heroPowerOrigins,
  heroShortParagraph,
  inferGenderFromText,
  pickRandomPowerOrigin,
  resolvePowerOrigin,
  sanitizeCustomPowerIdea,
  storybookFormErrors,
  storyChapterCount,
  type HeroGender,
  type PowerPath,
  type Superhero,
} from '../data/superheroes';
import {
  STORYBOOK_ENGINE_VERSION,
  buildCharacterProfile,
  buildStoryBible,
  savedPagesReusable,
  validateStoryBible,
  type StoryBible,
} from '../data/storybookEngine';
import { SMALL_PHOTO_WARNING, faceCropDataUrl, isSmallPhotoSize, photoSize } from '../engines/faceCrop';
import { DreamJobStoryBookPage } from './DreamJobStoryBookPage';
import { buildSuperheroPdf } from '../engines/superheroPdf';
import {
  assignPanelEmotions, emotionForChapter, expressionForChapter, pdfButtonEnabled, pdfButtonHint, savedStoryboardPanelsUsable,
  storyboardButtonLabel, storyboardPlan, storyboardPrompt, ultraHdButtonLabel, ultraHdPanelCount, ultraHdPanels,
  type StoryboardPanel, type StoryboardPlan,
} from '../data/storyboardFlow';
import { buildStoryboardPdf, buildUltraHdStoryboardPdf, storyboardPictureCropUrls, storyboardPictureCropUrlsByKinds, type StoryboardPdfMeta } from '../engines/storyboardPdf';
import { generateUltraHdPanels } from '../engines/ultraHd';
import { HdImageDownloads } from '../components/common/HdImageDownloads';
import { ReadyFileDownload } from '../components/common/ReadyFileDownload';
import { prepareDownload, triggerDownload, type PreparedDownload } from '../engines/fileDownload';
import { GenerationProgress } from '../components/common/GenerationProgress';
import { generateStoryboardWithRetry } from '../engines/storyboardGenerate';
import { buildSuperheroProject } from '../engines/superheroProject';
import {
  realImageErrorText,
} from '../engines/realImage';
import {
  HYBRID_PLACEHOLDER, STORY_TEMPLATES, briefErrors, buildStoryBrief,
  approvedStoryPanels, buildContinuousStory, hybridTitle, templateById, validateHybridChapters,
  type HybridChapter, type StoryType,
} from '../data/hybridStory';

// Superhero Adventure Story Book (user, 15 Dec 2026): inside the
// Storybook page only. Three dropdowns — Marvel, DC, Occupations
// (occupations run the dream-job flow in this same section). Any photo:
// boy/girl recognised from the picture description when it says so,
// manual Boy/Girl toggle always available; dropdown names adapt
// (Iron Man -> Iron Girl, Superman -> Supergirl). Story in the
// child's voice, three paragraphs a page, passport-size photo,
// no blurred background, original hero symbol OK. Power options are
// character-specific and appear only after the hero is selected;
// chapters 1-5 normal dress only, suit first appears chapter 6.

type StageState = 'waiting' | 'making' | 'done' | 'failed';
// Book structure (16 Dec 2026): front cover + typed story pages
// (5-15) + back cover. Dedication/About removed. Front and back
// covers each get their OWN generated image, so generated images
// = story pages + 2 and credits say so (5 story = 7 ≈ $0.49).

export interface SuperheroStoryBookSectionProps {
  externalPhoto?: string;
  /** True while the dropped photo is uploading/processing above. */
  photoProcessing?: boolean;
  /** Boy/girl auto-detected from the uploaded photo, if recognised. */
  detectedGender?: HeroGender | null;
  /** Picture description text from the drop zone, for boy/girl recognition. */
  pictureNotesText?: string;
  initialChildName?: string;
  /** Occupation preselected (home-page career): opens occupation mode. */
  initialJobId?: string;
}

export const SuperheroStoryBookPage: React.FC<SuperheroStoryBookSectionProps> = ({
  externalPhoto,
  photoProcessing,
  detectedGender,
  pictureNotesText,
  initialChildName,
  initialJobId,
}) => {
  const { pushToast, saveProject, projects, editingProjectId } = useEkiddy();
  const [photo, setPhoto] = useState<string>(externalPhoto || '');
  // Nothing is auto-selected on arrival (user bug report, 15 Dec 2026:
  // Marvel showed Iron Man pre-chosen). The user picks one dropdown;
  // picking Marvel, DC or an Occupation clears the other two.
  const [heroId, setHeroId] = useState<string>('');
  const [childName, setChildName] = useState(initialChildName || '');
  // Boy/girl comes only from photo auto-recognition (Detected label
  // + small change option on the preview above) — no Boy/Girl
  // section in this form (user, 16 Dec 2026).
  const [gender, setGender] = useState<HeroGender>('boy');
  // Character-specific origin, chosen AFTER the hero (user,
  // 16 Dec 2026): nothing preselected, options belong to the hero.
  const [powerPath, setPowerPath] = useState<PowerPath>('');
  const [customIdea, setCustomIdea] = useState('');
  // Random idea resolves to a real origin at generation time.
  const [resolvedPowerPath, setResolvedPowerPath] = useState<PowerPath>('');
  const [pickedOriginLabel, setPickedOriginLabel] = useState('');
  // Manual story-page number box (user, 16 Dec 2026): type 5 to
  // 15 STORY pages; front + back covers are mandatory and each
  // gets its own generated picture (total pages/images = story+2).
  const [typedStoryPages, setTypedStoryPages] = useState<number>(DEFAULT_STORY_PAGES);
  const [pagesInput, setPagesInput] = useState<string>(String(DEFAULT_STORY_PAGES));
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [smallPhoto, setSmallPhoto] = useState(false);
  useEffect(() => { let live = true; if (!photo) { setSmallPhoto(false); return; } void photoSize(photo).then((d) => { if (live) setSmallPhoto(Boolean(d && isSmallPhotoSize(d.width, d.height))); }); return () => { live = false; }; }, [photo]);
  const pagesValid = isStoryPageOption(typedStoryPages);
  const storyPages = storyChapterCount(typedStoryPages);
  // ONE storybook generation option (user, 15 Dec 2026): Marvel / DC /
  // Occupations in a single section; occupation runs the dream-job
  // flow inside this same section, no separate Dream Job option.
  const [mode, setMode] = useState<'none' | 'hero' | 'occupation'>(initialJobId ? 'occupation' : 'none');
  const [occupationJobId, setOccupationJobId] = useState<string>(initialJobId || '');
  const [images, setImages] = useState<(string | null)[]>(Array(DEFAULT_STORY_PAGES).fill(null));
  const [stageStates, setStageStates] = useState<StageState[]>(Array(DEFAULT_STORY_PAGES).fill('waiting'));
  // Own generated cover pictures — never a repeated chapter image.
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [backCoverImage, setBackCoverImage] = useState<string | null>(null);
  const [coverState, setCoverState] = useState<StageState>('waiting');
  const [backCoverState, setBackCoverState] = useState<StageState>('waiting');
  // Legacy saved book with no cover pictures: reader/PDF fall back
  // to different chapter pictures so the old book still opens.
  const [legacyCovers, setLegacyCovers] = useState(false);
  const [making, setMaking] = useState(false);
  const [modelUsed, setModelUsed] = useState('');
  // Earlier storyboard-grid books: sheets/custom story kept & shown.
  const [storyboardSheets, setStoryboardSheets] = useState<string[]>([]);
  // Storyboard-first (17 Dec 2026): one grid image first, PDF after.
  const [storyboardImage, setStoryboardImage] = useState<string | null>(null);
  const [storyboardPlanState, setStoryboardPlanState] = useState<StoryboardPlan | null>(null);
  const [storyboardPanelsState, setStoryboardPanelsState] = useState<StoryboardPanel[] | null>(null);
  const [customStoryPages, setCustomStoryPages] = useState<{ heading: string; text: string }[]>([]);
  const [customBackBlurb, setCustomBackBlurb] = useState('');
  const [qcNote, setQcNote] = useState('');
  const [error, setError] = useState('');
  const [page, setPage] = useState(0); // 0 front cover, 1..story, story+1 back cover
  const [downloading, setDownloading] = useState(false);
  const [pdfReady, setPdfReady] = useState<PreparedDownload | null>(null);
  // Ultra HD per-panel pictures (approved cost 18 Dec 2026).
  const [ultraHdImages, setUltraHdImages] = useState<(string | null)[]>([]);
  const [ultraMaking, setUltraMaking] = useState(false);
  const [ultraProgress, setUltraProgress] = useState(0);
  const [ultraError, setUltraError] = useState('');
  // Hybrid templates + custom story (master task 18 Dec 2026).
  const [storyType, setStoryType] = useState<StoryType | ''>('');
  const [templateId, setTemplateId] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [previewChapters, setPreviewChapters] = useState<HybridChapter[]>([]);
  const [storyApproved, setStoryApproved] = useState(false);
  const [previewSeed, setPreviewSeed] = useState(0);
  const hybridActive = storyType !== '';
  const [procStatus, setProcStatus] = useState('');
  const [procStartedAt, setProcStartedAt] = useState<number | null>(null);
  const ultraMakingRef = useRef(false);
  const worldRef = useRef('');
  const cancelRef = useRef(false);
  // Synchronous double-run guard: a double-tap must never generate
  // (and pay for) the same book twice in parallel.
  const makingRef = useRef(false);
  const projectIdRef = useRef<string>(`superhero-${Date.now()}`);
  const projectCreatedAtRef = useRef<string>(new Date().toISOString());
  const loadedProjectRef = useRef<string>('');

  const hero: Superhero | null = useMemo(
    () => SUPERHEROES.find((h) => h.id === heroId) || null,
    [heroId],
  );
  const heroName = hero ? heroDisplayName(hero, gender) : '';
  const powerSelection = powerPath === CUSTOM_POWER_ID
    ? customPowerOrigin(customIdea)
    : powerPath === RANDOM_POWER_ID
      ? (resolvedPowerPath || null)
      : (powerPath || null);
  const chapters = useMemo(
    () => (hero ? heroChapters(hero, powerSelection, storyPages) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hero, powerPath, customIdea, resolvedPowerPath, storyPages],
  );
  const origins = hero ? heroPowerOrigins(hero) : [];
  const selectedOrigin = hero && powerPath && powerPath !== CUSTOM_POWER_ID && powerPath !== RANDOM_POWER_ID
    ? resolvePowerOrigin(hero, powerPath)
    : null;
  const storyDoneCount = images.filter(Boolean).length;
  const totalImages = storyPages + 2; // front cover + story + back cover
  const doneCount = storyDoneCount + (coverImage ? 1 : 0) + (backCoverImage ? 1 : 0);
  const bookReady = doneCount === totalImages;
  // Legacy book: all story pictures saved, no cover pictures yet.
  const legacyReady = legacyCovers && storyDoneCount === storyPages && !bookReady;

  const resetBook = (story: number = storyPages) => {
    projectIdRef.current = `superhero-${Date.now()}`;
    projectCreatedAtRef.current = new Date().toISOString();
    setImages(Array(storyChapterCount(story)).fill(null));
    setStageStates(Array(storyChapterCount(story)).fill('waiting'));
    setCoverImage(null);
    setBackCoverImage(null);
    setCoverState('waiting');
    setBackCoverState('waiting');
    setLegacyCovers(false);
    setStoryboardImage(null);
    setStoryboardPlanState(null);
    setStoryboardPanelsState(null);
    setUltraHdImages([]);
    setUltraProgress(0);
    setUltraError('');
    setError('');
    setPage(0);
  };

  const externalPhotoRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (externalPhotoRef.current === externalPhoto) return;
    externalPhotoRef.current = externalPhoto;
    // Re-adding the reference photo to a reopened saved book must
    // NOT reset it (18 Dec 2026 bug: Create PDF stayed disabled).
    if (loadedProjectRef.current) { if (externalPhoto) setPhoto(externalPhoto); return; }
    loadedProjectRef.current = '';
    setPhoto(externalPhoto || '');
    resetBook();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPhoto]);

  // Boy/girl from photo auto-recognition only; the small change
  // option on the preview updates detectedGender, which flows here.
  useEffect(() => {
    if (loadedProjectRef.current) return;
    const inferred = detectedGender || (pictureNotesText ? inferGenderFromText(pictureNotesText) : null);
    if (inferred) setGender(inferred);
  }, [detectedGender, pictureNotesText]);

  useEffect(() => {
    if (initialChildName) setChildName(initialChildName);
  }, [initialChildName]);

  useEffect(() => {
    if (initialJobId) { setHeroId(''); setOccupationJobId(initialJobId); setMode('occupation'); }
  }, [initialJobId]);

  // Reopening a saved dream-job book shows the occupation flow here,
  // with Marvel/DC cleared.
  useEffect(() => {
    if (!editingProjectId) return;
    const saved = projects.find((pr) => pr.id === editingProjectId && pr.dreamJob);
    if (saved?.dreamJob) {
      setHeroId('');
      setOccupationJobId(saved.dreamJob.jobId);
      setMode('occupation');
    }
  }, [editingProjectId, projects]);

  // Reopen a saved superhero book from My Creations.
  useEffect(() => {
    if (!editingProjectId || loadedProjectRef.current === editingProjectId) return;
    const saved = projects.find((pr) => pr.id === editingProjectId && pr.superhero);
    if (!saved?.superhero) return;
    loadedProjectRef.current = saved.id;
    projectIdRef.current = saved.id;
    projectCreatedAtRef.current = saved.createdAt;
    setOccupationJobId('');
    setMode('hero');
    setHeroId(saved.superhero.heroId);
    setChildName(saved.superhero.childName);
    setGender(saved.superhero.gender);
    // New books save storyPages; legacy books saved total pages
    // (old structure: story + cover/dedication/about/back = +4).
    const savedStory = saved.superhero.storyPages
      ?? (saved.superhero.totalPages ? saved.superhero.totalPages - 4 : DEFAULT_STORY_PAGES);
    const savedPages = Math.min(MAX_STORY_PAGES, Math.max(MIN_STORY_PAGES, savedStory));
    setTypedStoryPages(savedPages);
    setPagesInput(String(savedPages));
    const savedHero = SUPERHEROES.find((h) => h.id === saved.superhero!.heroId);
    if (saved.superhero.powerPath === CUSTOM_POWER_ID) {
      setPowerPath(CUSTOM_POWER_ID);
      setCustomIdea(saved.superhero.powerIdea || '');
    } else {
      setPowerPath(savedHero ? resolvePowerOrigin(savedHero, saved.superhero.powerPath).id : '');
    }
    if (saved.characterUploadDataUrl) setPhoto(saved.characterUploadDataUrl);
    const imgs: (string | null)[] = Array(savedPages).fill(null);
    for (const pg of saved.pages || []) {
      if (pg.pageNumber >= 1 && pg.pageNumber <= savedPages && pg.illustrationSvgDataUrl) {
        imgs[pg.pageNumber - 1] = pg.illustrationSvgDataUrl;
      }
    }
    const savedCover = saved.superhero.coverImageDataUrl || null;
    const savedBack = saved.superhero.backCoverImageDataUrl || null;
    const complete = imgs.every(Boolean) && Boolean(savedCover && savedBack);
    // Old-engine pages are never mixed into a Continue run: an
    // unfinished old book regenerates from the cover with the new
    // engine. A finished old book still opens and downloads.
    const reusable = savedPagesReusable(saved.superhero.engineVersion) || complete;
    setImages(reusable ? imgs : Array(savedPages).fill(null));
    setStageStates((reusable ? imgs : Array(savedPages).fill(null)).map((img) => (img ? 'done' : 'waiting')));
    setCoverImage(reusable ? savedCover : null);
    setBackCoverImage(reusable ? savedBack : null);
    setCoverState(reusable && savedCover ? 'done' : 'waiting');
    setBackCoverState(reusable && savedBack ? 'done' : 'waiting');
    setLegacyCovers(reusable && (!savedCover || !savedBack));
    setStoryboardSheets(saved.superhero.storyboardSheets || []);
    // Saved storyboard books stored WHOLE panels (baked banner/
    // title/paragraph inside the reader picture — user screenshot
    // 17 Dec 2026). Re-crop picture-only from the saved sheet:
    // free, no generation, preview + PDF both fixed.
    const savedSheet = saved.superhero.storyboardSheets?.length === 1
      ? saved.superhero.storyboardSheets[0] : null;
    if (savedSheet) {
      const plan = storyboardPlan(savedPages);
      setStoryboardImage(savedSheet);
      setStoryboardPlanState(plan);
      if (savedStoryboardPanelsUsable(saved.superhero.storyboardPanels, plan)) {
        setStoryboardPanelsState(saved.superhero.storyboardPanels!);
      } else if (savedHero) {
        // Panels were not saved with the sheet: rebuild contents
        // from story data so Create PDF works from the saved sheet.
        const sv = saved.superhero;
        const child = sv.childName;
        const name = heroDisplayName(savedHero, sv.gender);
        const power = sv.powerPath === CUSTOM_POWER_ID
          ? customPowerOrigin(sv.powerIdea || '')
          : resolvePowerOrigin(savedHero, sv.powerPath).id;
        const chs = heroChapters(savedHero, power, savedPages);
        const title = heroBookTitle(child, name);
        const raw: StoryboardPanel[] = [
          { kind: 'cover', banner: '', title: title.toUpperCase(),
            paragraph: heroCoverSubtitle(savedHero, sv.gender),
            scene: `the story ENDING scene: the same child in the final hero suit at the ending place, victorious, everyone safe and smiling, exactly as in the final chapter`,
            outfit: `hero suit: ${heroSuitRule(savedHero, sv.gender)}`, footer: `A storybook starring ${child}` },
          ...chs.map((c, i) => ({ kind: 'chapter' as const,
            expression: expressionForChapter(i, savedPages), emotion: emotionForChapter(i, savedPages).label,
            banner: `CHAPTER ${i + 1} - POWER ${c.power}% - ${c.suitStatus.toUpperCase()}`, title: c.heading,
            paragraph: heroShortParagraph(c, child, name, sv.gender), scene: c.scene,
            outfit: c.outfit === 'suit' ? `hero suit: ${heroSuitRule(savedHero, sv.gender)}` : 'normal everyday clothes only — NO hero suit, NO cape, NO armour, NO emblem yet; the suit comes only after the power/hammer reaches the hand',
            footer: `${title} - Story page ${i + 1} of ${savedPages}` })),
          ...(plan.hasBackPanel ? [{ kind: 'back' as const, banner: 'THE END',
            title: `${heroBackHeading(savedHero, sv.gender)} ${child}?`,
            paragraph: `When trouble came, ${child} learned, practised and helped everyone. A real hero has a kind heart.`,
            scene: `the same child in the hero suit waving kindly to the rescued people`,
            outfit: `hero suit: ${heroSuitRule(savedHero, sv.gender)}`, footer: 'ekiddy.com' }] : []),
        ];
        setStoryboardPanelsState(assignPanelEmotions(raw, saved.id));
      }
    }
    const savedUltra = saved.superhero.ultraHdImages || [];
    setUltraHdImages(savedUltra);
    setUltraProgress(savedUltra.filter(Boolean).length);
    if (savedSheet) {
      const plan = storyboardPlan(savedPages);
      const kinds = Array.from({ length: plan.panels }, (_, i) =>
        i === 0 ? 'cover' as const
          : plan.hasBackPanel && i === plan.panels - 1 ? 'back' as const
            : 'chapter' as const);
      void storyboardPictureCropUrlsByKinds(savedSheet, plan, kinds)
        .then((crops) => {
          setCoverImage(crops[0] || null);
          setImages(crops.slice(1, 1 + savedPages));
          if (plan.hasBackPanel) setBackCoverImage(crops[crops.length - 1] || null);
        })
        .catch(() => { /* keep saved images */ });
    }
    setCustomStoryPages(saved.superhero.customChapters || []);
    setCustomBackBlurb(saved.superhero.customBackBlurb || '');
    if (!reusable && !savedSheet) setError('This book was started with an older picture engine, so its finished pages will be remade from the cover for a consistent face.');
    setPage(0);
  }, [editingProjectId, projects]);

  const chooseHero = (id: string) => {
    // Marvel choice clears DC (same heroId state, other universe) and
    // Occupations; DC choice clears Marvel and Occupations.
    setOccupationJobId('');
    setMode('hero');
    setHeroId(id);
    setPowerPath(''); // origin options are per hero; choose after hero
    setCustomIdea('');
    setResolvedPowerPath('');
    setPickedOriginLabel('');
    setFormErrors([]);
    resetBook();
  };

  const chooseOccupation = (id: string) => {
    // Occupation choice clears Marvel and DC.
    setHeroId('');
    setPowerPath('');
    setCustomIdea('');
    setResolvedPowerPath('');
    setPickedOriginLabel('');
    setFormErrors([]);
    setOccupationJobId(id);
    setMode('occupation');
    resetBook();
  };

  const typeStoryPages = (raw: string) => {
    setPagesInput(raw);
    const story = raw.trim() === '' ? NaN : Number(raw);
    setTypedStoryPages(story);
    if (isStoryPageOption(story)) resetBook(story);
  };

  const storyBibleRef = useRef<StoryBible | null>(null);
  const validateForm = (): string[] => storybookFormErrors({
    hasPhoto: Boolean(photo),
    mode,
    heroChosen: Boolean(hero),
    occupationChosen: Boolean(occupationJobId),
    powerChoice: powerPath,
    customIdea,
    childName,
    storyPages: typedStoryPages,
  });

  const hybridHeroOverride = () => hero && storyType === 'superhero' ? {
    subject: heroName,
    world: `${heroName} world - places and props from this hero only`,
    prop: heroProp(hero, gender),
    outfitAfter: heroSuitRule(hero, gender),
  } : undefined;

  const currentBrief = () => buildStoryBrief({
    storyType: storyType || 'custom', templateId: templateId || null,
    customInstructions, language: 'English',
    chapterCount: storyPages, characterName: childName,
  });

  const makePreview = (seed = previewSeed) => {
    const brief = currentBrief();
    const errors = [...(!photo ? ['Add a reference photo first.'] : []), ...briefErrors(brief)];
    setFormErrors(errors);
    if (errors.length) { pushToast({ type: 'info', title: 'A few things are still needed', description: errors[0] }); return; }
    const chaptersPreview = buildContinuousStory(brief, seed, hybridHeroOverride()).chapters;
    const problems = validateHybridChapters(chaptersPreview, brief);
    if (problems.length) { setFormErrors(problems); return; }
    setPreviewChapters(chaptersPreview);
    setStoryApproved(false);
    pushToast({ type: 'success', title: 'Story preview ready', description: 'Read and edit the chapters, then approve the story before pictures are made.' });
  };

  const makeHybridStoryboard = async () => {
    if (makingRef.current) return;
    const brief = currentBrief();
    const errors = [...(!photo ? ['Add a reference photo first.'] : []), ...briefErrors(brief)];
    if (!storyApproved || previewChapters.length !== storyPages) {
      errors.push('Preview and approve the story first — pictures are made only from the approved story.');
    }
    const problems = previewChapters.length ? validateHybridChapters(previewChapters, brief) : [];
    setFormErrors([...errors, ...problems]);
    if (errors.length || problems.length) {
      pushToast({ type: 'info', title: 'Approve the story first', description: (errors[0] || problems[0]) });
      return;
    }
    const template = templateId ? templateById(templateId) : null;
    const title = hybridTitle(brief);
    const bible = buildStoryBible({
      childName: childName.trim(),
      characterType: template?.subject || brief.storyType,
      theme: brief.customInstructions || template?.label || 'A kind, brave adventure.',
      origin: template?.label || 'Custom story',
      costumeProgression: 'Normal dress until the story trigger, then the earned outfit consistently.',
      mainConflict: 'A challenge that needs courage, learning and kindness.',
      resolution: 'Everyone is safe and helped; the hero gives back.',
      importantObjects: previewChapters[0] ? [previewChapters[0].prop] : [],
      seeds: previewChapters.map((c) => ({
        title: c.heading, paragraph: c.paragraph, scene: c.scene,
        location: c.scene, outfitState: c.outfit,
        outfitPhase: c.outfitPhase, props: c.prop,
      })),
    });
    const storyProblems = validateStoryBible(bible, storyPages);
    if (storyProblems.length) { setError(`Story check failed before any picture was made: ${storyProblems[0]}`); return; }
    storyBibleRef.current = bible;
    setUltraHdImages([]); setUltraProgress(0); setUltraError('');
    cancelRef.current = false; makingRef.current = true; setMaking(true);
    setProcStartedAt(Date.now()); setProcStatus('Preparing your approved story…'); setError('');
    try {
      const plan = storyboardPlan(storyPages);
      const child = childName.trim();
      const rawPanels: StoryboardPanel[] = approvedStoryPanels({
        chapters: previewChapters, title, childName: child,
        hasBackPanel: plan.hasBackPanel,
        backOutfit: (previewChapters[previewChapters.length - 1]?.outfitPhase === 'earned' ? previewChapters[previewChapters.length - 1].outfit : (template?.outfitAfter || previewChapters[previewChapters.length - 1]?.outfit || 'normal everyday clothes')),
      });
      const panels = assignPanelEmotions(rawPanels, `${brief.storyType}-${templateId}-${child}-${Date.now()}`);
      worldRef.current = hero && brief.storyType === 'superhero'
        ? `${heroName} story world; ${heroSuitRule(hero, gender)}; custom instructions: ${brief.customInstructions || 'none'}`
        : `${template?.subject || brief.storyType} story world: ${template?.world || 'places from the approved custom story'}; custom instructions: ${brief.customInstructions || 'none'}`;
      const prompt = storyboardPrompt({ plan, childName: child, gender, panels, world: worldRef.current });
      const faceCrop = await faceCropDataUrl(photo);
      const result = await generateStoryboardWithRetry({
        prompt, aspectRatio: plan.aspectRatio, referenceImage: photo,
        extraReferences: faceCrop ? [faceCrop] : undefined,
        requireReference: true, storybook: true, storyboard: true,
        requestId: `${projectIdRef.current}-hybrid-storyboard-${Date.now()}`,
      }, { isCancelled: () => cancelRef.current, onStatus: setProcStatus });
      if ('error' in result) {
        setError(result.error !== 'cancelled'
          ? realImageErrorText(result.error, result.upstreamStatus, result.reason)
          : 'Stopped. No storyboard was saved — tap Create storyboard to try again.');
        return;
      }
      if (result.modelUsed) setModelUsed(result.modelUsed);
      setStoryboardImage(result.image);
      setStoryboardPlanState(plan);
      setStoryboardPanelsState(panels);
      setStoryboardSheets([result.image]);
      try {
        const sliced = await storyboardPictureCropUrls(result.image, plan, panels);
        setCoverImage(sliced[0] || null);
        setImages(sliced.slice(1, 1 + storyPages));
        setStageStates(sliced.slice(1, 1 + storyPages).map((img) => (img ? 'done' : 'waiting')));
        setBackCoverImage(plan.hasBackPanel ? sliced[sliced.length - 1] : null);
        saveProject({
          id: projectIdRef.current, type: 'book', title,
          idea: `Hybrid storybook: ${template?.label || 'Custom story'}${brief.customInstructions ? ` — ${brief.customInstructions}` : ''}`,
          status: 'draft', sharedToLibrary: false,
          createdAt: projectCreatedAtRef.current, updatedAt: new Date().toISOString(),
          heroName: child, template: 'hybrid-storybook',
          characterUploadDataUrl: photo,
          superhero: {
            heroId: hero?.id || `hybrid-${brief.storyType}`,
            heroName: template?.subject || 'Story Hero', universe: 'Hybrid',
            childName: child, gender, powerPath: templateId || 'custom',
            powerIdea: brief.customInstructions || undefined,
            storyPages, coverImageDataUrl: sliced[0] || undefined,
            backCoverImageDataUrl: (plan.hasBackPanel ? sliced[sliced.length - 1] : null) || undefined,
            engineVersion: STORYBOOK_ENGINE_VERSION,
            characterProfile: buildCharacterProfile({ photo, gender, description: pictureNotesText }),
            storyBible: bible, storyboardSheets: [result.image], storyboardPanels: panels,
            customChapters: previewChapters.map((c) => ({ heading: c.heading, text: c.paragraph })),
          },
          pages: sliced.slice(1, 1 + storyPages).flatMap((image, i) => image ? [{
            id: `${projectIdRef.current}-page-${i + 1}`, pageNumber: i + 1,
            title: previewChapters[i].heading, text: previewChapters[i].paragraph,
            illustrationPrompt: previewChapters[i].scene,
            illustrationSvgDataUrl: image, seed: i + 1,
          }] : []),
        });
      } catch { /* preview slice failed; storyboard + PDF still work */ }
      setPage(0);
      pushToast({ type: 'success', title: 'Storyboard ready', description: 'Check the storyboard, then tap Create PDF.' });
    } finally {
      makingRef.current = false; setMaking(false); setProcStatus(''); setProcStartedAt(null);
    }
  };


  const generate = async () => {
    if (makingRef.current) return; // never two paid runs at once
    const errors = validateForm();
    setFormErrors(errors);
    if (errors.length > 0 || !hero) {
      pushToast({ type: 'info', title: 'A few things are still needed', description: errors[0] || 'Choose a Marvel hero, a DC hero, or an occupation.' });
      return;
    }
    let effectivePath: PowerPath = powerPath;
    let effectiveChapters = chapters;
    if (powerPath === RANDOM_POWER_ID) {
      const picked = pickRandomPowerOrigin(hero);
      effectivePath = picked.id;
      setResolvedPowerPath(picked.id);
      setPickedOriginLabel(picked.label);
      effectiveChapters = heroChapters(hero, picked.id, storyPages);
      pushToast({ type: 'info', title: 'Random idea picked', description: `${heroName}: ${picked.label}` });
    }
    // STORY FIRST: complete story + Story Bible + scene plans are
    // built and validated BEFORE any image is generated.
    const origin = resolvePowerOrigin(hero, effectivePath === CUSTOM_POWER_ID ? customPowerOrigin(customIdea) : effectivePath);
    const bible = buildStoryBible({
      childName: childName.trim(),
      characterType: heroName,
      theme: 'A kind child earns the suit and rescues everyone.',
      origin: origin.label,
      costumeProgression: `Normal dress until the suit is ready, then the exact same suit: ${heroSuitRule(hero, gender)}.`,
      mainConflict: 'The flooded road traps people and the child cannot help yet.',
      resolution: 'Everyone is rescued and safe; the child keeps helping.',
      importantObjects: [heroProp(hero, gender)],
      seeds: effectiveChapters.map((c) => ({
        title: c.heading,
        paragraph: heroShortParagraph(c, childName.trim() || 'the child', heroName, gender),
        scene: c.scene,
        location: c.location,
        outfitState: c.outfit === 'suit' ? `hero suit: ${heroSuitRule(hero, gender)}` : 'normal everyday clothes from the photo',
        outfitPhase: c.outfit === 'suit' ? 'earned' as const : 'normal' as const,
        props: c.outfit === 'suit' ? heroProp(hero, gender) : 'none',
      })),
    });
    const storyProblems = validateStoryBible(bible, storyPages);
    if (storyProblems.length > 0) {
      setError(`Story check failed before any picture was made: ${storyProblems[0]}`);
      return;
    }
    storyBibleRef.current = bible;
    setUltraHdImages([]);
    setUltraProgress(0);
    setUltraError('');
    cancelRef.current = false;
    makingRef.current = true;
    setMaking(true);
    setProcStartedAt(Date.now());
    setProcStatus('Preparing your story…');
    setError('');
    setQcNote('');
    try {
      // STORYBOARD FIRST (17 Dec 2026): ONE grid image with cover +
      // chapter panels (+ back panel when it fills the grid). The
      // PDF is cropped from this image later — no direct book.
      const plan = storyboardPlan(storyPages);
      const child = childName.trim();
      const title = heroBookTitle(child, heroName);
      const rawPanels: StoryboardPanel[] = [
        {
          kind: 'cover', banner: '',
          expression: 'warm confident smile, brave young hero',
          title: title.toUpperCase(), // heroBookTitle dedupes: never "THOR THE THOR"
          paragraph: heroCoverSubtitle(hero, gender),
          scene: `the story ENDING scene: the same child in the final hero suit at the ending place at sunset, victorious, everyone safe and smiling, exactly as in the final chapter "${effectiveChapters[effectiveChapters.length - 1]?.heading}"`,
          outfit: `hero suit: ${heroSuitRule(hero, gender)}`,
          footer: `A storybook starring ${child}`,
        },
        ...effectiveChapters.map((c, i) => ({
          kind: 'chapter' as const,
          expression: expressionForChapter(i, storyPages),
          emotion: emotionForChapter(i, storyPages).label,
          banner: `CHAPTER ${i + 1} - POWER ${c.power}% - ${c.suitStatus.toUpperCase()}`,
          title: c.heading,
          paragraph: heroShortParagraph(c, child, heroName, gender),
          scene: c.scene,
          outfit: c.outfit === 'suit' ? `hero suit: ${heroSuitRule(hero, gender)}` : 'normal everyday clothes only — NO hero suit, NO cape, NO armour, NO emblem yet; the suit comes only after the power/hammer reaches the hand',
          continuity: {
            previousEnding: i > 0 ? effectiveChapters[i - 1].heading : 'The story begins here.',
            carryOver: `${child} continues the same story in ${c.location}; outfit state: ${c.suitStatus}.`,
            nextHook: i < effectiveChapters.length - 1 ? `Leads directly into: ${effectiveChapters[i + 1].heading}.` : 'Story ending; cover shows this ending scene.',
          },
          footer: `${title} - Story page ${i + 1} of ${storyPages} - Book page ${i + 2} of ${storyPages + 2}`,
        })),
        ...(plan.hasBackPanel ? [{
          kind: 'back' as const, banner: 'THE END',
          expression: 'warm confident smile, giving back',
          title: `${heroBackHeading(hero, gender)} ${child}?`,
          paragraph: `When trouble came, ${child} learned, practised and helped everyone. A real hero has a kind heart.`,
          scene: `the same child in the hero suit waving kindly to the rescued people at sunset`,
          outfit: `hero suit: ${heroSuitRule(hero, gender)}`,
          footer: 'ekiddy.com',
        }] : []),
      ];
      const panels = assignPanelEmotions(rawPanels, `${heroId}-${child}-${Date.now()}-${Math.random()}`);
      worldRef.current = `${heroName} — signature power: ${heroAction(hero, gender)}, signature prop: ${heroProp(hero, gender)}, suit: ${heroSuitRule(hero, gender)}; places and props from ${heroName}'s own world, not a generic village`;
      const prompt = storyboardPrompt({ plan, childName: child, gender, panels, world: `${heroName} — signature power: ${heroAction(hero, gender)}, signature prop: ${heroProp(hero, gender)}, suit: ${heroSuitRule(hero, gender)}; places and props from ${heroName}'s own world, not a generic village` });
      const faceCrop = await faceCropDataUrl(photo);
      const result = await generateStoryboardWithRetry({
        prompt,
        aspectRatio: plan.aspectRatio,
        referenceImage: photo,
        extraReferences: faceCrop ? [faceCrop] : undefined,
        requireReference: true,
        storybook: true,
        storyboard: true,
        requestId: `${projectIdRef.current}-storyboard-${Date.now()}`,
      }, {
        isCancelled: () => cancelRef.current,
        onStatus: setProcStatus,
      });
      if ('error' in result) {
        if (result.error !== 'cancelled') setError(realImageErrorText(result.error, result.upstreamStatus, result.reason));
        else setError('Stopped. No storyboard was saved — tap Create storyboard to try again.');
        return;
      }
      if (result.modelUsed) setModelUsed(result.modelUsed);
      setStoryboardImage(result.image);
      setStoryboardPlanState(plan);
      setStoryboardPanelsState(panels);
      setStoryboardSheets([result.image]);
      setProcStatus('Storyboard ready — preparing your preview…');
      // Slice panels for the reader preview + My Creations save.
      setProcStatus('Storyboard ready — preparing your preview…');
      try {
        const sliced = await storyboardPictureCropUrls(result.image, plan, panels);
        setCoverImage(sliced[0] || null);
        setCoverState(sliced[0] ? 'done' : 'waiting');
        const chapterImgs = sliced.slice(1, 1 + storyPages);
        setImages(chapterImgs);
        setStageStates(chapterImgs.map((img) => (img ? 'done' : 'waiting')));
        const backImg = plan.hasBackPanel ? sliced[sliced.length - 1] : null;
        setBackCoverImage(backImg);
        setBackCoverState(backImg ? 'done' : 'waiting');
        setLegacyCovers(false);
        saveProject(buildSuperheroProject({
          id: projectIdRef.current, hero, childName, gender,
          powerPath: effectivePath,
          powerIdea: effectivePath === CUSTOM_POWER_ID ? sanitizeCustomPowerIdea(customIdea) : undefined,
          storyPages, photo, images: chapterImgs,
          coverImage: sliced[0] || null, backCoverImage: backImg,
          createdAt: projectCreatedAtRef.current, updatedAt: new Date().toISOString(),
          engineVersion: STORYBOOK_ENGINE_VERSION,
          characterProfile: buildCharacterProfile({ photo, gender, description: pictureNotesText }),
          storyBible: bible, storyboardSheets: [result.image], storyboardPanels: panels,
        }));
      } catch { /* preview slice failed; storyboard + PDF still work */ }
      setPage(0);
      pushToast({ type: 'success', title: 'Storyboard ready', description: 'Check the storyboard. If it looks good, tap Create PDF — HD pictures are made automatically for the PDF.' });
    } finally {
      makingRef.current = false;
      setMaking(false);
      setProcStatus('');
      setProcStartedAt(null);
    }
  };

  // One meta for PDF + preview so they cannot diverge.
  const storyboardMeta: StoryboardPdfMeta | null = hybridActive ? {
    coverTitleLines: [hybridTitle(currentBrief()).toUpperCase()],
    backHeadingLines: ['THE END'],
    backBlurb: 'Dream, practise, be kind — that is the real superpower.',
    backTaglines: ['Be kind. Be brave.', 'Help everyone you can.'],
    childName: childName.trim(), language: 'English', approvedStory: true,
  } : hero ? {
    coverTitleLines: [heroBookTitle(childName.trim(), heroName).toUpperCase()],
    backHeadingLines: [heroBackHeading(hero, gender), `${childName.trim().toUpperCase()}?`],
    backBlurb: `When trouble came, ${childName.trim()} learned, practised and helped everyone. A real hero has a kind heart.`,
    backTaglines: ['Be kind. Be brave.', 'Help everyone you can.'], childName: childName.trim(),
  } : null;
  // Reader = SAME approved story as preview/PDF (24 Dec 2026: reader
  // showed heroChapters "My Voice"/rain template over a hybrid book,
  // especially after reopening from My Creations where storyType is
  // empty). Approved chapters win: live preview, then saved custom
  // chapters, then saved storyboard panels.
  const approvedReaderChapters: { heading: string; text: string }[] =
    previewChapters.length === storyPages
      ? previewChapters.map((c) => ({ heading: c.heading, text: c.paragraph }))
      : customStoryPages.length === storyPages
        ? customStoryPages
        : (storyboardPanelsState || []).filter((pn) => pn.kind === 'chapter')
            .map((pn) => ({ heading: pn.title, text: pn.paragraph }));
  const pdfTitle = hybridActive ? hybridTitle(currentBrief())
    : hero ? heroBookTitle(childName.trim(), heroName) : childName.trim();

  const ultraDoneCount = ultraHdImages.filter(Boolean).length;
  const saveUltraToCreations = (ultra: (string | null)[]) => {
    if (!storyboardImage || !storyboardPanelsState) return;
    const complete = ultra.length === ultraHdPanelCount(storyPages) && ultra.every(Boolean);
    if (hybridActive) {
      // Approved hybrid story is the single source: never rebuild
      // My Creations pages from heroChapters (My Voice...) over a
      // hybrid book (Ram Black Panther v2, 24 Dec 2026).
      const title = hybridTitle(currentBrief());
      saveProject({
        id: projectIdRef.current, type: 'book', title,
        idea: 'Hybrid storybook', status: complete ? 'completed' : 'draft',
        sharedToLibrary: false, createdAt: projectCreatedAtRef.current,
        updatedAt: new Date().toISOString(), heroName: childName.trim(),
        template: 'hybrid-storybook', characterUploadDataUrl: photo,
        superhero: {
          heroId: hero?.id || `hybrid-${storyType}`, heroName: heroName || 'Story Hero',
          universe: 'Hybrid', childName: childName.trim(), gender,
          powerPath: templateId || 'custom', powerIdea: customInstructions || undefined,
          storyPages, coverImageDataUrl: complete ? ultra[0] || undefined : coverImage || undefined,
          backCoverImageDataUrl: complete ? ultra[ultra.length - 1] || undefined : backCoverImage || undefined,
          engineVersion: STORYBOOK_ENGINE_VERSION,
          characterProfile: buildCharacterProfile({ photo, gender, description: pictureNotesText }),
          storyBible: storyBibleRef.current || undefined,
          storyboardSheets: [storyboardImage], storyboardPanels: storyboardPanelsState,
          ultraHdImages: ultra,
          customChapters: previewChapters.map((c) => ({ heading: c.heading, text: c.paragraph })),
        },
        pages: (complete ? ultra.slice(1, 1 + storyPages) : images).flatMap((image, i) => image ? [{
          id: `${projectIdRef.current}-page-${i + 1}`, pageNumber: i + 1,
          title: previewChapters[i]?.heading || `Chapter ${i + 1}`,
          text: previewChapters[i]?.paragraph || '',
          illustrationPrompt: previewChapters[i]?.paragraph || '',
          illustrationSvgDataUrl: image, seed: i + 1,
        }] : []),
      });
      return;
    }
    if (!hero) return;
    saveProject(buildSuperheroProject({
      id: projectIdRef.current, hero, childName, gender,
      powerPath: (resolvedPowerPath || powerPath) as PowerPath,
      powerIdea: powerPath === CUSTOM_POWER_ID ? sanitizeCustomPowerIdea(customIdea) : undefined,
      storyPages, photo,
      images: complete ? ultra.slice(1, 1 + storyPages) : images,
      coverImage: complete ? ultra[0] : coverImage,
      backCoverImage: complete ? ultra[ultra.length - 1] : backCoverImage,
      createdAt: projectCreatedAtRef.current, updatedAt: new Date().toISOString(),
      engineVersion: STORYBOOK_ENGINE_VERSION,
      characterProfile: buildCharacterProfile({ photo, gender, description: pictureNotesText }),
      storyBible: storyBibleRef.current || undefined,
      storyboardSheets: [storyboardImage], storyboardPanels: storyboardPanelsState,
      ultraHdImages: ultra,
    }));
  };

  const downloadUltraHdPdf = async () => {
    if (!storyboardImage || !storyboardPlanState || !storyboardPanelsState || !storyboardMeta) return;
    if (!photo && ultraHdImages.filter(Boolean).length !== storyPages + 2) {
      setUltraError('Add the reference photo above to create the PDF from this saved storyboard.');
      return;
    }
    if (ultraMakingRef.current) return;
    ultraMakingRef.current = true;
    setUltraMaking(true);
    setProcStartedAt(Date.now());
    setProcStatus('Making HD pictures for your PDF…');
    setUltraError('');
    cancelRef.current = false;
    try {
      const result = await generateUltraHdPanels({
        storyboardImage, plan: storyboardPlanState, panels: storyboardPanelsState,
        storyPages, childName: childName.trim(), gender, photo,
        projectId: projectIdRef.current, world: worldRef.current || undefined,
        existing: ultraHdImages,
        isCancelled: () => cancelRef.current,
        onPanelDone: (imgs, doneCount) => {
          setUltraHdImages(imgs);
          setUltraProgress(doneCount);
          saveUltraToCreations(imgs);
        },
        onProgress: (doneCount) => setUltraProgress(doneCount),
        onStatus: setProcStatus,
      });
      setUltraHdImages(result.images);
      setUltraProgress(result.images.filter(Boolean).length);
      if ('error' in result) { setUltraError(result.error); return; }
      if (result.modelUsed) setModelUsed(result.modelUsed);
      saveUltraToCreations(result.images);
      setCoverImage(result.images[0]);
      setImages(result.images.slice(1, 1 + storyPages));
      setBackCoverImage(result.images[result.images.length - 1]);
      setProcStatus('HD pictures ready — building your PDF…');
      const blob = await buildUltraHdStoryboardPdf(
        result.images, storyboardPlanState, pdfTitle,
        ultraHdPanels(storyboardPanelsState, storyPages), storyboardMeta,
      );
      const prepared = prepareDownload(blob, heroBookFileName(childName));
      setPdfReady(prepared);
      triggerDownload(prepared);
      pushToast({ type: 'success', title: 'PDF ready — tap Download below', description: 'If it does not start, tap the green Download link. Re-download is free.' });
    } catch {
      setUltraError('PDF could not be made. Finished HD pictures are saved — tap Resume Create PDF to retry only the remaining ones.');
    } finally {
      ultraMakingRef.current = false;
      setUltraMaking(false);
      setProcStatus('');
      setProcStartedAt(null);
    }
  };

  const downloadPdf = async () => {
    if ((!hero && !hybridActive) || (!storyboardImage && !bookReady && !legacyReady)) return;
    setDownloading(true);
    try {
      const blob = storyboardImage && storyboardPlanState && storyboardPanelsState && storyboardMeta
        ? await buildStoryboardPdf(storyboardImage, storyboardPlanState, pdfTitle, storyboardPanelsState, storyboardMeta)
        : await buildSuperheroPdf(hero!, childName.trim(), gender, resolvedPowerPath || powerPath, images as string[], storyPages, sanitizeCustomPowerIdea(customIdea), { coverImage, backCoverImage }, customStoryPages.length ? { chapters: customStoryPages, backBlurb: customBackBlurb || undefined } : undefined);
      const prepared = prepareDownload(blob, heroBookFileName(childName));
      setPdfReady(prepared);
      triggerDownload(prepared);
    } catch {
      pushToast({ type: 'error', title: 'PDF could not be made', description: 'Please try the download again.' });
    } finally {
      setDownloading(false);
    }
  };

  const heroDropdown = (universe: 'Marvel' | 'DC') => (
    <div className="field-group" style={{ flex: '1 1 200px' }}>
      <label className="field-label" htmlFor={`hero-${universe}`}>{universe} heroes</label>
      <select
        id={`hero-${universe}`}
        className="select"
        style={{ width: '100%' }}
        value={mode === 'hero' && hero?.universe === universe ? heroId : ''}
        onChange={(e) => { if (e.target.value) chooseHero(e.target.value); }}
      >
        <option value="">{`Choose a ${universe} hero…`}</option>
        {SUPERHEROES.filter((h) => h.universe === universe).map((h) => (
          <option key={h.id} value={h.id}>{heroDisplayName(h, gender)}</option>
        ))}
      </select>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div>
          <h2 style={{ fontSize: 'clamp(1.25rem, 2vw, 1.7rem)', fontWeight: 800, margin: 0 }}>
            Story Book Generation
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', margin: '0.25rem 0 0' }}>
            Using the reference picture above, pick a Marvel or DC hero for a superhero
            adventure, or an occupation for the dream-job journey — add the name and
            create the storybook.
          </p>
        </div>

        <div className="field-label">Choose one * <span className="field-hint">(Marvel, DC, or Occupations — one is mandatory)</span></div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {heroDropdown('Marvel')}
          {heroDropdown('DC')}
          <div className="field-group" style={{ flex: '1 1 200px' }}>
            <label className="field-label" htmlFor="hero-occupations">Occupations</label>
            <select
              id="hero-occupations"
              className="select"
              style={{ width: '100%' }}
              value={mode === 'occupation' ? occupationJobId : ''}
              onChange={(e) => { if (e.target.value) chooseOccupation(e.target.value); }}
            >
              <option value="">Choose a dream job…</option>
              {DREAM_JOBS.map((j) => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>
            <span className="field-hint">Occupations make the dream-job storybook here.</span>
          </div>
        </div>

        {(
          <div className="field-group" style={{ maxWidth: 320 }}>
            <label className="field-label" htmlFor="heroStoryPages">How many story pages? *</label>
            <input
              id="heroStoryPages"
              className="input"
              type="number"
              inputMode="numeric"
              min={MIN_STORY_PAGES}
              max={MAX_STORY_PAGES}
              step={1}
              value={pagesInput}
              aria-invalid={!pagesValid}
              onChange={(e) => typeStoryPages(e.target.value)}
            />
            <span className="field-hint" role={pagesValid ? undefined : 'alert'} style={pagesValid ? undefined : { color: 'var(--color-danger)' }}>
              {pagesValid
                ? `Type ${MIN_STORY_PAGES} to ${MAX_STORY_PAGES} story pages. Front cover and back cover are always added, each with its own picture: ${storyPages} story pages = ${bookTotalPages(storyPages)} pages and ${totalImages} pictures total (front cover + ${storyPages} story + back cover), One storyboard image with cover + ${storyPages} chapter panels${storyboardPlan(storyPages).hasBackPanel ? ' + back cover panel' : ''} is created first (Credits: ~$0.07). Then one Create PDF button automatically makes every picture in HD for the PDF (credits shown on the button).`
                : storyPagesError(typedStoryPages)}
            </span>
          </div>
        )}

        {smallPhoto && photo ? (<p className="field-hint" role="status" style={{ margin: 0 }}>{SMALL_PHOTO_WARNING}</p>) : null}

        {/* Hybrid templates + custom story (master task 18 Dec 2026) */}
        <div style={{ border: '1px solid var(--color-border, #e5e0d5)', borderRadius: 12, padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <div className="field-label">Story type <span className="field-hint">(template, custom story, or both together)</span></div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div className="field-group" style={{ flex: '1 1 200px' }}>
              <label className="field-label" htmlFor="hybridStoryType">Category</label>
              <select id="hybridStoryType" className="select" style={{ width: '100%' }} value={storyType}
                onChange={(e) => { setStoryType(e.target.value as StoryType | ''); setTemplateId(''); setPreviewChapters([]); setStoryApproved(false); if (e.target.value) { setMode('none'); setOccupationJobId(''); } }}>
                <option value="">Marvel / DC / Occupations (existing)</option>
                <option value="career">Career Journey</option>
                <option value="superhero">Superhero Adventure</option>
                <option value="fantasy">Fantasy Adventure</option>
                <option value="custom">Custom Story</option>
              </select>
            </div>
            {storyType && storyType !== 'custom' && (
              <div className="field-group" style={{ flex: '1 1 200px' }}>
                <label className="field-label" htmlFor="hybridTemplate">Story template</label>
                <select id="hybridTemplate" className="select" style={{ width: '100%' }} value={templateId}
                  onChange={(e) => { setTemplateId(e.target.value); setPreviewChapters([]); setStoryApproved(false); }}>
                  <option value="">No template — custom text only</option>
                  {STORY_TEMPLATES.filter((x) => x.storyType === storyType).map((x) => (
                    <option key={x.id} value={x.id}>{x.label}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {hybridActive && (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="hybridCustom">Your custom story instructions</label>
                <textarea id="hybridCustom" className="input" rows={3} maxLength={1200}
                  value={customInstructions} placeholder={HYBRID_PLACEHOLDER}
                  onChange={(e) => { setCustomInstructions(e.target.value); setStoryApproved(false); }} />
                <span className="field-hint">Template + your instructions combine. No template? Your description alone creates the complete story.</span>
              </div>
              <div className="field-group" style={{ maxWidth: 320 }}>
                <label className="field-label" htmlFor="hybridChildName">Child’s name *</label>
                <input id="hybridChildName" className="input" value={childName} maxLength={30}
                  placeholder={gender === 'girl' ? 'e.g. Diya' : 'e.g. Ram'}
                  onChange={(e) => { setChildName(e.target.value); setStoryApproved(false); }} />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-outline" onClick={() => makePreview()}>Preview story</button>
                {previewChapters.length > 0 && (
                  <>
                    <button type="button" className="btn btn-outline" onClick={() => { const seed = previewSeed + 1; setPreviewSeed(seed); makePreview(seed); }}>Regenerate story</button>
                    <button type="button" className={storyApproved ? 'btn btn-primary' : 'btn btn-accent'}
                      onClick={() => { setStoryApproved(true); pushToast({ type: 'success', title: 'Story approved', description: 'Now Create storyboard will make pictures from this approved story.' }); }}>
                      {storyApproved ? 'Story approved ✓' : 'Approve story'}
                    </button>
                  </>
                )}
              </div>
              {previewChapters.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <strong>Story preview — edit any chapter, then approve. Pictures are made only after approval.</strong>
                  {previewChapters.map((c, i) => (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                      <input className="input" value={c.heading} aria-label={`Chapter ${i + 1} title`}
                        onChange={(e) => { setPreviewChapters(previewChapters.map((x, j) => j === i ? { ...x, heading: e.target.value } : x)); setStoryApproved(false); }} />
                      <textarea className="input" rows={3} value={c.paragraph} aria-label={`Chapter ${i + 1} story`}
                        onChange={(e) => { setPreviewChapters(previewChapters.map((x, j) => j === i ? { ...x, paragraph: e.target.value } : x)); setStoryApproved(false); }} />
                      <span className="field-hint">{c.milestone} {c.dialogue}</span>
                    </div>
                  ))}
                </div>
              )}
              {formErrors.length > 0 && (
                <ul role="alert" style={{ color: 'var(--color-danger)', margin: 0, paddingLeft: '1.1rem' }}>
                  {formErrors.map((e) => <li key={e}>{e}</li>)}
                </ul>
              )}
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary" disabled={making || photoProcessing || !storyApproved}
                  onClick={() => void makeHybridStoryboard()}>
                  <Wand2 size={17} /> {photoProcessing ? 'Processing photo…' : storyboardButtonLabel(making, Boolean(storyboardImage))}
                </button>
                <button type="button" className="btn btn-accent"
                  disabled={!pdfButtonEnabled(Boolean(storyboardImage), making, Boolean(photo), ultraDoneCount === storyPages + 2) || downloading || ultraMaking}
                  onClick={() => void (storyboardImage ? downloadUltraHdPdf() : downloadPdf())}>
                  <Download size={17} />
                  {ultraHdButtonLabel({ storyPages, doneCount: ultraDoneCount, making: ultraMaking, progressDone: ultraProgress })}
                </button>
                {(making || ultraMaking) && (
                  <button type="button" className="btn btn-outline" onClick={() => { cancelRef.current = true; setProcStatus('Stopping…'); }}>Stop</button>
                )}
              </div>
              {!storyApproved && <span className="field-hint">Preview and approve the story to enable Create storyboard.</span>}
              {pdfReady && <ReadyFileDownload prepared={pdfReady} label="PDF" />}
              {storyboardImage && (
                <div>
                  <strong>Storyboard — check every panel, then Create PDF.</strong>
                  <img src={storyboardImage} alt="Storyboard" style={{ width: '100%', borderRadius: 12, marginTop: '0.5rem' }} />
                </div>
              )}
              {(storyboardImage || ultraDoneCount > 0) && (
                <HdImageDownloads images={ultraHdImages} childName={childName.trim()} storyboardImage={storyboardImage} />
              )}
              {(making || ultraMaking) && (
                <GenerationProgress status={procStatus} startedAt={procStartedAt}
                  {...(ultraMaking ? { progressPct: (ultraProgress / (storyPages + 2)) * 100 } : {})}
                  onStop={() => { cancelRef.current = true; setProcStatus('Stopping…'); }} />
              )}
              {ultraError && !ultraMaking && <p style={{ color: 'var(--color-danger)', margin: 0 }} role="alert">{ultraError}</p>}
              {error && !making && <p style={{ color: 'var(--color-danger)', margin: 0 }} role="alert">{error}</p>}
            </>
          )}
        </div>

        {hybridActive ? null : mode === 'none' ? (
          <>
            <p className="field-hint" role="status" style={{ margin: 0 }}>
              Choose a Marvel hero, a DC hero, or an occupation above to start the storybook. *
            </p>
            {formErrors.length > 0 && (
              <ul role="alert" style={{ color: 'var(--color-danger)', margin: 0, paddingLeft: '1.1rem' }}>
                {formErrors.map((e) => <li key={e}>{e}</li>)}
              </ul>
            )}
            <div>
              <button type="button" className="btn btn-primary" onClick={() => void generate()}>
                <Wand2 size={17} /> {storyboardButtonLabel(false, false)}
              </button>
            </div>
          </>
        ) : mode === 'occupation' ? (
          <DreamJobStoryBookPage
            embedded
            bare
            externalPhoto={photo || externalPhoto}
            photoProcessing={photoProcessing}
            detectedGender={detectedGender}
            pictureNotesText={pictureNotesText}
            initialJobId={occupationJobId}
            initialChildName={childName || initialChildName}
            storyPages={typedStoryPages}
            onStoryPagesLoaded={(n) => { setTypedStoryPages(n); setPagesInput(String(n)); }}
          />
        ) : (
        <>
        <div className="field-group">
          <div className="field-label">How does {heroName} get the power? *</div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {origins.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`btn btn-sm ${powerPath === p.id ? 'btn-primary' : 'btn-outline'}`}
                aria-pressed={powerPath === p.id}
                title={p.hint}
                onClick={() => { setPowerPath(p.id); setResolvedPowerPath(''); setPickedOriginLabel(''); resetBook(); }}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              className={`btn btn-sm ${powerPath === RANDOM_POWER_ID ? 'btn-primary' : 'btn-outline'}`}
              aria-pressed={powerPath === RANDOM_POWER_ID}
              onClick={() => { setPowerPath(RANDOM_POWER_ID); setResolvedPowerPath(''); setPickedOriginLabel(''); resetBook(); }}
            >
              Random idea
            </button>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.45rem' }}>
            <input
              className="input"
              style={{ flex: '1 1 260px' }}
              value={customIdea}
              maxLength={CUSTOM_IDEA_MAX}
              placeholder="Or type your own idea, exactly how you imagine it…"
              aria-label="Your own power idea"
              aria-invalid={powerPath === CUSTOM_POWER_ID && !sanitizeCustomPowerIdea(customIdea)}
              onChange={(e) => { setCustomIdea(e.target.value); setPowerPath(CUSTOM_POWER_ID); setResolvedPowerPath(''); setPickedOriginLabel(''); }}
              onFocus={() => { if (customIdea) setPowerPath(CUSTOM_POWER_ID); }}
            />
          </div>
          <span className="field-hint">
            {powerPath === CUSTOM_POWER_ID
              ? (sanitizeCustomPowerIdea(customIdea)
                ? `Your idea will drive the story: “${sanitizeCustomPowerIdea(customIdea)}”`
                : 'Type your own kind, safe power idea in the box above.')
              : powerPath === RANDOM_POWER_ID
                ? (pickedOriginLabel ? `Random idea picked: ${pickedOriginLabel}` : `Random idea — one of the ${heroName} options will be picked when you generate.`)
                : selectedOrigin
                  ? selectedOrigin.hint
                  : `Options are only for ${heroName} — pick one, Random idea, or type your own.`}
            {' '}{`Normal dress first, suit first appears in chapter ${chapters.findIndex((c) => c.outfit === 'suit') + 1} of ${storyPages}.`}
          </span>
        </div>

        {formErrors.length > 0 && (
          <ul role="alert" style={{ color: 'var(--color-danger)', margin: 0, paddingLeft: '1.1rem' }}>
            {formErrors.map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="field-group" style={{ flex: '1 1 220px' }}>
            <label className="field-label" htmlFor="heroChildName">Child’s name *</label>
            <input
              id="heroChildName"
              className="input"
              value={childName}
              maxLength={30}
              placeholder={gender === 'girl' ? 'e.g. Diya' : 'e.g. Ram'}
              onChange={(e) => setChildName(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void generate()}
            disabled={making || photoProcessing}
            style={{ marginLeft: 'auto' }}
          >
            <Wand2 size={17} />
            {photoProcessing ? 'Processing photo…' : storyboardButtonLabel(making, Boolean(storyboardImage))}
          </button>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => void (storyboardImage ? downloadUltraHdPdf() : downloadPdf())}
            disabled={!pdfButtonEnabled(Boolean(storyboardImage), making, Boolean(photo), ultraDoneCount === storyPages + 2) || downloading || ultraMaking}
          >
            <Download size={17} />
            {ultraHdButtonLabel({ storyPages, doneCount: ultraDoneCount, making: ultraMaking, progressDone: ultraProgress })}
          </button>
          {(making || ultraMaking) && (
            <button type="button" className="btn btn-outline" onClick={() => { cancelRef.current = true; setProcStatus('Stopping…'); }}>
              Stop
            </button>
          )}
        </div>

        {pdfButtonHint(Boolean(storyboardImage), Boolean(photo), ultraDoneCount === storyPages + 2) && storyboardImage && (
          <p className="field-hint" role="status" style={{ margin: 0 }}>{pdfButtonHint(true, Boolean(photo), ultraDoneCount === storyPages + 2)}</p>
        )}
        {(making || doneCount > 0) && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }} aria-label="Storybook progress">
            <span className={`badge ${coverState === 'done' ? 'badge-success' : coverState === 'failed' ? 'badge-coral' : 'badge-neutral'}`}>
              {coverState === 'making' ? 'Making… ' : ''}Front Cover
            </span>
            {chapters.map((chapter, i) => (
              <span
                key={chapter.heading}
                className={`badge ${stageStates[i] === 'done' ? 'badge-success' : stageStates[i] === 'failed' ? 'badge-coral' : 'badge-neutral'}`}
              >
                {stageStates[i] === 'making' ? 'Making… ' : ''}{chapter.heading} · Power {chapter.power}%
              </span>
            ))}
            <span className={`badge ${backCoverState === 'done' ? 'badge-success' : backCoverState === 'failed' ? 'badge-coral' : 'badge-neutral'}`}>
              {backCoverState === 'making' ? 'Making… ' : ''}Back Cover
            </span>
          </div>
        )}
        {storyboardImage ? (
          <div style={{ marginTop: '0.75rem' }}>
            <strong>Storyboard — check every panel. Okay? Tap Create PDF above — HD pictures are made automatically. Not okay? Regenerate storyboard.</strong>
            <img src={storyboardImage} alt="Storyboard" style={{ width: '100%', borderRadius: 12, marginTop: '0.5rem' }} />
          </div>
        ) : storyboardSheets.length > 0 && (
          <div style={{ marginTop: '0.75rem' }}>
            <strong>Storyboard (saved sheet)</strong>
            <div style={{ display: 'grid', gap: '0.5rem', marginTop: '0.5rem' }}>
              {storyboardSheets.map((sheet, idx) => (
                <img key={idx} src={sheet} alt={`Master storyboard sheet ${idx + 1}`} style={{ width: '100%', borderRadius: 12 }} />
              ))}
            </div>
          </div>
        )}
        {(storyboardImage || ultraDoneCount > 0) && (
          <HdImageDownloads images={ultraHdImages} childName={childName.trim()} storyboardImage={storyboardImage} />
        )}
        {(making || ultraMaking) && (
          <GenerationProgress
            status={procStatus}
            startedAt={procStartedAt}
            {...(ultraMaking ? { progressPct: (ultraProgress / (storyPages + 2)) * 100 } : {})}
            onStop={() => { cancelRef.current = true; setProcStatus('Stopping…'); }}
          />
        )}
        {ultraError && !ultraMaking && (
          <p style={{ color: 'var(--color-danger)', margin: 0 }} role="alert">{ultraError}</p>
        )}
        {(modelUsed || qcNote) && (
          <p className="field-hint" role="status" style={{ margin: 0 }}>
            {modelUsed ? `Picture model: ${modelUsed}. ` : ''}{qcNote}
          </p>
        )}
        {error && !making && (
          <p style={{ color: 'var(--color-danger)', margin: 0 }} role="alert">
            {error} No storyboard was made — please try Create storyboard again.
          </p>
        )}
        </>
        )}
      </section>

      {mode === 'hero' && hero && doneCount > 0 && (!hybridActive || approvedReaderChapters.length === storyPages) && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {['Front Cover', ...(approvedReaderChapters.length === storyPages ? approvedReaderChapters : chapters).map((c) => c.heading), 'Back Cover'].map((label, i) => (
              <button
                key={label}
                type="button"
                className={`btn btn-sm ${page === i ? 'btn-primary' : 'btn-outline'}`}
                disabled={i >= 1 && i <= storyPages && !images[i - 1]}
                onClick={() => setPage(i)}
              >
                {label}
              </button>
            ))}
          </div>

          <HeroBookPage
            hero={hero}
            name={childName.trim()}
            gender={gender}
            powerPath={resolvedPowerPath || powerPath}
            storyPages={storyPages}
            page={page}
            images={images}
            coverImage={coverImage}
            backCoverImage={backCoverImage}
            legacyCovers={legacyCovers}
            approvedChapters={approvedReaderChapters.length === storyPages ? approvedReaderChapters : undefined}
            approvedTitle={approvedReaderChapters.length === storyPages ? pdfTitle : undefined}
          />

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
              <ChevronLeft size={17} /> Previous
            </button>
            <button type="button" className="btn btn-outline" disabled={page === storyPages + 1} onClick={() => setPage(page + 1)}>
              Next <ChevronRight size={17} />
            </button>
            <button
              type="button"
              className="btn btn-accent"
              disabled={(!storyboardImage && !bookReady && !legacyReady) || (Boolean(storyboardImage) && !photo && ultraDoneCount !== storyPages + 2) || downloading || ultraMaking}
              onClick={() => void (storyboardImage ? downloadUltraHdPdf() : downloadPdf())}
            >
              <Download size={17} />
              {ultraHdButtonLabel({ storyPages, doneCount: ultraDoneCount, making: ultraMaking, progressDone: ultraProgress })}
            </button>
          </div>
          {!bookReady && !legacyReady && (
            <p className="field-hint" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <BookOpen size={15} /> Create the storyboard first — then Create PDF — HD pictures are made automatically for the PDF.
              <Sparkles size={15} />
            </p>
          )}
          {legacyReady && (
            <p className="field-hint">
              This older book has no separate cover pictures yet — it still opens and downloads.
              Create a storyboard to make a fresh book with its own cover panels.
            </p>
          )}
        </section>
      )}
    </div>
  );
};

/** One page: front cover + story pages + back cover (16 Dec 2026). */
const HeroBookPage: React.FC<{
  hero: Superhero;
  name: string;
  gender: HeroGender;
  powerPath: PowerPath;
  storyPages: number;
  page: number;
  images: (string | null)[];
  coverImage: string | null;
  backCoverImage: string | null;
  legacyCovers?: boolean;
  approvedChapters?: { heading: string; text: string }[];
  approvedTitle?: string;
}> = ({ hero, name, gender, powerPath, storyPages, page, images, coverImage, backCoverImage, legacyCovers, approvedChapters, approvedTitle }) => {
  const PAGES = storyChapterCount(storyPages);
  const heroName = heroDisplayName(hero, gender);
  const chapters = heroChapters(hero, powerPath || null, storyPages);
  const approved = approvedChapters && approvedChapters.length === storyPages ? approvedChapters : null;
  const slots = heroBookImageSlots(chapters);
  const child = name || 'Little Hero';
  const frame: React.CSSProperties = {
    width: 'min(100%, 560px)', aspectRatio: '210 / 297', borderRadius: 6,
    overflow: 'hidden', boxShadow: 'var(--shadow-lg)',
    fontFamily: 'Helvetica, Arial, sans-serif', display: 'flex', flexDirection: 'column',
    position: 'relative', background: '#fbf6ea',
  };
  const illo = (src: string | null, style: React.CSSProperties) => src ? (
    <img src={src} alt="" style={{ width: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block', ...style }} />
  ) : (
    <div style={{ width: '100%', display: 'grid', placeItems: 'center', color: '#44506a', background: '#efe6cf', textAlign: 'center', padding: '8%', ...style }}>
      This page is still being made…
    </div>
  );

  if (page === 0) {
    // Title safe zone: title block in its own sky band, illustration
    // below it — title can never overlay head/face/neck.
    return (
      <div style={frame}>
        <div style={{ background: 'linear-gradient(180deg, #3a1c6b, #14264d)', textAlign: 'center', padding: '6% 8% 5%', flex: 'none' }}>
          <h3 style={{ color: '#fff', fontSize: 'clamp(1.7rem, 6vw, 2.6rem)', margin: '0.5rem 0 0', lineHeight: 1.1, textTransform: 'uppercase' }}>{approvedTitle || heroBookTitle(child, heroName)}</h3>
          <p style={{ color: '#fff', fontStyle: 'italic', margin: 0 }}>{heroCoverSubtitle(hero, gender)}</p>
        </div>
        {illo(coverImage ?? (legacyCovers ? images[slots.cover] : null), { flex: '1 1 auto', minHeight: 0 })}
        <div style={{ background: '#3a1c6b', textAlign: 'center', padding: '3.5% 6%', color: '#fff', fontWeight: 700, flex: 'none' }}>
          A storybook starring {child}
        </div>
      </div>
    );
  }

  if (page === PAGES + 1) {
    // Back cover: illustration on top, text on cream panel below.
    return (
      <div style={frame}>
        {illo(backCoverImage ?? (legacyCovers ? images[slots.back] : null), { height: '56%', flex: 'none' })}
        <div style={{ flex: '1 1 auto', background: '#fbf6ea', textAlign: 'center', padding: '5% 8%', display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly' }}>
          <div>
            <div style={{ color: '#3a1c6b', fontWeight: 800, fontSize: 'clamp(1rem, 3.6vw, 1.45rem)', textTransform: 'uppercase' }}>{heroBackHeading(hero, gender).toLowerCase()}</div>
            <div style={{ color: '#c9932b', fontWeight: 800, fontSize: 'clamp(1rem, 3.6vw, 1.45rem)', textTransform: 'uppercase' }}>{child}?</div>
          </div>
          <p style={{ color: '#44506a', lineHeight: 1.65, margin: 0, fontSize: 'clamp(0.8rem, 2.6vw, 0.98rem)' }}>
            When trouble blocks the road and {child} is too small to help, a promise is made.
            Year by year, learning and kind hands build the way to becoming {heroName} — until
            the day everyone needs saving.
          </p>
          <p style={{ color: '#3a1c6b', fontStyle: 'italic', lineHeight: 1.6, margin: 0 }}>
            Because a real hero is not just strong.<br />A real hero has a kind heart.
          </p>
          <div style={{ color: '#8a94ab', fontWeight: 700, fontSize: '0.72rem' }}>ekiddy.com</div>
        </div>
      </div>
    );
  }

  const i = page - 1;
  const chapter = chapters[i];
  return (
    <div style={{ ...frame, padding: '5% 6% 4.5%' }}>
      <div style={{ background: '#3a1c6b', borderRadius: 14, padding: '3.5% 5%', textAlign: 'center', flex: 'none' }}>
        <div style={{ color: '#ffd13f', fontWeight: 700, fontSize: 'clamp(0.52rem, 1.6vw, 0.68rem)', letterSpacing: '0.05em' }}>
          {approved ? `CHAPTER ${i + 1}` : `CHAPTER ${i + 1} • POWER ${chapter.power}% • ${chapter.suitStatus.toUpperCase()}`}
        </div>
        <h3 style={{ color: '#fff', fontSize: 'clamp(1.1rem, 3.8vw, 1.6rem)', margin: '0.25rem 0 0' }}>{approved ? approved[i].heading : chapter.heading}</h3>
      </div>
      <p style={{ color: '#44506a', textAlign: 'center', fontSize: 'clamp(0.82rem, 2.7vw, 1rem)', lineHeight: 1.65, margin: '4% 1% 0', flex: 'none' }}>
        {approved ? approved[i].text : heroShortParagraph(chapter, child, heroName, gender)}
      </p>
      {illo(images[i], { flex: '1 1 auto', minHeight: 0, marginTop: '4%' })}
      <div style={{ marginTop: '3%', textAlign: 'center', color: '#8a94ab', fontSize: '0.7rem', flex: 'none' }}>
        {heroBookTitle(name, heroName)} - Story page {i + 1} of {PAGES} • Book page {i + 2} of {storyPages + 2}
      </div>
    </div>
  );
};
