// Hidden test page for the Cinematic Hero Storybook (user, 18 Dec 2026:
// push live for testers; reachable only at ekiddy.com/#/hero-book, not
// linked from any menu). Photo -> realistic superhero pictures -> HD
// print PDF, all with the backend engines:
//  - themed books (2 pictures per page): src/engines/heroThemeBook.ts
//  - rescue-mission books (1 picture per page): src/engines/heroStorybookPipeline.ts
import React, { useState } from 'react';
import { Download, Sparkles } from 'lucide-react';
import { THEME_STORIES } from '../data/heroThemeStories';
import { HERO_BOOK_MISSIONS, planHeroBook } from '../data/heroStorybook';
import type { RescueId } from '../data/rescueSquadTemplates';
import { toJpeg, type JpegImage } from '../engines/dreamJobPdf';
import { generateThemeBookImages, prepareThemeBook, themeImageJobs } from '../engines/heroThemeBook';
import { buildThemeBookPdf } from '../engines/heroThemePdf';
import { generateHeroBookImages, heroImageJobs, imageServiceGenerator } from '../engines/heroStorybookPipeline';
import { buildHeroStorybookPdf } from '../engines/heroStorybookPdf';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || 'https://vitalize-storynest.vercel.app';

function bytesToDataUrl(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return 'data:image/jpeg;base64,' + btoa(bin);
}

/** Print master: 2x high-quality canvas upscale, JPEG q0.95. */
async function hdJpeg(dataUrl: string, scale = 2): Promise<JpegImage> {
  const img = new Image();
  await new Promise<void>((ok, bad) => { img.onload = () => ok(); img.onerror = () => bad(new Error('image load failed')); img.src = dataUrl; });
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  const b64 = c.toDataURL('image/jpeg', 0.95).split(',')[1];
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, width: w, height: h };
}

type BookChoice = { kind: 'theme'; id: string } | { kind: 'rescue'; id: RescueId };

const CHOICES: Array<{ value: string; label: string; choice: BookChoice }> = [
  ...Object.values(THEME_STORIES).map((s) => ({
    value: `theme:${s.themeId}`, label: `${s.subtitle.replace(/^A /, '')} - ${s.heroTitle.replace(/^the /, 'The ')} (2 pictures per page)`,
    choice: { kind: 'theme', id: s.themeId } as BookChoice,
  })),
  ...HERO_BOOK_MISSIONS.map((m) => ({
    value: `rescue:${m.id}`, label: `${m.label} - ${m.heroTitle.replace(/^the /, 'The ')} (1 picture per page)`,
    choice: { kind: 'rescue', id: m.id } as BookChoice,
  })),
];

export const HeroBookPage: React.FC = () => {
  const [photo, setPhoto] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  const [age, setAge] = useState(7);
  const [colours, setColours] = useState('');
  const [choice, setChoice] = useState(CHOICES[0].value);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [pdfUrl, setPdfUrl] = useState<{ url: string; name: string } | null>(null);

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    const raw = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(file); });
    const jpeg = await toJpeg(raw, 1024, 0.9);
    setPhoto(bytesToDataUrl(jpeg.bytes));
  };

  const run = async () => {
    if (!photo || !name.trim()) { setError('Add a clear photo of the child and the child\'s name.'); return; }
    setBusy(true); setError(''); setPdfUrl(null); setDone(0); setThumbs([]);
    const picked = CHOICES.find((c) => c.value === choice)!.choice;
    const generate = imageServiceGenerator(API_BASE);
    const onProgress = (_slot: string, ok: boolean) => { if (ok) setDone((d) => d + 1); };
    try {
      const photoJpeg = await toJpeg(photo, 1024, 0.9);
      let blob: Blob; let title: string;
      if (picked.kind === 'theme') {
        const book = prepareThemeBook(THEME_STORIES[picked.id], { childName: name, gender, age, suitColours: colours || undefined });
        setTotal(themeImageJobs(book).length);
        const { images, failures } = await generateThemeBookImages({ book, photo, generate, onProgress });
        setThumbs(Object.values(images));
        if (failures.length) throw new Error(`${failures.length} picture(s) could not be made. Please try again in a minute.`);
        const pages = await Promise.all(book.story.pages.map(async (_, i) => {
          const n = String(i + 1).padStart(2, '0');
          return { wide: await hdJpeg(images[`p${n}-wide`]), close: await hdJpeg(images[`p${n}-close`]) };
        }));
        blob = buildThemeBookPdf(book, { photo: photoJpeg, cover: await hdJpeg(images.cover), back: await hdJpeg(images.back), pages });
        title = book.title;
      } else {
        const plan = planHeroBook({ childName: name, gender, age, missionId: picked.id });
        setTotal(heroImageJobs(plan).length);
        const { images, failures } = await generateHeroBookImages({ plan, photo, generate, onProgress });
        setThumbs(Object.values(images).filter((x): x is string => typeof x === 'string'));
        if (failures.length) throw new Error(`${failures.length} picture(s) could not be made. Please try again in a minute.`);
        blob = buildHeroStorybookPdf(plan, {
          photo: photoJpeg, cover: await hdJpeg(images.cover!), back: await hdJpeg(images.back!),
          pages: await Promise.all(plan.pages.map((p) => hdJpeg(images[`page-${p.number}`]!))),
        });
        title = plan.title;
      }
      setPdfUrl({ url: URL.createObjectURL(blob), name: `${title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}.pdf` });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <h1 style={{ margin: 0 }}>Cinematic Hero Storybook <span className="field-hint">(test)</span></h1>
        <p className="field-hint" style={{ margin: 0 }}>
          Upload a clear, front-facing photo of the child. We turn the child into an original superhero and make a
          realistic, cinematic storybook with an HD print PDF. Takes about 5 to 15 minutes.
        </p>
        <div className="field-group">
          <label className="field-label" htmlFor="hb-photo">Child's photo *</label>
          <input id="hb-photo" type="file" accept="image/*" disabled={busy} onChange={(e) => onPhoto(e.target.files?.[0])} />
          {photo ? <img src={photo} alt="Uploaded child" style={{ width: 140, height: 140, objectFit: 'cover', borderRadius: 12 }} /> : null}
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
        </div>
        {choice.startsWith('theme:') ? (
          <div className="field-group">
            <label className="field-label" htmlFor="hb-colours">Suit colours <span className="field-hint">(optional, e.g. "red and gold")</span></label>
            <input id="hb-colours" className="input" value={colours} maxLength={60} disabled={busy} onChange={(e) => setColours(e.target.value)} />
          </div>
        ) : null}
        <button type="button" className="btn btn-primary" disabled={busy} onClick={run}>
          <Sparkles size={18} /> {busy ? `Making pictures... ${done} of ${total}` : 'Make my hero storybook'}
        </button>
        {error ? <p role="alert" style={{ color: 'var(--color-danger)', margin: 0 }}>{error}</p> : null}
        {pdfUrl ? (
          <a className="btn btn-accent" href={pdfUrl.url} download={pdfUrl.name}><Download size={18} /> Download HD storybook PDF</a>
        ) : null}
      </section>
      {thumbs.length ? (
        <section className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.5rem' }}>
          {thumbs.map((t, i) => <img key={i} src={t} alt={`Picture ${i + 1}`} style={{ width: '100%', borderRadius: 8 }} />)}
        </section>
      ) : null}
    </div>
  );
};

export default HeroBookPage;
