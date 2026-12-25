// My Creations for the Superhero Storybook (user, 19 Dec 2026: "all the
// creations are stored under my creation"). The story and every finished
// picture are saved with the project, so the book can be reopened,
// finished (only missing pictures are made) and re-downloaded as the HD
// PDF at no extra cost.
import type { ThemeStory } from '../data/heroThemeStories';
import type { EkiddyProject } from '../types/ekiddy';
import { toJpeg, type JpegImage } from './dreamJobPdf';
import { prepareThemeBook, themeImageJobs, type ThemeBook } from './heroThemeBook';
import { buildThemeBookPdf } from './heroThemePdf';

export interface HeroThemeSave {
  themeId: string;
  themeLabel: string;
  childName: string;
  gender: 'boy' | 'girl';
  age: number;
  suitColours?: string;
  /** Optional dedication on the Meet the Hero page. */
  dedication?: string;
  story: ThemeStory;
  /** Finished pictures by slot (cover, pNN-wide, pNN-close, back). */
  images: Record<string, string>;
  /** Movie clips already ordered (scene id -> service job). */
  clipJobs?: Record<string, string>;
}

export const heroThemeBookFor = (s: HeroThemeSave): ThemeBook =>
  prepareThemeBook(s.story, { childName: s.childName, gender: s.gender, age: s.age, suitColours: s.suitColours, dedication: s.dedication });

export function buildHeroThemeProject(args: HeroThemeSave & {
  id: string;
  photo: string;
  createdAt: string;
  updatedAt: string;
}): EkiddyProject {
  const { id, photo, createdAt, updatedAt, ...save } = args;
  const book = heroThemeBookFor(save);
  const need = themeImageJobs(book).map((j) => j.slot);
  const complete = need.every((slot) => Boolean(save.images[slot]));
  return {
    id,
    type: 'book',
    title: book.title,
    idea: `Superhero Storybook (${save.themeLabel}): ${book.childName} becomes a superhero and saves the day.`,
    status: complete ? 'completed' : 'draft',
    sharedToLibrary: false,
    createdAt,
    updatedAt,
    heroName: book.childName,
    template: 'hero-theme-book',
    characterUploadDataUrl: photo,
    heroTheme: save,
    pages: book.story.pages.flatMap((p, i) => {
      const n = String(i + 1).padStart(2, '0');
      const img = save.images[`p${n}-wide`];
      return img
        ? [{ id: `${id}-page-${i + 1}`, pageNumber: i + 1, title: p.heading, text: [p.narration, p.dialogue ? `"${p.dialogue}"` : ''].filter(Boolean).join('\n\n'), illustrationPrompt: p.wide.scene, illustrationSvgDataUrl: img, seed: i + 1 }]
        : [];
    }),
  };
}

/** Print master: 2x high-quality canvas upscale, JPEG q0.95 (browser only). */
export async function hdJpeg(dataUrl: string, scale = 2): Promise<JpegImage> {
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

export const heroThemePdfName = (book: ThemeBook) => `${book.title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}.pdf`;

/** HD PDF from the saved story + pictures (browser only). */
export async function heroThemePdfBlob(save: HeroThemeSave, photo: string, onStep?: (done: number, total: number) => void): Promise<{ blob: Blob; name: string }> {
  const book = heroThemeBookFor(save);
  const pages = [];
  const total = book.story.pages.length + 1;
  for (let i = 0; i < book.story.pages.length; i++) {
    const n = String(i + 1).padStart(2, '0');
    pages.push({ wide: await hdJpeg(save.images[`p${n}-wide`]), close: await hdJpeg(save.images[`p${n}-close`]) });
    onStep?.(i + 1, total);
    await new Promise((r) => setTimeout(r, 0)); // let the progress bar paint
  }
  const blob = buildThemeBookPdf(book, {
    photo: await toJpeg(photo, 1024, 0.9),
    cover: await hdJpeg(save.images.cover),
    back: await hdJpeg(save.images.back),
    pages,
  });
  onStep?.(total, total);
  return { blob, name: heroThemePdfName(book) };
}
