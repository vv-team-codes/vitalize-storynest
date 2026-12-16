import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Download, Search, Sparkles, Upload, Wand2 } from 'lucide-react';
import { useEkiddy } from '../context/EkiddyContext';
import {
  CUSTOM_JOB_PATH_ID,
  DREAM_BOOK_IMAGE_SLOTS,
  DREAM_JOBS,
  DREAM_JOB_GROUPS,
  JOB_PATH_IDEA_MAX,
  RANDOM_JOB_PATH_ID,
  FEATURED_JOB_IDS,
  customDreamPath,
  dreamBookFileName,
  dreamBookSubtitle,
  dreamBookTitle,
  dreamBackCoverPrompt,
  dreamChapterPrompt,
  dreamChapters,
  dreamCoverPrompt,
  dreamFormErrors,
  dreamPathOptions,
  dreamSlogan,
  pickRandomDreamPath,
  resolveDreamPath,
  sanitizeCustomJobPathIdea,
  type DreamChapter,
  type DreamGender,
  type DreamJob,
} from '../data/dreamJobs';
import { IMAGE_PRICE_USD_ESTIMATE, storybookExtraReferences, withFaceCropReference } from '../data/storybookImages';
import { faceCropDataUrl } from '../engines/faceCrop';
import { buildDreamJobPdf } from '../engines/dreamJobPdf';
import { buildDreamJobProject } from '../engines/dreamJobProject';
import {
  downscaleDataUrl,
  downscaleImage,
  realImageErrorText,
  submitRealImage,
  waitForRealImage,
  type RealImageError,
} from '../engines/realImage';

// Dream Job Story Book (user, 15 Dec 2026): lives INSIDE the existing
// Storybook page, below the kept reference-picture drop zone and
// best-photo guide, in place of the old Batman/Starlight section.
// Photo -> pick a dream job -> child's name -> 10 illustrated
// age-stage pictures with the photo's face carried through -> the
// storybook (front cover + 10 story pages + back cover, covers
// each their own generated picture) + PDF download (16 Dec 2026).

type StageState = 'waiting' | 'making' | 'done' | 'failed';
// Story pages are typed 5-15 in the shared form above (same box
// as heroes, user 16 Dec 2026); front + back covers mandatory,
// each its own picture. Default/legacy = 10 story pages.

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

export interface DreamJobStoryBookSectionProps {
  /** Inside Storybook: step 1 is the reference-picture drop zone above. */
  embedded?: boolean;
  /** Inside the single Story Book Generation section: no own card/heading. */
  bare?: boolean;
  /** Photo from the Storybook page's reference-picture drop zone. */
  externalPhoto?: string;
  /** True while the dropped photo is uploading/processing above. */
  photoProcessing?: boolean;
  /** Boy/girl auto-detected from the uploaded photo, if recognised. */
  detectedGender?: 'boy' | 'girl' | null;
  initialJobId?: string;
  initialChildName?: string;
  /** Typed story pages (5-15) from the shared How-many-pages box. */
  storyPages?: number;
  /** Sync the shared page box when a saved book is reopened. */
  onStoryPagesLoaded?: (storyPages: number) => void;
}

export const DreamJobStoryBookPage: React.FC<DreamJobStoryBookSectionProps> = ({
  embedded,
  bare,
  externalPhoto,
  photoProcessing,
  detectedGender,
  initialJobId,
  initialChildName,
  storyPages: typedStoryPages,
  onStoryPagesLoaded,
}) => {
  const { pushToast, saveProject, projects, editingProjectId } = useEkiddy();
  const [photo, setPhoto] = useState<string>(externalPhoto || '');
  const [jobId, setJobId] = useState<string>(initialJobId || 'doctor');
  const [search, setSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [childName, setChildName] = useState(initialChildName || '');
  const [gender, setGender] = useState<DreamGender>('boy');
  // Job-specific path (user, 16 Dec 2026): like the hero power
  // idea — options belong to the chosen job, plus Random idea and
  // a custom type box; one mandatory, nothing preselected.
  const [pathChoice, setPathChoice] = useState<string>('');
  const [customIdea, setCustomIdea] = useState('');
  const [resolvedPathId, setResolvedPathId] = useState<string>('');
  const [pickedPathLabel, setPickedPathLabel] = useState('');
  const pagesValid = Number.isInteger(typedStoryPages) && (typedStoryPages as number) >= 5 && (typedStoryPages as number) <= 15;
  const PAGES = pagesValid ? (typedStoryPages as number) : 10;
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [images, setImages] = useState<(string | null)[]>(Array(10).fill(null));
  const [stageStates, setStageStates] = useState<StageState[]>(Array(10).fill('waiting'));
  // Own generated cover pictures — never a repeated stage image.
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [backCoverImage, setBackCoverImage] = useState<string | null>(null);
  const [coverState, setCoverState] = useState<StageState>('waiting');
  const [backCoverState, setBackCoverState] = useState<StageState>('waiting');
  const [legacyCovers, setLegacyCovers] = useState(false);
  const [making, setMaking] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0); // 0 front cover, 1-10 story, 11 back cover
  const [downloading, setDownloading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);
  // Synchronous double-run guard: a double-tap must never generate
  // (and pay for) the same book twice in parallel.
  const makingRef = useRef(false);
  const projectIdRef = useRef<string>(`dream-job-${Date.now()}`);
  const projectCreatedAtRef = useRef<string>(new Date().toISOString());
  const loadedProjectRef = useRef<string>('');
  const suppressPagesResetRef = useRef(false);

  const resetBook = (story: number = PAGES) => {
    projectIdRef.current = `dream-job-${Date.now()}`;
    projectCreatedAtRef.current = new Date().toISOString();
    setImages(Array(story).fill(null));
    setStageStates(Array(story).fill('waiting'));
    setCoverImage(null);
    setBackCoverImage(null);
    setCoverState('waiting');
    setBackCoverState('waiting');
    setLegacyCovers(false);
    setError('');
    setPage(0);
  };

  // Typed page count changed in the shared box: resize the book.
  const prevPagesRef = useRef(PAGES);
  useEffect(() => {
    if (prevPagesRef.current === PAGES) return;
    prevPagesRef.current = PAGES;
    if (suppressPagesResetRef.current) { suppressPagesResetRef.current = false; return; }
    if (!loadedProjectRef.current) resetBook(PAGES);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [PAGES]);

  // The Storybook page's reference picture is step 1: when it changes,
  // this section follows it and any finished pages reset for the new face.
  const externalPhotoRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (externalPhotoRef.current === externalPhoto) return;
    externalPhotoRef.current = externalPhoto;
    if (!externalPhoto && loadedProjectRef.current) return;
    projectIdRef.current = `dream-job-${Date.now()}`;
    projectCreatedAtRef.current = new Date().toISOString();
    loadedProjectRef.current = '';
    setPhoto(externalPhoto || '');
    resetBook(PAGES);
  }, [externalPhoto]);

  // Reopen a saved Dream Job book from My Creations.
  useEffect(() => {
    if (!editingProjectId || loadedProjectRef.current === editingProjectId) return;
    const saved = projects.find((pr) => pr.id === editingProjectId && pr.dreamJob);
    if (!saved?.dreamJob) return;
    loadedProjectRef.current = saved.id;
    projectIdRef.current = saved.id;
    projectCreatedAtRef.current = saved.createdAt;
    setJobId(saved.dreamJob.jobId);
    setChildName(saved.dreamJob.childName);
    setGender(saved.dreamJob.gender);
    const savedPages = saved.dreamJob.storyPages ?? 10;
    suppressPagesResetRef.current = true;
    prevPagesRef.current = savedPages;
    onStoryPagesLoaded?.(savedPages);
    if (saved.dreamJob.pathId === CUSTOM_JOB_PATH_ID) {
      setPathChoice(CUSTOM_JOB_PATH_ID);
      setCustomIdea(saved.dreamJob.pathIdea || '');
    } else {
      setPathChoice(saved.dreamJob.pathId || '');
      setCustomIdea('');
    }
    setResolvedPathId('');
    setPickedPathLabel('');
    if (saved.characterUploadDataUrl) setPhoto(saved.characterUploadDataUrl);
    const imgs: (string | null)[] = Array(savedPages).fill(null);
    for (const pg of saved.pages || []) {
      if (pg.pageNumber >= 1 && pg.pageNumber <= savedPages && pg.illustrationSvgDataUrl) {
        imgs[pg.pageNumber - 1] = pg.illustrationSvgDataUrl;
      }
    }
    setImages(imgs);
    setStageStates(imgs.map((img) => (img ? 'done' : 'waiting')));
    const savedCover = saved.dreamJob.coverImageDataUrl || null;
    const savedBack = saved.dreamJob.backCoverImageDataUrl || null;
    setCoverImage(savedCover);
    setBackCoverImage(savedBack);
    setCoverState(savedCover ? 'done' : 'waiting');
    setBackCoverState(savedBack ? 'done' : 'waiting');
    setLegacyCovers(!savedCover || !savedBack);
    setPage(0);
  }, [editingProjectId, projects]);
  // Boy/girl from photo auto-recognition only (Detected label +
  // small change option on the preview) — no Boy/Girl section here.
  useEffect(() => {
    if (!loadedProjectRef.current && detectedGender) setGender(detectedGender);
  }, [detectedGender]);
  const prevInitialJobRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!initialJobId || prevInitialJobRef.current === initialJobId) return;
    const first = prevInitialJobRef.current === undefined;
    prevInitialJobRef.current = initialJobId;
    setJobId(initialJobId);
    if (!first && !loadedProjectRef.current) {
      setPathChoice('');
      setCustomIdea('');
      setResolvedPathId('');
      setPickedPathLabel('');
      setFormErrors([]);
      resetBook(PAGES);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialJobId]);
  useEffect(() => {
    if (initialChildName) setChildName(initialChildName);
  }, [initialChildName]);

  const job: DreamJob = useMemo(
    () => DREAM_JOBS.find((j) => j.id === jobId) || DREAM_JOBS[0],
    [jobId],
  );
  const pathOptions = dreamPathOptions(job);
  const pathSelection = pathChoice === CUSTOM_JOB_PATH_ID
    ? customDreamPath(customIdea)
    : pathChoice === RANDOM_JOB_PATH_ID
      ? (resolvedPathId || null)
      : (pathChoice || null);
  const chapters = useMemo(
    () => dreamChapters(job, pathSelection, PAGES),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [job, pathChoice, customIdea, resolvedPathId, PAGES],
  );
  const selectedPath = pathChoice && pathChoice !== CUSTOM_JOB_PATH_ID && pathChoice !== RANDOM_JOB_PATH_ID
    ? resolveDreamPath(job, pathChoice)
    : null;
  const storyDoneCount = images.filter(Boolean).length;
  const totalImages = PAGES + 2; // front cover + story + back cover
  const doneCount = storyDoneCount + (coverImage ? 1 : 0) + (backCoverImage ? 1 : 0);
  const bookReady = doneCount === totalImages;
  const legacyReady = legacyCovers && storyDoneCount === PAGES && !bookReady;

  const visibleGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DREAM_JOB_GROUPS.map((group) => ({
      group,
      jobs: DREAM_JOBS.filter(
        (j) => j.group === group && (!q || j.title.toLowerCase().includes(q)),
      ),
    })).filter((g) => g.jobs.length > 0);
  }, [search]);

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast({ type: 'error', title: 'That is not a photo', description: 'Please choose an image file.' });
      return;
    }
    try {
      const dataUrl = await downscaleImage(file);
      projectIdRef.current = `dream-job-${Date.now()}`;
      projectCreatedAtRef.current = new Date().toISOString();
      setPhoto(dataUrl);
      resetBook(PAGES);
    } catch {
      pushToast({ type: 'error', title: 'Could not read that photo', description: 'Please try another photo.' });
    }
  };

  const chooseJob = (id: string) => {
    setJobId(id);
    setDropdownOpen(false);
    setSearch('');
    setPathChoice('');
    setCustomIdea('');
    setResolvedPathId('');
    setPickedPathLabel('');
    setFormErrors([]);
    resetBook(PAGES);
  };

  const makeStage = async (index: number, current: (string | null)[], chapterList: DreamChapter[] = chapters): Promise<string | null> => {
    const prompt = dreamChapterPrompt(job, chapterList[index], index, PAGES, gender, childName.trim() || 'the child');
    // REFERENCE CHAIN (16 Dec 2026): original photo + FIRST finished
    // page (identity anchor) + nearest earlier page in the SAME
    // outfit state. Never prompt-only face wording.
    const extra = withFaceCropReference(await faceCropDataUrl(photo), storybookExtraReferences(current, index, (k) => chapterList[k].outfit).filter((r) => r !== photo), photo);
    const submitted = await submitRealImage({
      prompt,
      aspectRatio: '3:4',
      referenceImage: photo,
      extraReferences: extra.length ? extra : undefined,
      requireReference: true,
    });
    if ('error' in submitted) {
      setError(realImageErrorText(submitted.error as RealImageError));
      return null;
    }
    const result = await waitForRealImage(submitted.jobId, () => {}, () => cancelRef.current);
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

  /** Generate the front/back cover's OWN picture (after the stages,
   * so a final-stage picture can anchor the same outfit/face). */
  const makeCover = async (kind: 'cover' | 'back', current: (string | null)[], chapterList: DreamChapter[] = chapters): Promise<string | null> => {
    // REFERENCE CHAIN: original photo + first finished page
    // (identity anchor) + last page (grown-up outfit).
    const extra = withFaceCropReference(await faceCropDataUrl(photo), storybookExtraReferences(current, current.length, (k) => chapterList[k].outfit).filter((r) => r !== photo), photo);
    const submitted = await submitRealImage({
      prompt: kind === 'cover' ? dreamCoverPrompt(job, gender) : dreamBackCoverPrompt(job, gender),
      aspectRatio: '3:4',
      referenceImage: photo,
      extraReferences: extra.length ? extra : undefined,
      requireReference: true,
    });
    if ('error' in submitted) {
      setError(realImageErrorText(submitted.error as RealImageError));
      return null;
    }
    const result = await waitForRealImage(submitted.jobId, () => {}, () => cancelRef.current);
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

  // Save progress/completion to My Creations under the logged-in
  // username (context stamps the owner and persists to IndexedDB).
  const saveToCreations = (
    current: (string | null)[],
    cover: string | null = coverImage,
    back: string | null = backCoverImage,
    effectivePathId: string = resolvedPathId || pathChoice,
  ) => {
    if (!current.some(Boolean) && !cover && !back) return;
    saveProject(
      buildDreamJobProject({
        id: projectIdRef.current,
        job,
        childName,
        gender,
        photo,
        images: current,
        coverImage: cover,
        backCoverImage: back,
        storyPages: PAGES,
        pathId: effectivePathId || undefined,
        pathIdea: effectivePathId === CUSTOM_JOB_PATH_ID ? sanitizeCustomJobPathIdea(customIdea) : undefined,
        createdAt: projectCreatedAtRef.current,
        updatedAt: new Date().toISOString(),
      }),
    );
  };

  const generate = async () => {
    if (makingRef.current) return; // never two paid runs at once
    const errors = dreamFormErrors({
      hasPhoto: Boolean(photo),
      pathChoice,
      customIdea,
      childName,
      storyPages: typedStoryPages ?? PAGES,
    });
    setFormErrors(errors);
    if (errors.length > 0) {
      pushToast({ type: 'info', title: 'A few things are still needed', description: errors[0] });
      return;
    }
    // Random idea: pick one of this job's own paths now, and say which.
    let effectivePathId = pathChoice;
    let effectiveChapters = chapters;
    if (pathChoice === RANDOM_JOB_PATH_ID) {
      const picked = pickRandomDreamPath(job);
      effectivePathId = picked.id;
      setResolvedPathId(picked.id);
      setPickedPathLabel(picked.label);
      effectiveChapters = dreamChapters(job, picked.id, PAGES);
      pushToast({ type: 'info', title: 'Random idea picked', description: `${job.title}: ${picked.label}` });
    }
    cancelRef.current = false;
    makingRef.current = true;
    setMaking(true);
    setError('');
    const current = [...images];
    let cover = coverImage;
    let back = backCoverImage;
    try {
      // 1) Story stages in order, reusing finished pictures.
      for (let i = 0; i < PAGES; i++) {
        if (cancelRef.current) break;
        if (current[i]) continue; // reuse finished stages on retry
        setStageStates((prev) => prev.map((s, k) => (k === i ? 'making' : s)));
        const image = await makeStage(i, current, effectiveChapters);
        if (image) {
          current[i] = image;
          setImages([...current]);
          saveToCreations(current, cover, back, effectivePathId);
          setStageStates((prev) => prev.map((s, k) => (k === i ? 'done' : s)));
          setPage(i + 1);
        } else {
          setStageStates((prev) => prev.map((s, k) => (k === i ? 'failed' : s)));
          break; // stop honestly; finished stages are kept for retry
        }
        await sleep(3200); // image service pacing
      }
      // 2) Front cover, then 3) back cover — each its OWN picture,
      //    counted in progress and credits (story pages + 2).
      if (!cancelRef.current && current.every(Boolean) && !cover) {
        setCoverState('making');
        const image = await makeCover('cover', current, effectiveChapters);
        if (image) {
          cover = image;
          setCoverImage(image);
          setCoverState('done');
          setLegacyCovers(false);
          saveToCreations(current, cover, back, effectivePathId);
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
          saveToCreations(current, cover, back, effectivePathId);
          setPage(PAGES + 1);
        } else {
          setBackCoverState('failed');
        }
      }
      if (current.every(Boolean) && cover && back) {
        setPage(0);
        pushToast({ type: 'success', title: 'Your dream job storybook is ready', description: 'Saved to My Creations. Read it below or download the PDF.' });
      }
    } finally {
      makingRef.current = false;
      setMaking(false);
    }
  };

  const downloadPdf = async () => {
    if (!bookReady && !legacyReady) return;
    setDownloading(true);
    try {
      const blob = await buildDreamJobPdf(job, childName.trim(), gender, images as string[], { coverImage, backCoverImage }, {
        storyPages: PAGES,
        pathId: resolvedPathId || pathChoice || undefined,
        pathIdea: pathChoice === CUSTOM_JOB_PATH_ID ? sanitizeCustomJobPathIdea(customIdea) : undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = dreamBookFileName(childName);
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      pushToast({ type: 'error', title: 'PDF could not be made', description: 'Please try the download again.' });
    } finally {
      setDownloading(false);
    }
  };

  const stageLabel = (i: number) =>
    `${chapters[i].stage}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      <section className={bare ? undefined : 'card'} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>

        {!embedded && (
        <div className="field-group">
          <div className="field-label">1. Your child’s photo</div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => void pickPhoto(e.target.files?.[0])}
          />
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {photo ? (
              <img
                src={photo}
                alt="Your child"
                style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}
              />
            ) : null}
            <button type="button" className="btn btn-outline" onClick={() => fileRef.current?.click()}>
              <Upload size={17} />
              {photo ? 'Change photo' : 'Upload photo'}
            </button>
            <span className="field-hint">One clear face photo. The same face grows up through every page.</span>
          </div>
        </div>
        )}

        <div className="field-group">
          <div className="field-label">2. Click the dream job</div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
            {FEATURED_JOB_IDS.map((id) => {
              const featured = DREAM_JOBS.find((j) => j.id === id);
              if (!featured) return null;
              return (
                <button
                  key={id}
                  type="button"
                  className={`btn btn-sm ${jobId === id ? 'btn-primary' : 'btn-outline'}`}
                  aria-pressed={jobId === id}
                  onClick={() => chooseJob(id)}
                >
                  {featured.title}
                </button>
              );
            })}
          </div>
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="select"
              style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
              aria-expanded={dropdownOpen}
              onClick={() => setDropdownOpen((open) => !open)}
            >
              {job.title} — tap to see all 39 dream jobs
            </button>
            {dropdownOpen && (
              <div
                className="card"
                style={{
                  position: 'absolute', zIndex: 30, left: 0, right: 0, top: 'calc(100% + 6px)',
                  maxHeight: 340, overflowY: 'auto', padding: '0.6rem',
                  boxShadow: 'var(--shadow-lg)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.5rem' }}>
                  <Search size={16} />
                  <input
                    className="input"
                    value={search}
                    placeholder="Search dream jobs…"
                    onChange={(e) => setSearch(e.target.value)}
                    autoFocus
                  />
                </div>
                {visibleGroups.map(({ group, jobs }) => (
                  <div key={group} style={{ marginBottom: '0.55rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--color-text-secondary)', margin: '0.3rem 0' }}>
                      {group}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      {jobs.map((j) => (
                        <button
                          key={j.id}
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{
                            justifyContent: 'flex-start',
                            fontWeight: j.id === jobId ? 800 : 500,
                            color: j.id === jobId ? 'var(--color-primary)' : undefined,
                          }}
                          onClick={() => chooseJob(j.id)}
                        >
                          {j.title}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {visibleGroups.length === 0 && (
                  <p className="field-hint">No dream job matches that search.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Job-specific path, same pattern/order as the hero power
            idea (user, 16 Dec 2026): options only for the chosen
            job, Random idea, custom type box; one mandatory. */}
        <div className="field-group">
          <div className="field-label">3. How does the child reach this job? *</div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {pathOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`btn btn-sm ${pathChoice === opt.id ? 'btn-primary' : 'btn-outline'}`}
                aria-pressed={pathChoice === opt.id}
                title={opt.hint}
                onClick={() => { setPathChoice(opt.id); setResolvedPathId(''); setPickedPathLabel(''); resetBook(PAGES); }}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              className={`btn btn-sm ${pathChoice === RANDOM_JOB_PATH_ID ? 'btn-primary' : 'btn-outline'}`}
              aria-pressed={pathChoice === RANDOM_JOB_PATH_ID}
              onClick={() => { setPathChoice(RANDOM_JOB_PATH_ID); setResolvedPathId(''); setPickedPathLabel(''); resetBook(PAGES); }}
            >
              Random idea
            </button>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.45rem' }}>
            <input
              className="input"
              style={{ flex: '1 1 260px' }}
              value={customIdea}
              maxLength={JOB_PATH_IDEA_MAX}
              placeholder="Or type your own idea, exactly how you imagine it…"
              aria-label="Your own idea for reaching this job"
              aria-invalid={pathChoice === CUSTOM_JOB_PATH_ID && !sanitizeCustomJobPathIdea(customIdea)}
              onChange={(e) => { setCustomIdea(e.target.value); setPathChoice(CUSTOM_JOB_PATH_ID); setResolvedPathId(''); setPickedPathLabel(''); }}
              onFocus={() => { if (customIdea) setPathChoice(CUSTOM_JOB_PATH_ID); }}
            />
          </div>
          <span className="field-hint">
            {pathChoice === CUSTOM_JOB_PATH_ID
              ? (sanitizeCustomJobPathIdea(customIdea)
                ? `Your idea will drive the story: “${sanitizeCustomJobPathIdea(customIdea)}”`
                : 'Type your own kind, safe idea in the box above.')
              : pathChoice === RANDOM_JOB_PATH_ID
                ? (pickedPathLabel ? `Random idea picked: ${pickedPathLabel}` : `Random idea — one of the ${job.title} options will be picked when you generate.`)
                : selectedPath
                  ? selectedPath.hint
                  : `Options are only for ${job.title} — pick one, Random idea, or type your own.`}
            {' '}{`Normal dress first, the ${job.title} outfit first appears in chapter ${chapters.findIndex((c) => c.outfit === 'uniform') + 1} of ${PAGES}.`}
          </span>
        </div>

        {formErrors.length > 0 && (
          <ul role="alert" style={{ color: 'var(--color-danger)', margin: 0, paddingLeft: '1.1rem' }}>
            {formErrors.map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}
        <p className="field-hint" style={{ margin: 0 }}>
          {`Book: front cover + ${PAGES} story pages + back cover = ${PAGES + 2} pages and ${totalImages} pictures, each cover its own picture. Credits ~$${(totalImages * IMAGE_PRICE_USD_ESTIMATE).toFixed(2)} total; finished pictures are reused on Continue.`}
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="field-group" style={{ flex: '1 1 220px' }}>
            <label className="field-label" htmlFor="dreamChildName">4. Child’s name *</label>
            <input
              id="dreamChildName"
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
              ? `Making picture ${Math.min(doneCount + 1, totalImages)} of ${totalImages}…`
              : doneCount > 0 && !bookReady
                ? 'Continue my storybook'
                : 'Create my storybook'}
            {bookReady ? ' — ready' : ` (Credits: ~$${((totalImages - doneCount) * IMAGE_PRICE_USD_ESTIMATE).toFixed(2)} for ${totalImages - doneCount} picture${totalImages - doneCount === 1 ? '' : 's'}: front cover + ${PAGES} story + back cover)`}
          </button>
          {making && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => { cancelRef.current = true; }}
            >
              Stop
            </button>
          )}
        </div>

        {(making || doneCount > 0) && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }} aria-label="Storybook progress">
            <span className={`badge ${coverState === 'done' ? 'badge-success' : coverState === 'failed' ? 'badge-coral' : 'badge-neutral'}`}>
              {coverState === 'making' ? 'Making… ' : ''}Front Cover
            </span>
            {chapters.map((stage, i) => (
              <span
                key={`${stage.beat}-${i}`}
                className={`badge ${stageStates[i] === 'done' ? 'badge-success' : stageStates[i] === 'failed' ? 'badge-coral' : 'badge-neutral'}`}
              >
                {stageStates[i] === 'making' ? 'Making… ' : ''}{stageLabel(i)}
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
      </section>

      {doneCount > 0 && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {['Front Cover', ...chapters.map((_, i) => stageLabel(i)), 'Back Cover'].map((label, i) => (
              <button
                key={label}
                type="button"
                className={`btn btn-sm ${page === i ? 'btn-primary' : 'btn-outline'}`}
                disabled={i >= 1 && i <= PAGES && !images[i - 1]}
                onClick={() => setPage(i)}
              >
                {label}
              </button>
            ))}
          </div>

          <BookPage
            job={job}
            chapters={chapters}
            name={childName.trim()}
            gender={gender}
            page={page}
            images={images}
            coverImage={coverImage}
            backCoverImage={backCoverImage}
            legacyCovers={legacyCovers}
          />

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
              <ChevronLeft size={17} /> Previous
            </button>
            <button type="button" className="btn btn-outline" disabled={page === PAGES + 1} onClick={() => setPage(page + 1)}>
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
              <BookOpen size={15} /> The PDF unlocks when all {totalImages} pictures are ready (front cover + {PAGES} story + back cover).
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
const BookPage: React.FC<{
  job: DreamJob;
  chapters: DreamChapter[];
  name: string;
  gender: DreamGender;
  page: number;
  images: (string | null)[];
  coverImage: string | null;
  backCoverImage: string | null;
  legacyCovers?: boolean;
}> = ({ job, chapters, name, gender, page, images, coverImage, backCoverImage, legacyCovers }) => {
  const PAGES = chapters.length;
  const child = name || 'Little Dreamer';
  const frame: React.CSSProperties = {
    width: 'min(100%, 520px)', aspectRatio: '210 / 297', borderRadius: 6,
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
    // Title safe zone: title in its own sky band, illustration below.
    return (
      <div style={frame}>
        <div style={{ background: 'linear-gradient(180deg, #3a1c6b, #14264d)', textAlign: 'center', padding: '6% 8% 5%', flex: 'none' }}>
          <div style={{ color: '#ffd13f', fontWeight: 800, fontSize: 'clamp(0.52rem, 1.6vw, 0.72rem)', letterSpacing: '0.18em' }}>
            A PERSONALISED DREAM STORYBOOK
          </div>
          <h3 style={{ color: '#fff', fontSize: 'clamp(1.5rem, 5.4vw, 2.3rem)', margin: '0.5rem 0 0', lineHeight: 1.12, textTransform: 'uppercase' }}>Little Dreamer</h3>
          <h3 style={{ color: '#ffd13f', fontSize: 'clamp(1.3rem, 4.8vw, 2rem)', margin: '0.15rem 0 0.5rem', lineHeight: 1.12, textTransform: 'uppercase' }}>To {job.title}</h3>
          <p style={{ color: '#fff', fontStyle: 'italic', margin: 0 }}>{dreamBookSubtitle(job)}</p>
        </div>
        {illo(coverImage ?? (legacyCovers ? images[Math.min(DREAM_BOOK_IMAGE_SLOTS.cover, images.length - 1)] : null), { flex: '1 1 auto', minHeight: 0 })}
        <div style={{ background: '#3a1c6b', textAlign: 'center', padding: '3.5% 6%', color: '#fff', fontWeight: 700, flex: 'none' }}>
          A storybook starring {child}
        </div>
      </div>
    );
  }

  if (page === PAGES + 1) {
    return (
      <div style={frame}>
        {illo(backCoverImage ?? (legacyCovers ? images[Math.min(DREAM_BOOK_IMAGE_SLOTS.back, images.length - 1)] : null), { height: '56%', flex: 'none' })}
        <div style={{ flex: '1 1 auto', background: '#fbf6ea', textAlign: 'center', padding: '5% 8%', display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly' }}>
          <div>
            <div style={{ color: '#3a1c6b', fontWeight: 800, fontSize: 'clamp(1rem, 3.6vw, 1.45rem)', textTransform: 'uppercase' }}>Ready to dream with</div>
            <div style={{ color: '#c9932b', fontWeight: 800, fontSize: 'clamp(1rem, 3.6vw, 1.45rem)', textTransform: 'uppercase' }}>{child}?</div>
          </div>
          <p style={{ color: '#44506a', lineHeight: 1.65, margin: 0, fontSize: 'clamp(0.8rem, 2.6vw, 0.98rem)' }}>
            Follow {child} from a small school dream to becoming a {job.title}, helping {job.help}.
            A heart-warming story about study, patience and never giving up.
          </p>
          <p style={{ color: '#3a1c6b', fontStyle: 'italic', lineHeight: 1.6, margin: 0, textTransform: 'capitalize' }}>
            {dreamSlogan(job).toLowerCase()}
          </p>
          <div style={{ color: '#8a94ab', fontWeight: 700, fontSize: '0.72rem' }}>ekiddy.com</div>
        </div>
      </div>
    );
  }

  const i = page - 1;
  const stage = chapters[i];
  return (
    <div style={{ ...frame, padding: '5% 6% 4.5%' }}>
      <div style={{ background: '#3a1c6b', borderRadius: 14, padding: '3.5% 5%', textAlign: 'center', flex: 'none' }}>
        <div style={{ color: '#ffd13f', fontWeight: 700, fontSize: 'clamp(0.52rem, 1.6vw, 0.68rem)', letterSpacing: '0.05em' }}>
          CHAPTER {i + 1} • {stage.stage.toUpperCase()}
        </div>
        <h3 style={{ color: '#fff', fontSize: 'clamp(1.1rem, 3.8vw, 1.6rem)', margin: '0.25rem 0 0' }}>{stage.heading}</h3>
      </div>
      <p style={{ color: '#44506a', textAlign: 'center', fontSize: 'clamp(0.82rem, 2.7vw, 1rem)', lineHeight: 1.65, margin: '4% 1% 0', flex: 'none' }}>
        {stage.paragraph(name, gender)}
      </p>
      {illo(images[i], { flex: '1 1 auto', minHeight: 0, marginTop: '4%' })}
      <div style={{ marginTop: '3%', textAlign: 'center', color: '#8a94ab', fontSize: '0.7rem', flex: 'none' }}>
        {dreamBookTitle(job)} • Story page {i + 1} of {PAGES} • Book page {i + 2} of {PAGES + 2}
      </div>
    </div>
  );
};
