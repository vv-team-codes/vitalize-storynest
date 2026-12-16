import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Download, Sparkles, Wand2 } from 'lucide-react';
import { useEkiddy } from '../context/EkiddyContext';
import { DREAM_JOBS } from '../data/dreamJobs';
import {
  CUSTOM_IDEA_MAX,
  CUSTOM_POWER_ID,
  DEFAULT_BOOK_PAGES,
  MAX_BOOK_PAGES,
  MIN_BOOK_PAGES,
  RANDOM_POWER_ID,
  SUPERHEROES,
  bookCostEstimate,
  bookPagesError,
  customPowerOrigin,
  isBookPageOption,
  heroBookFileName,
  heroBookTitle,
  heroChapters,
  heroDisplayName,
  heroPowerOrigins,
  heroSafePrompt,
  heroShortParagraph,
  heroStagePrompt,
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
import { DreamJobStoryBookPage } from './DreamJobStoryBookPage';
import { buildSuperheroPdf } from '../engines/superheroPdf';
import { buildSuperheroProject } from '../engines/superheroProject';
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
// Page-count option (user, 16 Dec 2026): total book pages selectable
// (6/7/8/9/10/12/14, default 14); story chapters = total - 4
// (cover/dedication/about/back reuse story pictures), and the
// estimated credit cost shown scales with the chapter count.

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
  // Manual page-count number box (user, 16 Dec 2026): type any
  // total from 5 to 15; prefilled with the current default 14.
  const [totalPages, setTotalPages] = useState<number>(DEFAULT_BOOK_PAGES);
  const [pagesInput, setPagesInput] = useState<string>(String(DEFAULT_BOOK_PAGES));
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const pagesValid = isBookPageOption(totalPages);
  const effectivePages = pagesValid ? totalPages : DEFAULT_BOOK_PAGES;
  const storyPages = storyChapterCount(effectivePages);
  // ONE storybook generation option (user, 15 Dec 2026): Marvel / DC /
  // Occupations in a single section; occupation runs the dream-job
  // flow inside this same section, no separate Dream Job option.
  const [mode, setMode] = useState<'none' | 'hero' | 'occupation'>(initialJobId ? 'occupation' : 'none');
  const [occupationJobId, setOccupationJobId] = useState<string>(initialJobId || '');
  const [images, setImages] = useState<(string | null)[]>(Array(storyChapterCount(DEFAULT_BOOK_PAGES)).fill(null));
  const [stageStates, setStageStates] = useState<StageState[]>(Array(storyChapterCount(DEFAULT_BOOK_PAGES)).fill('waiting'));
  const [making, setMaking] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0); // 0 cover, 1 dedication, then story, about, back cover
  const [downloading, setDownloading] = useState(false);
  const cancelRef = useRef(false);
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
    () => (hero ? heroChapters(hero, powerSelection, effectivePages) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hero, powerPath, customIdea, resolvedPowerPath, effectivePages],
  );
  const origins = hero ? heroPowerOrigins(hero) : [];
  const selectedOrigin = hero && powerPath && powerPath !== CUSTOM_POWER_ID && powerPath !== RANDOM_POWER_ID
    ? resolvePowerOrigin(hero, powerPath)
    : null;
  const doneCount = images.filter(Boolean).length;
  const bookReady = doneCount === storyPages;

  const resetBook = (total: number = totalPages) => {
    projectIdRef.current = `superhero-${Date.now()}`;
    projectCreatedAtRef.current = new Date().toISOString();
    setImages(Array(storyChapterCount(total)).fill(null));
    setStageStates(Array(storyChapterCount(total)).fill('waiting'));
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
    const savedTotal = saved.superhero.totalPages ?? DEFAULT_BOOK_PAGES;
    setTotalPages(savedTotal);
    setPagesInput(String(savedTotal));
    const savedHero = SUPERHEROES.find((h) => h.id === saved.superhero!.heroId);
    if (saved.superhero.powerPath === CUSTOM_POWER_ID) {
      setPowerPath(CUSTOM_POWER_ID);
      setCustomIdea(saved.superhero.powerIdea || '');
    } else {
      setPowerPath(savedHero ? resolvePowerOrigin(savedHero, saved.superhero.powerPath).id : '');
    }
    if (saved.characterUploadDataUrl) setPhoto(saved.characterUploadDataUrl);
    const imgs: (string | null)[] = Array(storyChapterCount(savedTotal)).fill(null);
    for (const pg of saved.pages || []) {
      if (pg.pageNumber >= 1 && pg.pageNumber <= storyChapterCount(savedTotal) && pg.illustrationSvgDataUrl) {
        imgs[pg.pageNumber - 1] = pg.illustrationSvgDataUrl;
      }
    }
    setImages(imgs);
    setStageStates(imgs.map((img) => (img ? 'done' : 'waiting')));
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

  const typeTotalPages = (raw: string) => {
    setPagesInput(raw);
    const total = raw.trim() === '' ? NaN : Number(raw);
    setTotalPages(total);
    if (isBookPageOption(total)) resetBook(total);
  };

  const makeStage = async (index: number, current: (string | null)[], chapterList = chapters): Promise<string | null> => {
    if (!hero) return null;
    // Continuity reference: nearest earlier page with the SAME outfit
    // state (normal dress ch.1-5 / suit ch.6-10). Never pass a suit
    // page as reference for a normal-dress chapter — that put the
    // suit on from chapter 1 (Ram book, 16 Dec 2026).
    let extra: string | undefined;
    for (let k = index - 1; k >= 0; k--) {
      if (current[k] && chapterList[k].outfit === chapterList[index].outfit) { extra = current[k]!; break; }
    }
    const attempt = async (prompt: string) => {
      const submitted = await submitRealImage({
        prompt,
        aspectRatio: '3:4',
        referenceImage: photo,
        extraReferences: extra && extra !== photo ? [extra] : undefined,
        requireReference: true,
      });
      if ('error' in submitted) return { error: submitted.error as RealImageError };
      return waitForRealImage(submitted.jobId, () => {}, () => cancelRef.current);
    };
    let result = await attempt(heroStagePrompt(hero, chapterList[index], gender, index, chapterList.length));
    if ('error' in result && result.error !== 'cancelled') {
      // Safe-prompt auto-retry: original costume wording, no hero name.
      result = await attempt(heroSafePrompt(hero, chapterList[index], gender, index, chapterList.length));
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

  const saveToCreations = (current: (string | null)[], effectivePath: PowerPath = resolvedPowerPath || powerPath) => {
    if (!hero || !current.some(Boolean)) return;
    saveProject(
      buildSuperheroProject({
        id: projectIdRef.current,
        hero,
        childName,
        gender,
        powerPath: effectivePath,
        powerIdea: effectivePath === CUSTOM_POWER_ID ? sanitizeCustomPowerIdea(customIdea) : undefined,
        totalPages: effectivePages,
        photo,
        images: current,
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
    totalPages,
  });

  const generate = async () => {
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
      effectiveChapters = heroChapters(hero, picked.id, effectivePages);
      pushToast({ type: 'info', title: 'Random idea picked', description: `${heroName}: ${picked.label}` });
    }
    cancelRef.current = false;
    setMaking(true);
    setError('');
    const current = [...images];
    try {
      for (let i = 0; i < storyPages; i++) {
        if (cancelRef.current) break;
        if (current[i]) continue;
        setStageStates((prev) => prev.map((s, k) => (k === i ? 'making' : s)));
        const image = await makeStage(i, current, effectiveChapters);
        if (image) {
          current[i] = image;
          setImages([...current]);
          saveToCreations(current, effectivePath);
          setStageStates((prev) => prev.map((s, k) => (k === i ? 'done' : s)));
          setPage(i + 2);
        } else {
          setStageStates((prev) => prev.map((s, k) => (k === i ? 'failed' : s)));
          break;
        }
        if (i < storyPages - 1) await sleep(3200);
      }
      if (current.every(Boolean)) {
        setPage(0);
        pushToast({ type: 'success', title: 'Your superhero storybook is ready', description: 'Saved to My Creations. Read it below or download the PDF.' });
      }
    } finally {
      setMaking(false);
    }
  };

  const downloadPdf = async () => {
    if (!hero || !bookReady) return;
    setDownloading(true);
    try {
      const blob = await buildSuperheroPdf(hero, childName.trim(), gender, resolvedPowerPath || powerPath, images as string[], effectivePages, sanitizeCustomPowerIdea(customIdea));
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

        {mode !== 'occupation' && (
          <div className="field-group" style={{ maxWidth: 320 }}>
            <label className="field-label" htmlFor="heroTotalPages">How many pages? *</label>
            <input
              id="heroTotalPages"
              className="input"
              type="number"
              inputMode="numeric"
              min={MIN_BOOK_PAGES}
              max={MAX_BOOK_PAGES}
              step={1}
              value={pagesInput}
              aria-invalid={!pagesValid}
              onChange={(e) => typeTotalPages(e.target.value)}
            />
            <span className="field-hint" role={pagesValid ? undefined : 'alert'} style={pagesValid ? undefined : { color: 'var(--color-danger)' }}>
              {pagesValid
                ? `Type ${MIN_BOOK_PAGES} to ${MAX_BOOK_PAGES} pages. ${totalPages} pages = ${storyPages} story page${storyPages === 1 ? '' : 's'} + cover, dedication, about and back cover.`
                : bookPagesError(totalPages)}
            </span>
          </div>
        )}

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
            {' '}{storyPages === 1
              ? 'One story page: the suit is ready and everyone is safe.'
              : `Normal dress first, suit first appears in chapter ${chapters.findIndex((c) => c.outfit === 'suit') + 1} of ${storyPages}.`}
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
              : making
              ? `Making page ${Math.min(doneCount + 1, storyPages)} of ${storyPages}…`
              : doneCount > 0 && !bookReady
                ? 'Continue my storybook'
                : `Create ${heroName} storybook`}
            {` (Credits: ~$${bookCostEstimate(pagesValid ? totalPages : Math.min(MAX_BOOK_PAGES, Math.max(MIN_BOOK_PAGES, Number.isFinite(totalPages) ? totalPages : DEFAULT_BOOK_PAGES))).costUsd.toFixed(2)})`}
          </button>
          {making && (
            <button type="button" className="btn btn-outline" onClick={() => { cancelRef.current = true; }}>
              Stop
            </button>
          )}
        </div>

        {(making || doneCount > 0) && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }} aria-label="Storybook progress">
            {chapters.map((chapter, i) => (
              <span
                key={chapter.heading}
                className={`badge ${stageStates[i] === 'done' ? 'badge-success' : stageStates[i] === 'failed' ? 'badge-coral' : 'badge-neutral'}`}
              >
                {stageStates[i] === 'making' ? 'Making… ' : ''}{chapter.heading} · Power {chapter.power}%
              </span>
            ))}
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
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {['Cover', 'Dedication', ...chapters.map((c) => c.heading), 'About the Author', 'Back Cover'].map((label, i) => (
              <button
                key={label}
                type="button"
                className={`btn btn-sm ${page === i ? 'btn-primary' : 'btn-outline'}`}
                disabled={i >= 2 && i <= storyPages + 1 && !images[i - 2]}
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
            totalPages={effectivePages}
            page={page}
            images={images}
          />

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
              <ChevronLeft size={17} /> Previous
            </button>
            <button type="button" className="btn btn-outline" disabled={page === storyPages + 3} onClick={() => setPage(page + 1)}>
              Next <ChevronRight size={17} />
            </button>
            <button
              type="button"
              className="btn btn-accent"
              disabled={!bookReady || downloading}
              onClick={() => void downloadPdf()}
            >
              <Download size={17} />
              {downloading ? 'Making PDF…' : bookReady ? 'Download PDF book' : `Download PDF (${doneCount}/${storyPages} pages)`}
            </button>
          </div>
          {!bookReady && (
            <p className="field-hint" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <BookOpen size={15} /> The PDF unlocks when all {storyPages} pages are ready.
              <Sparkles size={15} />
            </p>
          )}
        </section>
      )}
    </div>
  );
};

/** One page of the approved 14-page storybook (16 Dec 2026). */
const HeroBookPage: React.FC<{
  hero: Superhero;
  name: string;
  gender: HeroGender;
  powerPath: PowerPath;
  totalPages: number;
  page: number;
  images: (string | null)[];
}> = ({ hero, name, gender, powerPath, totalPages, page, images }) => {
  const PAGES = storyChapterCount(totalPages);
  const heroName = heroDisplayName(hero, gender);
  const chapters = heroChapters(hero, powerPath || null, totalPages);
  const child = name || 'Little Hero';
  const frame: React.CSSProperties = {
    width: 'min(100%, 560px)', aspectRatio: '210 / 297', borderRadius: 6,
    overflow: 'hidden', boxShadow: 'var(--shadow-lg)',
    fontFamily: 'Helvetica, Arial, sans-serif', display: 'flex', flexDirection: 'column',
    position: 'relative', background: '#fbf6ea',
  };
  const banner = (text: string) => (
    <div style={{ background: '#3a1c6b', borderRadius: 14, padding: '4.5% 5%', textAlign: 'center', flex: 'none' }}>
      <div style={{ color: '#fff', fontWeight: 800, fontSize: 'clamp(1.05rem, 3.6vw, 1.55rem)' }}>{text}</div>
    </div>
  );
  const illo = (src: string | null, style: React.CSSProperties) => src ? (
    <img src={src} alt="" style={{ width: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block', ...style }} />
  ) : (
    <div style={{ width: '100%', display: 'grid', placeItems: 'center', color: '#44506a', background: '#efe6cf', textAlign: 'center', padding: '8%', ...style }}>
      This page is still being made…
    </div>
  );

  if (page === 0) {
    // Full illustration; title directly on the sky, no box over the face.
    return (
      <div style={frame}>
        {illo(images[PAGES >= 3 ? PAGES - 2 : PAGES - 1], { position: 'absolute', inset: 0, height: '100%' })}
        <div style={{ position: 'relative', textAlign: 'center', padding: '7% 8%', textShadow: '0 2px 10px rgba(20,10,46,0.85)' }}>
          <div style={{ color: '#ffd13f', fontWeight: 800, fontSize: 'clamp(0.55rem, 1.7vw, 0.75rem)', letterSpacing: '0.2em' }}>
            A SUPERHERO ADVENTURE
          </div>
          <h3 style={{ color: '#fff', fontSize: 'clamp(1.7rem, 6vw, 2.6rem)', margin: '0.5rem 0 0', lineHeight: 1.1, textTransform: 'uppercase' }}>{child}</h3>
          <h3 style={{ color: '#ffd13f', fontSize: 'clamp(1.4rem, 5vw, 2.2rem)', margin: '0.15rem 0 0.5rem', lineHeight: 1.1, textTransform: 'uppercase' }}>{heroTitleLine(heroName)}</h3>
          <p style={{ color: '#fff', fontStyle: 'italic', margin: 0 }}>How a kind heart learned to fly and save everyone</p>
        </div>
        <div style={{ position: 'relative', marginTop: 'auto', textAlign: 'center', padding: '6%', color: '#fff', fontWeight: 700, textShadow: '0 2px 10px rgba(20,10,46,0.9)' }}>
          A storybook starring {child}
        </div>
      </div>
    );
  }

  if (page === 1 || page === PAGES + 2) {
    const about = page === PAGES + 2;
    return (
      <div style={{ ...frame, padding: '6% 7%' }}>
        {banner(about ? 'About the Author' : 'Dedication')}
        {illo(images[0], { height: '42%', flex: 'none', marginTop: '5%' })}
        <div style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', textAlign: 'center', padding: '4% 2% 0' }}>
          {about ? (
            <>
              <div style={{ color: '#3a1c6b', fontWeight: 800, fontSize: 'clamp(1rem, 3.4vw, 1.4rem)' }}>{child}</div>
              <p style={{ color: '#44506a', lineHeight: 1.7, margin: 0 }}>
                {child} is the hero of this story, growing from a curious child with a question to {heroName}.
              </p>
              <p style={{ color: '#44506a', fontStyle: 'italic', lineHeight: 1.7, margin: 0 }}>
                Every hero was once a child with a question.
              </p>
            </>
          ) : (
            <>
              <p style={{ color: '#44506a', fontStyle: 'italic', lineHeight: 1.75, margin: 0, fontSize: 'clamp(0.9rem, 2.9vw, 1.1rem)' }}>
                For {child}, who asks big questions and helps with kind hands.
              </p>
              <p style={{ color: '#44506a', fontStyle: 'italic', lineHeight: 1.75, margin: 0, fontSize: 'clamp(0.9rem, 2.9vw, 1.1rem)' }}>
                May you always believe that a small promise can grow into a hero.
              </p>
              <div style={{ width: 84, height: 3, background: '#c9932b', margin: '0 auto' }} />
            </>
          )}
        </div>
      </div>
    );
  }

  if (page === PAGES + 3) {
    // Back cover: illustration on top, text on cream panel below.
    return (
      <div style={frame}>
        {illo(images[PAGES - 1], { height: '54%', flex: 'none' })}
        <div style={{ flex: '1 1 auto', background: '#fbf6ea', textAlign: 'center', padding: '5% 8%', display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly' }}>
          <div>
            <div style={{ color: '#3a1c6b', fontWeight: 800, fontSize: 'clamp(1rem, 3.6vw, 1.45rem)', textTransform: 'uppercase' }}>Ready to fly with</div>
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

  const i = page - 2;
  const chapter = chapters[i];
  return (
    <div style={{ ...frame, padding: '5% 6% 4.5%' }}>
      <div style={{ background: '#3a1c6b', borderRadius: 14, padding: '3.5% 5%', textAlign: 'center', flex: 'none' }}>
        <div style={{ color: '#ffd13f', fontWeight: 700, fontSize: 'clamp(0.52rem, 1.6vw, 0.68rem)', letterSpacing: '0.05em' }}>
          CHAPTER {i + 1} • AGE {chapter.age} • POWER {chapter.power}% • {chapter.suitStatus.toUpperCase()}
        </div>
        <h3 style={{ color: '#fff', fontSize: 'clamp(1.1rem, 3.8vw, 1.6rem)', margin: '0.25rem 0 0' }}>{chapter.heading}</h3>
      </div>
      <p style={{ color: '#44506a', textAlign: 'center', fontSize: 'clamp(0.82rem, 2.7vw, 1rem)', lineHeight: 1.65, margin: '4% 1% 0', flex: 'none' }}>
        {heroShortParagraph(chapter, child, heroName, gender)}
      </p>
      {illo(images[i], { flex: '1 1 auto', minHeight: 0, marginTop: '4%' })}
      <div style={{ marginTop: '3%', textAlign: 'center', color: '#8a94ab', fontSize: '0.7rem', flex: 'none' }}>
        {heroBookTitle(name, heroName)} • Page {i + 1} of {PAGES}
      </div>
    </div>
  );
};
