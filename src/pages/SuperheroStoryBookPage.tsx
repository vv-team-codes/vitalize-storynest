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
  bookCostEstimate,
  bookTotalPages,
  storyPagesError,
  customPowerOrigin,
  extractCharacterTraits,
  isStoryPageOption,
  heroBackCoverPrompt,
  heroBackHeading,
  heroCoverPrompt,
  heroCoverSafePrompt,
  heroBookFileName,
  heroBookImageSlots,
  heroCoverSubtitle,
  heroBookTitle,
  heroChapters,
  heroDisplayName,
  heroPowerOrigins,
  heroSafePrompt,
  heroShortParagraph,
  heroStagePrompt,
  heroStoryboardSheetPrompt,
  heroStoryboardSheetSafePrompt,
  heroTitleLine,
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
import { IMAGE_PRICE_USD_ESTIMATE, storybookExtraReferences, withFaceCropReference } from '../data/storybookImages';
import { SMALL_PHOTO_WARNING, characterCropDataUrl, faceCropDataUrl, isSmallPhotoSize, photoSize } from '../engines/faceCrop';
import { DreamJobStoryBookPage } from './DreamJobStoryBookPage';
import { buildSuperheroPdf } from '../engines/superheroPdf';
import { buildSuperheroProject } from '../engines/superheroProject';
import { fetchStoryboardStory } from '../engines/storyBrain';
import { planStoryboardBatches, sliceStoryboardGrid } from '../engines/storyboardGrid';
import {
  downscaleDataUrl,
  realImageErrorText,
  submitRealImage,
  waitForRealImage,
  type RealImageError,
} from '../engines/realImage';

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
const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
// Book structure (16 Dec 2026): front cover + typed story pages
// (5-15) + back cover. Dedication/About removed. Front and back
// covers each get their OWN generated image, so generated images
// = story pages + 2 and credits say so (5 story = 7 ≈ $0.47).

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
  const [storyboardSheets, setStoryboardSheets] = useState<string[]>([]);
  const [customStoryPages, setCustomStoryPages] = useState<({ heading: string; text: string } | null)[]>([]);
  const [customBackBlurb, setCustomBackBlurb] = useState<string>('');
  const [matchingStory, setMatchingStory] = useState(false);
  // Legacy saved book with no cover pictures: reader/PDF fall back
  // to different chapter pictures so the old book still opens.
  const [legacyCovers, setLegacyCovers] = useState(false);
  const [making, setMaking] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0); // 0 front cover, 1..story, story+1 back cover
  const [downloading, setDownloading] = useState(false);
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
    () => (hero ? heroChapters(hero, powerSelection, storyPages, gender) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hero, powerPath, customIdea, resolvedPowerPath, storyPages, gender],
  );
  const characterTraits = useMemo(() => extractCharacterTraits(pictureNotesText), [pictureNotesText]);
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
    setStoryboardSheets([]);
    setCustomStoryPages([]);
    setCustomBackBlurb('');
    setMatchingStory(false);
    setLegacyCovers(false);
    setError('');
    setPage(0);
  };

  const externalPhotoRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (externalPhotoRef.current === externalPhoto) return;
    externalPhotoRef.current = externalPhoto;
    if (!externalPhoto && loadedProjectRef.current) return;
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
    setImages(imgs);
    setStageStates(imgs.map((img) => (img ? 'done' : 'waiting')));
    const savedCover = saved.superhero.coverImageDataUrl || null;
    const savedBack = saved.superhero.backCoverImageDataUrl || null;
    setCoverImage(savedCover);
    setBackCoverImage(savedBack);
    setCoverState(savedCover ? 'done' : 'waiting');
    setBackCoverState(savedBack ? 'done' : 'waiting');
    setStoryboardSheets(saved.superhero.storyboardSheets || []);
    setCustomStoryPages(saved.superhero.customChapters || []);
    setCustomBackBlurb(saved.superhero.customBackBlurb || '');
    setLegacyCovers(!savedCover || !savedBack);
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

  const cropChainRefs = async (
    refs: string[],
    targetOutfit: 'normal' | 'suit',
    suitAnchor?: string | null,
  ): Promise<string[]> => {
    const picked = targetOutfit === 'suit' && suitAnchor
      ? refs.map((r, i) => (i === refs.length - 1 && refs.length > 1 ? suitAnchor : r))
      : refs;
    const cropped = await Promise.all(
      picked.map((r, i) => {
        const mode: 'face' | 'suit' = targetOutfit === 'suit' && i === picked.length - 1 && (picked.length > 1 || r === suitAnchor) ? 'suit' : 'face';
        return characterCropDataUrl(r, mode);
      }),
    );
    return cropped.filter((r): r is string => Boolean(r));
  };

  const firstSuitImage = (current: (string | null)[], chapterList = chapters): string | null => {
    const idx = chapterList.findIndex((c) => c.outfit === 'suit');
    return idx >= 0 ? (current[idx] || null) : null;
  };

  const makeStage = async (index: number, current: (string | null)[], chapterList = chapters): Promise<string | null> => {
    if (!hero) return null;
    // REFERENCE CHAIN: original photo + tight face crop + cropped character/suit anchor
    // (never full wide scenes that bleed backgrounds or duplicate the hero).
    const rawRefs = storybookExtraReferences(current, index, (k) => chapterList[k].outfit).filter((r) => r !== photo);
    const croppedRefs = await cropChainRefs(rawRefs, chapterList[index].outfit, firstSuitImage(current, chapterList));
    const extra = withFaceCropReference(await faceCropDataUrl(photo), croppedRefs, photo);
    const attempt = async (prompt: string) => {
      const submitted = await submitRealImage({
        prompt,
        aspectRatio: '3:4',
        referenceImage: photo,
        extraReferences: extra.length ? extra : undefined,
        requireReference: true,
      });
      if ('error' in submitted) return { error: submitted.error as RealImageError };
      return waitForRealImage(submitted.jobId, () => {}, () => cancelRef.current);
    };
    let result = await attempt(heroStagePrompt(hero, chapterList[index], gender, index, chapterList.length, childName.trim() || 'the child', characterTraits));
    if ('error' in result && result.error !== 'cancelled') {
      // Safe-prompt auto-retry: original costume wording, no hero name.
      result = await attempt(heroSafePrompt(hero, chapterList[index], gender, index, chapterList.length, childName.trim() || 'the child', characterTraits));
    }
    if ('error' in result) {
      if (result.error !== 'cancelled') setError(realImageErrorText(result.error));
      return null;
    }
    try {
      return await downscaleDataUrl(result.image, 1024);
    } catch {
      return result.image;
    }
  };

  /** Generate the front/back cover's OWN picture (after the story,
   * so a suit chapter can anchor the same suit/face). */
  const makeCover = async (
    kind: 'cover' | 'back',
    current: (string | null)[],
    chapterList = chapters,
  ): Promise<string | null> => {
    if (!hero) return null;
    // REFERENCE CHAIN: original photo + tight face crop + cropped face/suit anchor
    // (never full flooded-street scenes on the covers).
    const rawRefs = storybookExtraReferences(current, current.length, (k) => chapterList[k].outfit).filter((r) => r !== photo);
    const croppedRefs = await cropChainRefs(rawRefs, 'suit', firstSuitImage(current, chapterList));
    const extra = withFaceCropReference(await faceCropDataUrl(photo), croppedRefs, photo);
    const attempt = async (prompt: string) => {
      const submitted = await submitRealImage({
        prompt,
        aspectRatio: '3:4',
        referenceImage: photo,
        extraReferences: extra.length ? extra : undefined,
        requireReference: true,
      });
      if ('error' in submitted) return { error: submitted.error as RealImageError };
      return waitForRealImage(submitted.jobId, () => {}, () => cancelRef.current);
    };
    let result = await attempt(kind === 'cover' ? heroCoverPrompt(hero, gender, characterTraits) : heroBackCoverPrompt(hero, gender, characterTraits));
    if ('error' in result && result.error !== 'cancelled') {
      result = await attempt(heroCoverSafePrompt(hero, gender, kind, characterTraits));
    }
    if ('error' in result) {
      if (result.error !== 'cancelled') setError(realImageErrorText(result.error));
      return null;
    }
    try {
      return await downscaleDataUrl(result.image, 1024);
    } catch {
      return result.image;
    }
  };

  const saveToCreations = (
    current: (string | null)[],
    effectivePath: PowerPath = resolvedPowerPath || powerPath,
    cover: string | null = coverImage,
    back: string | null = backCoverImage,
    sheets: string[] = storyboardSheets,
    customChapters: ({ heading: string; text: string } | null)[] = customStoryPages,
    backBlurb: string = customBackBlurb,
  ) => {
    if (!hero || (!current.some(Boolean) && !cover && !back)) return;
    saveProject(
      buildSuperheroProject({
        id: projectIdRef.current,
        hero,
        childName,
        gender,
        powerPath: effectivePath,
        powerIdea: effectivePath === CUSTOM_POWER_ID ? sanitizeCustomPowerIdea(customIdea) : undefined,
        storyPages,
        photo,
        images: current,
        coverImage: cover,
        backCoverImage: back,
        storyboardSheets: sheets,
        customChapters,
        customBackBlurb: backBlurb,
        createdAt: projectCreatedAtRef.current,
        updatedAt: new Date().toISOString(),
      }),
    );
  };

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

  const generate = async () => {
    if (makingRef.current) return; // never two paid runs at once
    const errors = validateForm();
    setFormErrors(errors);
    if (errors.length > 0 || !hero) {
      pushToast({ type: 'info', title: 'A few things are still needed', description: errors[0] || 'Choose a Marvel hero, a DC hero, or an occupation.' });
      return;
    }
    // Random idea: pick one of this hero's origins now, and say which.
    let effectivePath: PowerPath = powerPath;
    let effectiveChapters = chapters;
    if (powerPath === RANDOM_POWER_ID) {
      const picked = pickRandomPowerOrigin(hero);
      effectivePath = picked.id;
      setResolvedPowerPath(picked.id);
      setPickedOriginLabel(picked.label);
      effectiveChapters = heroChapters(hero, picked.id, storyPages, gender);
      pushToast({ type: 'info', title: 'Random idea picked', description: `${heroName}: ${picked.label}` });
    }
    cancelRef.current = false;
    makingRef.current = true;
    setMaking(true);
    setError('');
    const current = [...images];
    let cover = coverImage;
    let back = backCoverImage;
    const sheets = [...storyboardSheets];
    let nextCustomPages = [...customStoryPages];
    let nextBackBlurb = customBackBlurb;
    try {
      // 1) Master Storyboard Grid Pipeline (when starting fresh):
      //    Generates a 2K multi-panel visual sketch grid with the uploaded
      //    photo so every panel locks the exact child face & story sequence,
      //    slices it cleanly on canvas, and matches story text via vision.
      const isFreshRun = !cover && !back && current.every((img) => !img);
      if (isFreshRun) {
        const photoFaceCrop = await faceCropDataUrl(photo);
        const batches = planStoryboardBatches(storyPages);
        let suitAnchorCrop: string | null = null;
        for (let b = 0; b < batches.length; b++) {
          if (cancelRef.current) break;
          const batch = batches[b];
          for (const slot of batch.slots) {
            if (slot.kind === 'cover') setCoverState('making');
            else if (slot.kind === 'back') setBackCoverState('making');
            else if (slot.chapterIndex !== undefined) {
              const ci = slot.chapterIndex;
              setStageStates((prev) => prev.map((s, k) => (k === ci ? 'making' : s)));
            }
          }
          const extraRefs = withFaceCropReference(
            photoFaceCrop,
            suitAnchorCrop ? [suitAnchorCrop] : [],
            photo,
          );
          const submitBatch = async (prompt: string) => {
            const submitted = await submitRealImage({
              prompt,
              aspectRatio: batch.aspectRatio,
              resolution: batch.resolution,
              referenceImage: photo,
              extraReferences: extraRefs.length ? extraRefs : undefined,
              requireReference: true,
            });
            if ('error' in submitted) return { error: submitted.error as RealImageError };
            return waitForRealImage(submitted.jobId, () => {}, () => cancelRef.current);
          };
          let sheetRes = await submitBatch(
            heroStoryboardSheetPrompt(hero, gender, effectiveChapters, batch.cols, batch.rows, batch.slots, characterTraits),
          );
          if ('error' in sheetRes && sheetRes.error !== 'cancelled') {
            sheetRes = await submitBatch(
              heroStoryboardSheetSafePrompt(hero, gender, effectiveChapters, batch.cols, batch.rows, batch.slots, characterTraits),
            );
          }
          if ('error' in sheetRes) {
            if (sheetRes.error !== 'cancelled') setError(realImageErrorText(sheetRes.error));
            break;
          }
          try {
            const previewSheet = await downscaleDataUrl(sheetRes.image, 1280).catch(() => sheetRes.image);
            if (batch.cols * batch.rows > 1) {
              sheets.push(previewSheet);
              setStoryboardSheets([...sheets]);
            }
            const sliced = await sliceStoryboardGrid(sheetRes.image, batch.cols, batch.rows, batch.slots.length);
            batch.slots.forEach((slot, sIdx) => {
              const panelImg = sliced[sIdx];
              if (!panelImg) return;
              if (slot.kind === 'cover') {
                cover = panelImg;
                setCoverImage(panelImg);
                setCoverState('done');
              } else if (slot.kind === 'back') {
                back = panelImg;
                setBackCoverImage(panelImg);
                setBackCoverState('done');
              } else if (slot.chapterIndex !== undefined) {
                const ci = slot.chapterIndex;
                current[ci] = panelImg;
                setStageStates((prev) => prev.map((s, k) => (k === ci ? 'done' : s)));
              }
            });
            setImages([...current]);
            setLegacyCovers(false);
            saveToCreations(current, effectivePath, cover, back, sheets, nextCustomPages, nextBackBlurb);
            if (!suitAnchorCrop) {
              const firstSuit = firstSuitImage(current, effectiveChapters) || cover;
              if (firstSuit) suitAnchorCrop = await characterCropDataUrl(firstSuit, 'suit');
            }
          } catch {
            // Slicing failed cleanly; fallback loop below generates any missing panels individually.
            break;
          }
          if (b < batches.length - 1) await sleep(3200);
        }
      }

      // 2) Fallback / retry loop: fills any missing story chapters, front cover, or back cover
      //    one by one (also powers "Continue my storybook" after partial runs).
      for (let i = 0; i < storyPages; i++) {
        if (cancelRef.current) break;
        if (current[i]) continue;
        setStageStates((prev) => prev.map((s, k) => (k === i ? 'making' : s)));
        const image = await makeStage(i, current, effectiveChapters);
        if (image) {
          current[i] = image;
          setImages([...current]);
          saveToCreations(current, effectivePath, cover, back, sheets, nextCustomPages, nextBackBlurb);
          setStageStates((prev) => prev.map((s, k) => (k === i ? 'done' : s)));
          setPage(i + 1);
        } else {
          setStageStates((prev) => prev.map((s, k) => (k === i ? 'failed' : s)));
          break;
        }
        await sleep(3200);
      }
      if (!cancelRef.current && current.every(Boolean) && !cover) {
        setCoverState('making');
        const image = await makeCover('cover', current, effectiveChapters);
        if (image) {
          cover = image;
          setCoverImage(image);
          setCoverState('done');
          setLegacyCovers(false);
          saveToCreations(current, effectivePath, cover, back, sheets, nextCustomPages, nextBackBlurb);
          setPage(0);
          await sleep(3200);
        } else {
          setCoverState('failed');
        }
      }
      if (!cancelRef.current && current.every(Boolean) && cover && !back) {
        setBackCoverState('making');
        const image = await makeCover('back', current, effectiveChapters);
        if (image) {
          back = image;
          setBackCoverImage(image);
          setBackCoverState('done');
          setLegacyCovers(false);
          saveToCreations(current, effectivePath, cover, back, sheets, nextCustomPages, nextBackBlurb);
          setPage(storyPages + 1);
        } else {
          setBackCoverState('failed');
        }
      }

      // 3) Story matching from the generated panels (when vision endpoint is available).
      if (!cancelRef.current && current.every(Boolean) && nextCustomPages.length !== storyPages) {
        setMatchingStory(true);
        try {
          const compactPanels = await Promise.all(
            (current as string[]).map((img) => downscaleDataUrl(img, 384).catch(() => img)),
          );
          const matched = await fetchStoryboardStory({
            panels: compactPanels,
            childName: childName.trim() || 'Little Hero',
            heroName,
            gender,
            chaptersMeta: effectiveChapters.map((c) => ({
              heading: c.heading,
              suitStatus: c.suitStatus,
              hint: c.scene,
            })),
          });
          if (matched) {
            nextCustomPages = matched.pages;
            nextBackBlurb = matched.backBlurb || '';
            setCustomStoryPages(nextCustomPages);
            setCustomBackBlurb(nextBackBlurb);
            saveToCreations(current, effectivePath, cover, back, sheets, nextCustomPages, nextBackBlurb);
          }
        } finally {
          setMatchingStory(false);
        }
      }

      if (current.every(Boolean) && cover && back) {
        setPage(0);
        pushToast({ type: 'success', title: 'Your superhero storybook is ready', description: 'Saved to My Creations. Read it below or download the PDF.' });
      }
    } finally {
      makingRef.current = false;
      setMaking(false);
    }
  };

  const downloadPdf = async () => {
    if (!hero || (!bookReady && !legacyReady)) return;
    setDownloading(true);
    try {
      const blob = await buildSuperheroPdf(
        hero,
        childName.trim(),
        gender,
        resolvedPowerPath || powerPath,
        images as string[],
        storyPages,
        sanitizeCustomPowerIdea(customIdea),
        { coverImage, backCoverImage },
        customStoryPages.length ? { chapters: customStoryPages, backBlurb: customBackBlurb || undefined } : undefined,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = heroBookFileName(childName);
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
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
                ? `Type ${MIN_STORY_PAGES} to ${MAX_STORY_PAGES} story pages. Front cover and back cover are always added, each with its own picture: ${storyPages} story pages = ${bookTotalPages(storyPages)} pages and ${totalImages} pictures total (front cover + ${storyPages} story + back cover), credits ~$${bookCostEstimate(storyPages).costUsd.toFixed(2)}.`
                : storyPagesError(typedStoryPages)}
            </span>
          </div>
        )}

        {smallPhoto && photo ? (<p className="field-hint" role="status" style={{ margin: 0 }}>{SMALL_PHOTO_WARNING}</p>) : null}
        {mode === 'none' ? (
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
                <Wand2 size={17} /> Generate storybook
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
            {photoProcessing
              ? 'Processing photo…'
              : matchingStory
              ? 'Writing story to match storyboard…'
              : making
              ? `Making picture ${Math.min(doneCount + 1, totalImages)} of ${totalImages}…`
              : doneCount > 0 && !bookReady
                ? 'Continue my storybook'
                : `Create ${heroName} storybook`}
            {bookReady ? ' — ready' : ` (Credits: ~$${((totalImages - doneCount) * IMAGE_PRICE_USD_ESTIMATE).toFixed(2)} for ${totalImages - doneCount} picture${totalImages - doneCount === 1 ? '' : 's'}: front cover + story + back cover)`}
          </button>
          {making && (
            <button type="button" className="btn btn-outline" onClick={() => { cancelRef.current = true; }}>
              Stop
            </button>
          )}
        </div>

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
        {error && !making && (
          <p style={{ color: 'var(--color-danger)', margin: 0 }} role="alert">
            {error} Finished pages are saved here — tap “Continue my storybook” to make only the missing pages.
          </p>
        )}
        </>
        )}
      </section>

      {mode === 'hero' && hero && doneCount > 0 && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', alignItems: 'center' }}>
          {storyboardSheets.length > 0 && (
            <details style={{ width: '100%', maxWidth: 560 }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
                Master Storyboard Sketch ({storyboardSheets.length} sheet{storyboardSheets.length === 1 ? '' : 's'})
              </summary>
              <div style={{ display: 'grid', gap: '0.5rem', marginTop: '0.5rem' }}>
                {storyboardSheets.map((sheet, idx) => (
                  <img
                    key={idx}
                    src={sheet}
                    alt={`Master storyboard sheet ${idx + 1}`}
                    style={{ width: '100%', borderRadius: 8, boxShadow: 'var(--shadow-sm)' }}
                  />
                ))}
              </div>
            </details>
          )}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {['Front Cover', ...chapters.map((c, idx) => customStoryPages[idx]?.heading || c.heading), 'Back Cover'].map((label, i) => (
              <button
                key={`${i}-${label}`}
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
            customStoryPages={customStoryPages}
            customBackBlurb={customBackBlurb}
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
              disabled={(!bookReady && !legacyReady) || downloading}
              onClick={() => void downloadPdf()}
            >
              <Download size={17} />
              {downloading ? 'Making PDF…' : bookReady || legacyReady ? 'Download PDF book' : `Download PDF (${doneCount}/${totalImages} pictures)`}
            </button>
          </div>
          {!bookReady && !legacyReady && (
            <p className="field-hint" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <BookOpen size={15} /> The PDF unlocks when all {totalImages} pictures are ready (front cover + {storyPages} story + back cover).
              <Sparkles size={15} />
            </p>
          )}
          {legacyReady && (
            <p className="field-hint">
              This older book has no separate cover pictures yet — it still opens and downloads.
              Tap “Continue my storybook” to generate its own front and back covers.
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
  customStoryPages?: ({ heading: string; text: string } | null)[];
  customBackBlurb?: string;
}> = ({ hero, name, gender, powerPath, storyPages, page, images, coverImage, backCoverImage, legacyCovers, customStoryPages, customBackBlurb }) => {
  const PAGES = storyChapterCount(storyPages);
  const heroName = heroDisplayName(hero, gender);
  const chapters = heroChapters(hero, powerPath || null, storyPages, gender);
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
          <div style={{ color: '#ffd13f', fontWeight: 800, fontSize: 'clamp(0.55rem, 1.7vw, 0.75rem)', letterSpacing: '0.2em' }}>
            A SUPERHERO ADVENTURE
          </div>
          <h3 style={{ color: '#fff', fontSize: 'clamp(1.7rem, 6vw, 2.6rem)', margin: '0.5rem 0 0', lineHeight: 1.1, textTransform: 'uppercase' }}>{child}</h3>
          <h3 style={{ color: '#ffd13f', fontSize: 'clamp(1.4rem, 5vw, 2.2rem)', margin: '0.15rem 0 0.5rem', lineHeight: 1.1, textTransform: 'uppercase' }}>{heroTitleLine(heroName)}</h3>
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
            {customBackBlurb?.trim() || (
              <>
                When trouble blocks the road and {child} is too small to help, a promise is made.
                Year by year, learning and kind hands build the way to becoming {heroName} — until
                the day everyone needs saving.
              </>
            )}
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
  const customPage = customStoryPages?.[i];
  return (
    <div style={{ ...frame, padding: '5% 6% 4.5%' }}>
      <div style={{ background: '#3a1c6b', borderRadius: 14, padding: '3.5% 5%', textAlign: 'center', flex: 'none' }}>
        <div style={{ color: '#ffd13f', fontWeight: 700, fontSize: 'clamp(0.52rem, 1.6vw, 0.68rem)', letterSpacing: '0.05em' }}>
          CHAPTER {i + 1} • POWER {chapter.power}% • {chapter.suitStatus.toUpperCase()}
        </div>
        <h3 style={{ color: '#fff', fontSize: 'clamp(1.1rem, 3.8vw, 1.6rem)', margin: '0.25rem 0 0' }}>{customPage?.heading || chapter.heading}</h3>
      </div>
      <p style={{ color: '#44506a', textAlign: 'center', fontSize: 'clamp(0.82rem, 2.7vw, 1rem)', lineHeight: 1.65, margin: '4% 1% 0', flex: 'none' }}>
        {customPage?.text || heroShortParagraph(chapter, child, heroName, gender)}
      </p>
      {illo(images[i], { flex: '1 1 auto', minHeight: 0, marginTop: '4%' })}
      <div style={{ marginTop: '3%', textAlign: 'center', color: '#8a94ab', fontSize: '0.7rem', flex: 'none' }}>
        {heroBookTitle(name, heroName)} • Story page {i + 1} of {PAGES} • Book page {i + 2} of {storyPages + 2}
      </div>
    </div>
  );
};
