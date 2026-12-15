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
// Photo -> pick a dream job -> child's name -> 9 realistic age-stage
// pictures with the photo's face carried through -> the Little
// Dreamer storybook + PDF download.

type StageState = 'waiting' | 'making' | 'done' | 'failed';

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

export interface DreamJobStoryBookSectionProps {
  /** Inside Storybook: step 1 is the reference-picture drop zone above. */
  embedded?: boolean;
  /** Photo from the Storybook page's reference-picture drop zone. */
  externalPhoto?: string;
  initialJobId?: string;
  initialChildName?: string;
}

export const DreamJobStoryBookPage: React.FC<DreamJobStoryBookSectionProps> = ({
  embedded,
  externalPhoto,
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
  const [images, setImages] = useState<(string | null)[]>(Array(9).fill(null));
  const [stageStates, setStageStates] = useState<StageState[]>(Array(9).fill('waiting'));
  const [making, setMaking] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0); // 0 cover, 1-9 story, 10 closing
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
    setImages(Array(9).fill(null));
    setStageStates(Array(9).fill('waiting'));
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
    const imgs: (string | null)[] = Array(9).fill(null);
    for (const pg of saved.pages || []) {
      if (pg.pageNumber >= 1 && pg.pageNumber <= 9 && pg.illustrationSvgDataUrl) {
        imgs[pg.pageNumber - 1] = pg.illustrationSvgDataUrl;
      }
    }
    setImages(imgs);
    setStageStates(imgs.map((img) => (img ? 'done' : 'waiting')));
    setPage(0);
  }, [editingProjectId, projects]);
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
  const bookReady = doneCount === 9;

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
      setImages(Array(9).fill(null));
      setStageStates(Array(9).fill('waiting'));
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
    setImages(Array(9).fill(null));
    setStageStates(Array(9).fill('waiting'));
    setError('');
    setPage(0);
  };

  const makeStage = async (index: number, current: (string | null)[]): Promise<string | null> => {
    const prompt = dreamStagePrompt(job, index, gender);
    // Extra reference: the finished final-stage picture (or the first
    // finished stage) keeps the same face/outfit family across pages.
    const extra = current[8] || current.find(Boolean) || undefined;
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
      for (let i = 0; i < 9; i++) {
        if (cancelRef.current) break;
        if (current[i]) continue; // reuse finished stages on retry
        setStageStates((prev) => prev.map((s, k) => (k === i ? 'making' : s)));
        const image = await makeStage(i, current);
        if (image) {
          current[i] = image;
          setImages([...current]);
          saveToCreations(current);
          setStageStates((prev) => prev.map((s, k) => (k === i ? 'done' : s)));
          setPage(i + 1);
        } else {
          setStageStates((prev) => prev.map((s, k) => (k === i ? 'failed' : s)));
          break; // stop honestly; finished stages are kept for retry
        }
        if (i < 8) await sleep(3200); // image service pacing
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
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div>
          <h2 style={{ fontSize: 'clamp(1.25rem, 2vw, 1.7rem)', fontWeight: 800, margin: 0 }}>
            Dream Job Story Book
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', margin: '0.25rem 0 0' }}>
            {embedded ? 'Using the reference picture above, click the dream job, add the name — and watch the journey' : 'Enter your child’s photo, click the dream job, add the name — and watch the journey'}
            from Grade 3 to the dream come true, as a storybook PDF.
          </p>
        </div>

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
                  onClick={() => setGender(g)}
                >
                  {g === 'boy' ? 'Boy' : 'Girl'}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void generate()}
            disabled={making}
            style={{ marginLeft: 'auto' }}
          >
            <Wand2 size={17} />
            {making
              ? `Making page ${Math.min(doneCount + 1, 9)} of 9…`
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
            {['Cover', ...DREAM_STAGES.map((_, i) => stageLabel(i)), 'The End'].map((label, i) => (
              <button
                key={label}
                type="button"
                className={`btn btn-sm ${page === i ? 'btn-primary' : 'btn-outline'}`}
                disabled={i >= 1 && i <= 9 && !images[i - 1]}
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
            <button type="button" className="btn btn-outline" disabled={page === 10} onClick={() => setPage(page + 1)}>
              Next <ChevronRight size={17} />
            </button>
            <button
              type="button"
              className="btn btn-accent"
              disabled={!bookReady || downloading}
              onClick={() => void downloadPdf()}
            >
              <Download size={17} />
              {downloading ? 'Making PDF…' : bookReady ? 'Download PDF book' : `Download PDF (${doneCount}/9 pages)`}
            </button>
          </div>
          {!bookReady && (
            <p className="field-hint" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <BookOpen size={15} /> The PDF unlocks when all 9 pages are ready.
              <Sparkles size={15} />
            </p>
          )}
        </section>
      )}
    </div>
  );
};

/** One A4 storybook page, in the exact Little Dreamer PDF layout. */
const BookPage: React.FC<{
  job: DreamJob;
  name: string;
  gender: DreamGender;
  page: number;
  images: (string | null)[];
}> = ({ job, name, gender, page, images }) => {
  const frame: React.CSSProperties = {
    width: 'min(100%, 520px)',
    aspectRatio: '210 / 297',
    borderRadius: 6,
    overflow: 'hidden',
    boxShadow: 'var(--shadow-lg)',
    fontFamily: 'Helvetica, Arial, sans-serif',
    display: 'flex',
    flexDirection: 'column',
  };

  if (page === 0) {
    return (
      <div style={{ ...frame, background: '#14264d', color: '#fff', textAlign: 'center' }}>
        <div style={{ height: '55%', flex: 'none' }}>
          {images[8] ? (
            <img src={images[8]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block' }} />
          ) : (
            <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#c9d4ea' }}>
              Your finished dream picture will be the cover
            </div>
          )}
        </div>
        <div style={{ padding: '6% 8%' }}>
          <div style={{ color: '#c9932b', fontWeight: 700, fontSize: 'clamp(0.55rem, 1.6vw, 0.72rem)', letterSpacing: '0.18em' }}>
            A PERSONALISED DREAM STORYBOOK
          </div>
          <h3 style={{ color: '#fff', fontSize: 'clamp(1.35rem, 4.5vw, 2rem)', margin: '0.7rem 0 0.4rem', lineHeight: 1.2 }}>
            Little Dreamer to<br />{job.title}
          </h3>
          <p style={{ color: '#c9d4ea', margin: 0, fontSize: 'clamp(0.75rem, 2.2vw, 0.9rem)' }}>
            {dreamBookSubtitle(job)}
          </p>
          <div style={{ width: 84, height: 3, background: '#c9932b', margin: '0.9rem auto 0' }} />
        </div>
      </div>
    );
  }

  if (page === 10) {
    return (
      <div style={{ ...frame, background: '#14264d', color: '#fff', textAlign: 'center', justifyContent: 'center', padding: '8%' }}>
        <div style={{ width: 84, height: 3, background: '#c9932b', margin: '0 auto 1.2rem' }} />
        {dreamSlogan(job).split('\n').map((line) => (
          <div key={line} style={{ color: '#fff', fontWeight: 700, fontSize: 'clamp(1rem, 3.6vw, 1.55rem)', lineHeight: 1.45 }}>{line}</div>
        ))}
        <p style={{ color: '#c9d4ea', fontStyle: 'italic', marginTop: '1.2rem' }}>
          {dreamClosingLine(job)}
        </p>
      </div>
    );
  }

  const i = page - 1;
  const stage = DREAM_STAGES[i];
  const kickerStage = i === 8 ? job.title : stage.stage;
  return (
    <div style={{ ...frame, background: '#f4f7fc', padding: '7.5% 7.5% 6%' }}>
      <div style={{ color: '#c9932b', fontWeight: 700, fontSize: 'clamp(0.6rem, 1.8vw, 0.75rem)', letterSpacing: '0.04em' }}>
        PAGE {i + 1} • {kickerStage.toUpperCase()} • AGE {stage.age}
      </div>
      <h3 style={{ color: '#14264d', fontSize: 'clamp(1.15rem, 3.8vw, 1.7rem)', margin: '0.35rem 0 0.8rem' }}>
        {stage.heading}
      </h3>
      {images[i] ? (
        <img
          src={images[i] as string}
          alt={`${stage.stage}, age ${stage.age}`}
          style={{ width: '100%', maxHeight: '52%', objectFit: 'contain', display: 'block', margin: '0 auto' }}
        />
      ) : (
        <div style={{ height: '52%', display: 'grid', placeItems: 'center', color: '#44506a' }}>
          This page is still being made…
        </div>
      )}
      <p style={{ color: '#44506a', textAlign: 'center', fontSize: 'clamp(0.78rem, 2.3vw, 0.95rem)', lineHeight: 1.55, margin: '0.9rem 0 0' }}>
        {dreamStoryParagraph(job, i, name, gender)}
      </p>
      <div style={{ marginTop: 'auto', textAlign: 'center', color: '#8a94ab', fontSize: '0.7rem' }}>
        {dreamBookTitle(job)} • Page {i + 1} of 9
      </div>
    </div>
  );
};
