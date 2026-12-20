// Superhero Storybook page (user, 18 Dec 2026: open to every user;
// reachable from the home page, the menu and ekiddy.com/#/hero-book). Photo -> realistic superhero pictures -> HD
// print PDF, all with the backend engines:
// One theme per book, max 12 pages, 2 pictures per page:
// src/engines/heroThemeBook.ts + src/engines/heroThemePdf.ts
import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle, Download, FolderKanban, Loader2, Sparkles, XCircle } from 'lucide-react';
import { THEME_STORIES, type ThemeStory } from '../data/heroThemeStories';
import { HERO_THEMES } from '../data/heroThemes';
import { heroPromptSpecFor } from '../data/heroPromptSpecs';
import { toJpeg } from '../engines/dreamJobPdf';
import { useEkiddy } from '../context/EkiddyContext';
import { buildHeroThemeProject, heroThemePdfBlob, type HeroThemeSave } from '../engines/heroThemeProject';
import { generateThemeBookImages, outlineThemeStory, prepareThemeBook, themeImageJobs, writeThemeStory } from '../engines/heroThemeBook';
import { imageServiceGenerator } from '../engines/heroStorybookPipeline';
import { HeroFilmPanel } from '../components/HeroFilmPanel';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || 'https://vitalize-storynest.vercel.app';

function bytesToDataUrl(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return 'data:image/jpeg;base64,' + btoa(bin);
}

type Stage = 'idle' | 'story' | 'pictures' | 'pdf' | 'done' | 'error';
type SlotState = 'wait' | 'work' | 'ok' | 'fail';

const slotLabel = (slot: string) => {
  if (slot === 'cover') return 'Front cover';
  if (slot === 'back') return 'Back cover';
  const m = /^p(\d+)-(wide|close)$/.exec(slot);
  return m ? `Page ${Number(m[1])} - ${m[2] === 'wide' ? 'big scene' : 'close-up'}` : slot;
};
const clock = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const STORY_SECONDS = 160;

const StepRow: React.FC<{ state: 'wait' | 'work' | 'ok' | 'fail'; label: string; detail?: string }> = ({ state, label, detail }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.92rem' }}>
    {state === 'ok' ? <CheckCircle2 size={18} style={{ color: 'var(--color-success, #2bb673)' }} />
      : state === 'work' ? <Loader2 size={18} className="spin" style={{ color: 'var(--color-primary, #7c6cff)', animation: 'spin 1s linear infinite' }} />
      : state === 'fail' ? <XCircle size={18} style={{ color: 'var(--color-danger)' }} />
      : <Circle size={18} style={{ opacity: 0.4 }} />}
    <span style={{ fontWeight: state === 'work' ? 700 : 500, opacity: state === 'wait' ? 0.6 : 1 }}>{label}</span>
    {detail ? <span className="field-hint" style={{ marginLeft: 'auto' }}>{detail}</span> : null}
  </div>
);

const CHOICES = HERO_THEMES.map((t) => ({ value: t.id, label: `${t.label} - ${t.heroTitle.replace(/^the /, 'The ')}` }));

export const HeroBookPage: React.FC = () => {
  const { projects, editingProjectId, saveProject, navigate, setReaderProject } = useEkiddy();
  const newId = () => `herobook-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const projectRef = useRef<{ id: string; createdAt: string }>({ id: newId(), createdAt: new Date().toISOString() });
  const [photo, setPhoto] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  const [age, setAge] = useState(7);
  const [colours, setColours] = useState('');
  const [choice, setChoice] = useState(CHOICES[0].value);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState('');
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [dedication, setDedication] = useState('');
  const [consent, setConsent] = useState(false);
  const [photoNote, setPhotoNote] = useState('');
  // Leaving mid-book loses the run (finished pictures stay in My Creations).
  useEffect(() => {
    if (!busy) return undefined;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);
  const [doneSave, setDoneSave] = useState<HeroThemeSave | null>(null);
  const [pdfUrl, setPdfUrl] = useState<{ url: string; name: string } | null>(null);
  const [stage, setStage] = useState<Stage>('idle');
  const [storyFresh, setStoryFresh] = useState(false);
  const [slots, setSlots] = useState<Record<string, SlotState>>({});
  const [slotOrder, setSlotOrder] = useState<string[]>([]);
  const [live, setLive] = useState<Record<string, string>>({});
  const [pdfStep, setPdfStep] = useState({ done: 0, total: 13 });
  const [bookTitle, setBookTitle] = useState('');
  const [startedAt, setStartedAt] = useState(0);
  const [stageAt, setStageAt] = useState(0);
  const [picsAt, setPicsAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!busy) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [busy]);
  // "Try again" keeps the story and finished pictures, and only fills the gaps.
  const cache = useRef<{ key: string; story?: ThemeStory; images: Record<string, string> }>({ key: '', images: {} });
  const keyOf = (p: string, n: string, g: string, a: number, c: string, t: string) => [p.length, p.slice(-64), n.trim(), g, a, c, t].join('|');

  // Reopened from My Creations: restore the book, keep its story and pictures.
  useEffect(() => {
    const saved = projects.find((p) => p.id === editingProjectId && p.heroTheme);
    if (!saved?.heroTheme || !saved.characterUploadDataUrl) return;
    const h = saved.heroTheme;
    projectRef.current = { id: saved.id, createdAt: saved.createdAt };
    setPhoto(saved.characterUploadDataUrl); setName(h.childName); setGender(h.gender); setAge(h.age);
    setColours(h.suitColours || ''); setChoice(h.themeId); setDedication(h.dedication || ''); setConsent(true);
    cache.current = { key: keyOf(saved.characterUploadDataUrl, h.childName, h.gender, h.age, h.suitColours || '', h.themeId), story: h.story, images: { ...h.images } };
    setThumbs(Object.values(h.images));
    // A finished book can be made into a movie straight away.
    const needed = ['cover', 'back', ...h.story.pages.map((_, i) => `p${String(i + 1).padStart(2, '0')}-wide`)];
    if (needed.every((k) => h.images[k])) setDoneSave(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingProjectId]);

  /** Save the book (story + finished pictures) to My Creations. */
  const saveToCreations = (theme: (typeof HERO_THEMES)[number], story: ThemeStory, photoUrl: string) => {
    const save: HeroThemeSave = { themeId: theme.id, themeLabel: theme.label, childName: name, gender, age, suitColours: colours || undefined, dedication: dedication.trim() || undefined, story, images: { ...cache.current.images } };
    saveProject(buildHeroThemeProject({ ...save, id: projectRef.current.id, photo: photoUrl, createdAt: projectRef.current.createdAt, updatedAt: new Date().toISOString() }));
    return save;
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoNote('');
    if (file.size > 25 * 1024 * 1024) { setPhotoNote('That photo is too large (over 25 MB). Please choose a smaller one.'); return; }
    try {
      const raw = await new Promise<string>((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => bad(new Error('read')); r.readAsDataURL(file); });
      const size = await new Promise<{ w: number; h: number }>((ok, bad) => { const i = new Image(); i.onload = () => ok({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => bad(new Error('decode')); i.src = raw; });
      const jpeg = await toJpeg(raw, 1024, 0.9);
      setPhoto(bytesToDataUrl(jpeg.bytes));
      if (Math.min(size.w, size.h) < 400) setPhotoNote('This photo is quite small, so the face may not match well. A sharper photo works best.');
    } catch {
      setPhotoNote('We could not open that photo. Please use a JPG or PNG (iPhone HEIC photos: export or screenshot as JPG first).');
    }
  };

  const run = async () => {
    if (!photo || !name.trim()) { setError('Add a clear photo of the child and the child\'s name.'); return; }
    if (!consent) { setError('Please confirm you are the parent or guardian and have permission to use this photo.'); return; }
    setBusy(true); setError(''); setPdfUrl(null); setDone(0); setThumbs([]);
    const t0 = Date.now();
    setStartedAt(t0); setStageAt(t0); setNow(t0); setSlots({}); setSlotOrder([]); setPdfStep({ done: 0, total: 13 }); setStoryFresh(false);
    const theme = HERO_THEMES.find((t) => t.id === choice)!;
    const key = keyOf(photo, name, gender, age, colours, choice);
    if (cache.current.key !== key) {
      // Different child or theme: a new book in My Creations.
      if (cache.current.key) projectRef.current = { id: newId(), createdAt: new Date().toISOString() };
      cache.current = { key, images: {} };
    }
    const service = imageServiceGenerator(API_BASE);
    const generate: typeof service = async (req) => {
      const hit = cache.current.images[req.slot];
      if (hit) return hit;
      setSlots((m) => ({ ...m, [req.slot]: 'work' }));
      const img = await service(req);
      cache.current.images[req.slot] = img;
      setLive((m) => ({ ...m, [req.slot]: img }));
      return img;
    };
    let story: ThemeStory | undefined;
    let made = 0;
    const onProgress = (slot: string, ok: boolean) => {
      setSlots((m) => ({ ...m, [slot]: ok ? 'ok' : 'fail' }));
      if (!ok) return;
      setDone((d) => d + 1);
      // Keep My Creations up to date while pictures arrive.
      if (story && ++made % 4 === 0) saveToCreations(theme, story, photo);
    };
    try {
      // Story: hand-written when the theme has one, else freshly written
      // by the story writer (one retry), else the outline backup.
      story = THEME_STORIES[theme.id] || cache.current.story;
      setStage('story');
      setDoneSave(null);
      if (!story) {
        setStoryFresh(true);
        setPhase('Writing your story... (about 2 to 3 minutes)');
        for (let attempt = 0; attempt < 2 && !story; attempt++) {
          if (attempt) await new Promise((r) => setTimeout(r, 4000)); // server allows one call per 3 s
          try { story = await writeThemeStory(API_BASE, theme, { gender, age }); } catch { /* retry, then backup */ }
        }
        story = story || outlineThemeStory(theme);
        cache.current.story = story;
      }
      saveToCreations(theme, story, photo);
      const book = prepareThemeBook(story, { childName: name, gender, age, suitColours: colours || undefined, dedication });
      const order = themeImageJobs(book).map((j) => j.slot);
      setTotal(order.length);
      setSlotOrder(order);
      setSlots(Object.fromEntries(order.map((sl) => [sl, cache.current.images[sl] ? 'ok' : 'wait'])));
      setLive({ ...cache.current.images });
      setBookTitle(book.title);
      setStage('pictures'); setPicsAt(Date.now());
      setPhase('');
      const { images, failures } = await generateThemeBookImages({ book, photo, generate, onProgress });
      const save = saveToCreations(theme, story, photo);
      setDoneSave(save);
      setThumbs(Object.values(images));
      if (failures.length) throw new Error(`${failures.length} picture(s) could not be made. Your book is saved in My Creations; press the button again in a minute to finish it.`);
      setPhase('Making your HD PDF...');
      setStage('pdf'); setStageAt(Date.now());
      const pdf = await heroThemePdfBlob(save, photo, (d, t) => setPdfStep({ done: d, total: t }));
      setPdfUrl({ url: URL.createObjectURL(pdf.blob), name: pdf.name });
      setStage('done');
    } catch (e) {
      setStage('error');
      const msg = e instanceof Error ? e.message : '';
      setError(/429|limit/i.test(msg)
        ? 'Today\'s picture limit has been reached. Your book is saved in My Creations; come back tomorrow and press the button to finish it.'
        : msg || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
      setPhase('');
    }
  };

  const okCount = slotOrder.filter((sl) => slots[sl] === 'ok').length;
  const storyPct = stage === 'story' ? (storyFresh ? 15 * Math.min(0.95, (now - stageAt) / 1000 / STORY_SECONDS) : 15) : 15;
  const pct = Math.round(
    stage === 'story' ? storyPct
      : stage === 'pictures' || stage === 'error' ? 15 + (slotOrder.length ? (77 * okCount) / slotOrder.length : 0)
      : stage === 'pdf' ? 92 + (8 * pdfStep.done) / pdfStep.total
      : stage === 'done' ? 100 : 0,
  );
  const working = slotOrder.filter((sl) => slots[sl] === 'work');
  const freshDone = Math.max(0, done);
  const picsLeftMs = stage === 'pictures' && freshDone >= 3 ? ((now - picsAt) / freshDone) * (slotOrder.length - okCount) : null;
  const leftText = stage === 'story' && storyFresh ? `about ${Math.max(1, Math.ceil((STORY_SECONDS - (now - stageAt) / 1000) / 60) + 8)} min left`
    : picsLeftMs !== null ? `about ${Math.max(1, Math.ceil(picsLeftMs / 60000))} min left`
    : stage === 'pdf' ? 'almost done' : '';
  const stepState = (s0: Stage): SlotState => {
    const orderS: Stage[] = ['story', 'pictures', 'pdf', 'done'];
    const cur = stage === 'error' ? 'pictures' : stage;
    const a = orderS.indexOf(s0), b = orderS.indexOf(cur);
    if (b > a) return 'ok';
    if (b === a) return stage === 'error' ? 'fail' : 'work';
    return 'wait';
  };
  const showProgress = stage !== 'idle';

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <h1 style={{ margin: 0 }}>Superhero Storybook</h1>
        <p className="field-hint" style={{ margin: 0 }}>
          Upload a clear, front-facing photo of the child. We turn the child into an original superhero and make a
          realistic, cinematic 12-page storybook (two pictures on every page) with an HD print PDF. Takes about 10 to 15 minutes; keep this page open. Every book is saved in My Creations, where you can download it again.
        </p>
        <div className="field-group">
          <label className="field-label" htmlFor="hb-photo">Child's photo *</label>
          <input id="hb-photo" type="file" accept="image/*" disabled={busy} onChange={(e) => onPhoto(e.target.files?.[0])} />
          <p className="field-hint" style={{ margin: 0 }}>Best results: one child, face clearly visible and looking at the camera, good daylight, no sunglasses, hat or face paint. A head-and-shoulders photo works best.</p>
          {photo ? <img src={photo} alt="Uploaded child" style={{ width: 140, height: 140, objectFit: 'cover', borderRadius: 12 }} /> : null}
          {photoNote ? <p role="alert" style={{ color: 'var(--color-danger)', margin: 0 }}>{photoNote}</p> : null}
        </div>
        <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
          <div className="field-group" style={{ flex: '2 1 220px' }}>
            <label className="field-label" htmlFor="hb-name">Child's name *</label>
            <input id="hb-name" className="input" value={name} maxLength={30} disabled={busy} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field-group" style={{ flex: '1 1 120px' }}>
            <label className="field-label" htmlFor="hb-gender">Boy or girl</label>
            <select id="hb-gender" className="select" value={gender} disabled={busy} onChange={(e) => setGender(e.target.value as 'boy' | 'girl')}>
              <option value="boy">Boy</option><option value="girl">Girl</option>
            </select>
          </div>
          <div className="field-group" style={{ flex: '1 1 100px' }}>
            <label className="field-label" htmlFor="hb-age">Age</label>
            <input id="hb-age" className="input" type="number" min={2} max={15} value={age} disabled={busy} onChange={(e) => setAge(Number(e.target.value) || 7)} />
          </div>
        </div>
        <div className="field-group">
          <label className="field-label" htmlFor="hb-theme">Story</label>
          <select id="hb-theme" className="select" value={choice} disabled={busy} onChange={(e) => setChoice(e.target.value)}>
            {CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          {(() => {
            const t = HERO_THEMES.find((x) => x.id === choice);
            const sp = heroPromptSpecFor(choice);
            return t ? (
              <p className="field-hint" style={{ margin: 0 }}>
                Power: {name.trim() || 'your child'} {t.powerLine}.{sp ? ` Big moments: ${sp.beats.map((b) => b.title).join(' > ')}.` : ''}
              </p>
            ) : null;
          })()}
        </div>
        {(
          <div className="field-group">
            <label className="field-label" htmlFor="hb-colours">Suit colours <span className="field-hint">(optional, e.g. "red and gold")</span></label>
            <input id="hb-colours" className="input" value={colours} maxLength={60} disabled={busy} onChange={(e) => setColours(e.target.value)} />
          </div>
        )}
        <div className="field-group">
          <label className="field-label" htmlFor="hb-dedication">Dedication <span className="field-hint">(optional, printed on the Meet the Hero page)</span></label>
          <input id="hb-dedication" className="input" value={dedication} maxLength={200} disabled={busy} placeholder="To our brave Varnika, love Mum and Dad" onChange={(e) => setDedication(e.target.value)} />
        </div>
        <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', fontSize: '0.88rem' }}>
          <input type="checkbox" checked={consent} disabled={busy} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 3 }} />
          <span>I am this child's parent or guardian (or have their permission) and agree to the photo being used to make this book. The photo is only used to make the pictures.</span>
        </label>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={run}>
          <Sparkles size={18} /> {busy ? `${phase || `Making pictures... ${done} of ${total}`} ${pct}%` : stage === 'error' ? 'Finish my storybook (keeps finished pictures)' : 'Make my hero storybook'}
        </button>
        {error ? <p role="alert" style={{ color: 'var(--color-danger)', margin: 0 }}>{error}</p> : null}
      </section>
      <style>{'@keyframes spin { to { transform: rotate(360deg); } }'}</style>
      {showProgress ? (
        <section className="card" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{stage === 'done' ? 'Your storybook is ready!' : stage === 'error' ? 'Paused' : 'Making your storybook'}{bookTitle ? `: ${bookTitle}` : ''}</h2>
            <span style={{ fontSize: '1.6rem', fontWeight: 800 }}>{pct}%</span>
          </div>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ height: 14, borderRadius: 99, background: 'var(--color-surface-2, rgba(255,255,255,0.08))', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', borderRadius: 99, background: stage === 'error' ? 'var(--color-danger)' : 'linear-gradient(90deg, #7c6cff, #ffb347)', transition: 'width 0.6s ease' }} />
          </div>
          <div className="field-hint" style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span>Time so far {clock((busy ? now : Date.now()) - startedAt)}</span>
            {busy && leftText ? <span>{leftText}</span> : null}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <StepRow state={stepState('story')} label={storyFresh ? 'Writing a brand-new 12-chapter story' : 'Story ready'} detail={stage === 'story' && storyFresh ? `${clock(now - stageAt)} of about 2-3 min` : undefined} />
            <StepRow state={stepState('pictures')} label="Painting the pictures (2 per page, face matched to the photo)" detail={slotOrder.length ? `${okCount} of ${slotOrder.length}` : undefined} />
            <StepRow state={stepState('pdf')} label="Building the HD print PDF" detail={stage === 'pdf' ? `${pdfStep.done} of ${pdfStep.total}` : undefined} />
            <StepRow state={stage === 'done' ? 'ok' : 'wait'} label="Saved to My Creations and ready to download" />
          </div>
          {stage === 'pictures' && working.length ? (
            <p className="field-hint" style={{ margin: 0 }}>Now painting: {working.map(slotLabel).join(', ')}</p>
          ) : null}
          {slotOrder.length ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: '0.4rem' }}>
              {slotOrder.map((sl) => (
                <div key={sl} title={slotLabel(sl)} style={{ position: 'relative', aspectRatio: sl.endsWith('close') ? '1 / 1' : '3 / 2', borderRadius: 8, overflow: 'hidden', background: 'var(--color-surface-2, rgba(255,255,255,0.06))', border: slots[sl] === 'work' ? '2px solid #7c6cff' : slots[sl] === 'fail' ? '2px solid var(--color-danger)' : '1px solid rgba(255,255,255,0.08)' }}>
                  {live[sl] ? <img src={live[sl]} alt={slotLabel(sl)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
                  <span style={{ position: 'absolute', left: 4, bottom: 3, fontSize: '0.62rem', padding: '1px 5px', borderRadius: 6, background: 'rgba(0,0,0,0.6)', color: '#fff' }}>
                    {slotLabel(sl).replace('Page ', 'P').replace(' - big scene', ' scene').replace(' - close-up', ' close')}{slots[sl] === 'work' ? ' ...' : slots[sl] === 'fail' ? ' !' : ''}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
      {stage === 'done' && pdfUrl ? (
        <section className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {live.cover ? <img src={live.cover} alt="Book cover" style={{ width: 180, borderRadius: 10 }} /> : null}
          <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <h2 style={{ margin: 0 }}>{bookTitle}</h2>
            <p className="field-hint" style={{ margin: 0 }}>12 chapters, 2 pictures per page, HD print quality. It is also saved in My Creations, so you can download it again any time.</p>
            <a className="btn btn-accent" href={pdfUrl.url} download={pdfUrl.name}><Download size={18} /> Download HD storybook PDF</a>
            <button type="button" className="btn btn-outline" onClick={() => { const pr = projects.find((x) => x.id === projectRef.current.id); if (pr) setReaderProject(pr); }}>Read it online</button>
            <button type="button" className="btn btn-outline" onClick={() => navigate('projects')}><FolderKanban size={16} /> Open My Creations</button>
          </div>
        </section>
      ) : null}
      {(stage === 'done' || stage === 'idle') && doneSave ? (
        <HeroFilmPanel
          save={doneSave}
          onFilm={(film) => {
            const pr = projects.find((x) => x.id === projectRef.current.id);
            if (pr) saveProject({ ...pr, film: { ...film, madeAt: new Date().toISOString() }, updatedAt: new Date().toISOString() });
          }}
        />
      ) : null}
      {stage === 'idle' && thumbs.length ? (
        <section className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.5rem' }}>
          {thumbs.map((t, i) => <img key={i} src={t} alt={`Picture ${i + 1}`} style={{ width: '100%', borderRadius: 8 }} />)}
        </section>
      ) : null}
    </div>
  );
};

export default HeroBookPage;
