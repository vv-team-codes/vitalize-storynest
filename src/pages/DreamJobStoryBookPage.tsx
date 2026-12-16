import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Download, Search, Sparkles, Upload, Wand2 } from 'lucide-react';
import { useEkiddy } from '../context/EkiddyContext';
import {
  DREAM_JOBS,
  DREAM_JOB_GROUPS,
  DREAM_STAGES,
  FEATURED_JOB_IDS,
  dreamBookFileName,
  dreamBookSubtitle,
  dreamBookTitle,
  dreamClosingLine,
  dreamSlogan,
  dreamStagePrompt,
  dreamStoryParagraph,
  type DreamGender,
  type DreamJob,
} from '../data/dreamJobs';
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
// approved 14-page storybook + PDF download (16 Dec 2026).

type StageState = 'waiting' | 'making' | 'done' | 'failed';
const PAGES = DREAM_STAGES.length; // 10 story pages, 14-page book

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
}

export const DreamJobStoryBookPage: React.FC<DreamJobStoryBookSectionProps> = ({
  embedded,
  bare,
  externalPhoto,
  photoProcessing,
  detectedGender,
  initialJobId,
  initialChildName,
}) => {
  const { pushToast, saveProject, projects, editingProjectId } = useEkiddy();
  const [photo, setPhoto] = useState<string>(externalPhoto || '');
  const [jobId, setJobId] = useState<string>(initialJobId || 'doctor');
  const [search, setSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [childName, setChildName] = useState(initialChildName || '');
  const [gender, setGender] = useState<DreamGender>('boy');
  const [genderTouched, setGenderTouched] = useState(false);
  const [images, setImages] = useState<(string | null)[]>(Array(PAGES).fill(null));
  const [stageStates, setStageStates] = useState<StageState[]>(Array(PAGES).fill('waiting'));
  const [making, setMaking] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0); // 0 cover, 1 dedication, 2-11 story, 12 about, 13 back cover
  const [downloading, setDownloading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);
  const projectIdRef = useRef<string>(`dream-job-${Date.now()}`);
  const projectCreatedAtRef = useRef<string>(new Date().toISOString());
  const loadedProjectRef = useRef<string>('');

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
    setGenderTouched(false);
    setImages(Array(PAGES).fill(null));
    setStageStates(Array(PAGES).fill('waiting'));
    setError('');
    setPage(0);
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
    if (saved.characterUploadDataUrl) setPhoto(saved.characterUploadDataUrl);
    const imgs: (string | null)[] = Array(PAGES).fill(null);
    for (const pg of saved.pages || []) {
      if (pg.pageNumber >= 1 && pg.pageNumber <= PAGES && pg.illustrationSvgDataUrl) {
        imgs[pg.pageNumber - 1] = pg.illustrationSvgDataUrl;
      }
    }
    setImages(imgs);
    setStageStates(imgs.map((img) => (img ? 'done' : 'waiting')));
    setPage(0);
  }, [editingProjectId, projects]);
  // Boy/girl auto-detected from the uploaded photo; manual toggle wins.
  useEffect(() => {
    if (!genderTouched && detectedGender) setGender(detectedGender);
  }, [detectedGender, genderTouched]);
  useEffect(() => {
    if (initialJobId) setJobId(initialJobId);
  }, [initialJobId]);
  useEffect(() => {
    if (initialChildName) setChildName(initialChildName);
  }, [initialChildName]);

  const job: DreamJob = useMemo(
    () => DREAM_JOBS.find((j) => j.id === jobId) || DREAM_JOBS[0],
    [jobId],
  );
  const doneCount = images.filter(Boolean).length;
  const bookReady = doneCount === PAGES;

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
      setImages(Array(PAGES).fill(null));
      setStageStates(Array(PAGES).fill('waiting'));
      setError('');
      setPage(0);
    } catch {
      pushToast({ type: 'error', title: 'Could not read that photo', description: 'Please try another photo.' });
    }
  };

  const chooseJob = (id: string) => {
    projectIdRef.current = `dream-job-${Date.now()}`;
    projectCreatedAtRef.current = new Date().toISOString();
    setJobId(id);
    setDropdownOpen(false);
    setSearch('');
    setImages(Array(PAGES).fill(null));
    setStageStates(Array(PAGES).fill('waiting'));
    setError('');
    setPage(0);
  };

  const makeStage = async (index: number, current: (string | null)[]): Promise<string | null> => {
    const prompt = dreamStagePrompt(job, index, gender);
    // Extra reference: the finished final-stage picture (or the first
    // finished stage) keeps the same face/outfit family across pages.
    const extra = current[PAGES - 2] || current.find(Boolean) || undefined;
    const submitted = await submitRealImage({
      prompt,
      aspectRatio: '3:4',
      referenceImage: photo,
      extraReferences: extra && extra !== photo ? [extra] : undefined,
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
  const saveToCreations = (current: (string | null)[]) => {
    if (!current.some(Boolean)) return;
    saveProject(
      buildDreamJobProject({
        id: projectIdRef.current,
        job,
        childName,
        gender,
        photo,
        images: current,
        createdAt: projectCreatedAtRef.current,
        updatedAt: new Date().toISOString(),
      }),
    );
  };

  const generate = async () => {
    if (!photo) {
      pushToast({ type: 'info', title: 'Add a photo first', description: 'Upload one clear photo of the child.' });
      return;
    }
    if (!childName.trim()) {
      pushToast({ type: 'info', title: 'Add the child’s name', description: 'The name goes into the storybook.' });
      return;
    }
    cancelRef.current = false;
    setMaking(true);
    setError('');
    const current = [...images];
    try {
      for (let i = 0; i < PAGES; i++) {
        if (cancelRef.current) break;
        if (current[i]) continue; // reuse finished stages on retry
        setStageStates((prev) => prev.map((s, k) => (k === i ? 'making' : s)));
        const image = await makeStage(i, current);
        if (image) {
          current[i] = image;
          setImages([...current]);
          saveToCreations(current);
          setStageStates((prev) => prev.map((s, k) => (k === i ? 'done' : s)));
          setPage(i + 2);
        } else {
          setStageStates((prev) => prev.map((s, k) => (k === i ? 'failed' : s)));
          break; // stop honestly; finished stages are kept for retry
        }
        if (i < PAGES - 1) await sleep(3200); // image service pacing
      }
      if (current.every(Boolean)) {
        setPage(0);
        pushToast({ type: 'success', title: 'Your dream job storybook is ready', description: 'Saved to My Creations. Read it below or download the PDF.' });
      }
    } finally {
      setMaking(false);
    }
  };

  const downloadPdf = async () => {
    if (!bookReady) return;
    setDownloading(true);
    try {
      const blob = await buildDreamJobPdf(job, childName.trim(), gender, images as string[]);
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
    `${DREAM_STAGES[i].stage} · Age ${DREAM_STAGES[i].age}`;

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

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="field-group" style={{ flex: '1 1 220px' }}>
            <label className="field-label" htmlFor="dreamChildName">3. Child’s name</label>
            <input
              id="dreamChildName"
              className="input"
              value={childName}
              maxLength={30}
              placeholder="e.g. Rithvik"
              onChange={(e) => setChildName(e.target.value)}
            />
          </div>
          <div className="field-group">
            <div className="field-label">Boy or girl</div>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {(['boy', 'girl'] as DreamGender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`btn btn-sm ${gender === g ? 'btn-primary' : 'btn-outline'}`}
                  aria-pressed={gender === g}
                  onClick={() => { setGender(g); setGenderTouched(true); }}
                >
                  {g === 'boy' ? 'Boy' : 'Girl'}
                </button>
              ))}
            </div>
            {detectedGender && (
              <span className="field-hint" role="status">
                Detected from photo: {detectedGender === 'girl' ? 'Girl' : 'Boy'} — tap Boy/Girl to correct it.
              </span>
            )}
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
              ? `Making page ${Math.min(doneCount + 1, PAGES)} of ${PAGES}…`
              : doneCount > 0 && !bookReady
                ? 'Continue my storybook'
                : 'Create my storybook'}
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
            {DREAM_STAGES.map((stage, i) => (
              <span
                key={stage.stage}
                className={`badge ${stageStates[i] === 'done' ? 'badge-success' : stageStates[i] === 'failed' ? 'badge-coral' : 'badge-neutral'}`}
              >
                {stageStates[i] === 'making' ? 'Making… ' : ''}{stageLabel(i)}
              </span>
            ))}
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
            {['Cover', 'Dedication', ...DREAM_STAGES.map((_, i) => stageLabel(i)), 'About the Author', 'Back Cover'].map((label, i) => (
              <button
                key={label}
                type="button"
                className={`btn btn-sm ${page === i ? 'btn-primary' : 'btn-outline'}`}
                disabled={i >= 2 && i <= PAGES + 1 && !images[i - 2]}
                onClick={() => setPage(i)}
              >
                {label}
              </button>
            ))}
          </div>

          <BookPage
            job={job}
            name={childName.trim()}
            gender={gender}
            page={page}
            images={images}
          />

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
              <ChevronLeft size={17} /> Previous
            </button>
            <button type="button" className="btn btn-outline" disabled={page === PAGES + 3} onClick={() => setPage(page + 1)}>
              Next <ChevronRight size={17} />
            </button>
            <button
              type="button"
              className="btn btn-accent"
              disabled={!bookReady || downloading}
              onClick={() => void downloadPdf()}
            >
              <Download size={17} />
              {downloading ? 'Making PDF…' : bookReady ? 'Download PDF book' : `Download PDF (${doneCount}/${PAGES} pages)`}
            </button>
          </div>
          {!bookReady && (
            <p className="field-hint" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <BookOpen size={15} /> The PDF unlocks when all {PAGES} pages are ready.
              <Sparkles size={15} />
            </p>
          )}
        </section>
      )}
    </div>
  );
};

/** One page of the approved 14-page storybook (16 Dec 2026). */
const BookPage: React.FC<{
  job: DreamJob;
  name: string;
  gender: DreamGender;
  page: number;
  images: (string | null)[];
}> = ({ job, name, gender, page, images }) => {
  const child = name || 'Little Dreamer';
  const frame: React.CSSProperties = {
    width: 'min(100%, 520px)', aspectRatio: '210 / 297', borderRadius: 6,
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
    return (
      <div style={frame}>
        {illo(images[PAGES - 2], { position: 'absolute', inset: 0, height: '100%' })}
        <div style={{ position: 'relative', textAlign: 'center', padding: '7% 8%', textShadow: '0 2px 10px rgba(20,10,46,0.85)' }}>
          <div style={{ color: '#ffd13f', fontWeight: 800, fontSize: 'clamp(0.52rem, 1.6vw, 0.72rem)', letterSpacing: '0.18em' }}>
            A PERSONALISED DREAM STORYBOOK
          </div>
          <h3 style={{ color: '#fff', fontSize: 'clamp(1.5rem, 5.4vw, 2.3rem)', margin: '0.5rem 0 0', lineHeight: 1.12, textTransform: 'uppercase' }}>Little Dreamer</h3>
          <h3 style={{ color: '#ffd13f', fontSize: 'clamp(1.3rem, 4.8vw, 2rem)', margin: '0.15rem 0 0.5rem', lineHeight: 1.12, textTransform: 'uppercase' }}>To {job.title}</h3>
          <p style={{ color: '#fff', fontStyle: 'italic', margin: 0 }}>{dreamBookSubtitle(job)}</p>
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
                {child} is the hero of this story, growing from a little dreamer in Grade 3 to a {job.title}.
              </p>
              <p style={{ color: '#44506a', fontStyle: 'italic', lineHeight: 1.7, margin: 0 }}>{dreamClosingLine(job)}</p>
            </>
          ) : (
            <>
              <p style={{ color: '#44506a', fontStyle: 'italic', lineHeight: 1.75, margin: 0, fontSize: 'clamp(0.9rem, 2.9vw, 1.1rem)' }}>
                For {child}, who dares to dream big.
              </p>
              <p style={{ color: '#44506a', fontStyle: 'italic', lineHeight: 1.75, margin: 0, fontSize: 'clamp(0.9rem, 2.9vw, 1.1rem)' }}>
                May every small step you take today lead you to the wonderful future you imagine.
              </p>
              <div style={{ width: 84, height: 3, background: '#c9932b', margin: '0 auto' }} />
            </>
          )}
        </div>
      </div>
    );
  }

  if (page === PAGES + 3) {
    return (
      <div style={frame}>
        {illo(images[PAGES - 1], { height: '54%', flex: 'none' })}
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

  const i = page - 2;
  const stage = DREAM_STAGES[i];
  return (
    <div style={{ ...frame, padding: '5% 6% 4.5%' }}>
      <div style={{ background: '#3a1c6b', borderRadius: 14, padding: '3.5% 5%', textAlign: 'center', flex: 'none' }}>
        <div style={{ color: '#ffd13f', fontWeight: 700, fontSize: 'clamp(0.52rem, 1.6vw, 0.68rem)', letterSpacing: '0.05em' }}>
          CHAPTER {i + 1} • {stage.stage.toUpperCase()} • AGE {stage.age}
        </div>
        <h3 style={{ color: '#fff', fontSize: 'clamp(1.1rem, 3.8vw, 1.6rem)', margin: '0.25rem 0 0' }}>{stage.heading}</h3>
      </div>
      <p style={{ color: '#44506a', textAlign: 'center', fontSize: 'clamp(0.82rem, 2.7vw, 1rem)', lineHeight: 1.65, margin: '4% 1% 0', flex: 'none' }}>
        {dreamStoryParagraph(job, i, name, gender)}
      </p>
      {illo(images[i], { flex: '1 1 auto', minHeight: 0, marginTop: '4%' })}
      <div style={{ marginTop: '3%', textAlign: 'center', color: '#8a94ab', fontSize: '0.7rem', flex: 'none' }}>
        {dreamBookTitle(job)} • Page {i + 1} of {PAGES}
      </div>
    </div>
  );
};
