// PDF from a storyboard image (user, 17 Dec 2026): the PDF text is
// NATIVE rendered text on top (old approved design: banner + title
// + paragraph), and ONLY the picture (scene with its background,
// no baked banner/title/paragraph/footer) is cropped from each
// storyboard panel and shown large below the text. Whole-panel
// baked-text crops letterboxed on A4 were rejected. No new image
// generation in this step; back cover always included.
import { comicPage } from './comicPdf';
import { COMIC_PAGE } from '../data/comicDesign';
import { sliceStoryboardGrid } from './storyboardGrid';
import {
  assemblePdf, setActiveTamilFont, type JpegImage,
} from './dreamJobPdf';
import {
  cleanParagraph, detectedPictureCropRects, panelCropRects,
  type PanelRowStats, type StoryboardPanel, type StoryboardPlan,
} from '../data/storyboardFlow';
import { chapterContents } from '../data/storybookEngine';

export async function storyboardPanels(
  storyboardImage: string, plan: StoryboardPlan,
): Promise<string[]> {
  return sliceStoryboardGrid(storyboardImage, plan.cols, plan.rows, plan.panels);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('storyboard image load failed'));
    img.src = src;
  });
}

/** HD embed size: 2x the native crop. Upscaling adds no real
 * detail, but a high-quality smooth upscale + mild sharpen stops
 * PDF viewers doing their own poor scaling of a ~570px crop over
 * the picture box (17 Dec 2026 "photo not HD in PDF"). */
export const HD_UPSCALE = 2;
export const hdEmbedSize = (w: number, h: number): { width: number; height: number } => ({
  width: Math.round(w * HD_UPSCALE), height: Math.round(h * HD_UPSCALE),
});

function sharpen(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Mild unsharp kernel; amount kept low so faces stay natural.
  const src = ctx.getImageData(0, 0, w, h);
  const out = ctx.createImageData(w, h);
  const s = src.data; const o = out.data;
  const amount = 0.35;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const xm = Math.max(0, x - 1); const xp = Math.min(w - 1, x + 1);
      const ym = Math.max(0, y - 1); const yp = Math.min(h - 1, y + 1);
      for (let c = 0; c < 3; c++) {
        const blur = (s[(y * w + xm) * 4 + c] + s[(y * w + xp) * 4 + c]
          + s[(ym * w + x) * 4 + c] + s[(yp * w + x) * 4 + c]) / 4;
        o[i + c] = Math.max(0, Math.min(255, s[i + c] + amount * (s[i + c] - blur)));
      }
      o[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
}

/** Scan real pixels: per panel, 200 rows of purple/cream stats
 * so the picture crop can find the baked banner + paragraph
 * block wherever the model actually drew it (17 Dec 2026
 * screenshot: fixed 34% crop kept baked text in the picture).
 * Returns nulls on any failure → fixed-fraction fallback. */
export function scanPanelRowStats(
  img: HTMLImageElement, plan: StoryboardPlan, count: number,
): (PanelRowStats[] | null)[] {
  try {
    const fullW = img.naturalWidth || img.width;
    const fullH = img.naturalHeight || img.height;
    const scale = Math.min(1, 1080 / fullW);
    const w = Math.max(colsMin(plan), Math.round(fullW * scale));
    const h = Math.round(fullH * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return Array(count).fill(null);
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const cells = panelCropRects(w, h, plan.cols, plan.rows, count);
    const ROWS = 200;
    const COLS = 48;
    return cells.map((cell) => Array.from({ length: ROWS }, (_, r) => {
      const y = Math.min(h - 1, Math.floor(cell.y + ((r + 0.5) / ROWS) * cell.h));
      let purple = 0;
      let cream = 0;
      for (let c = 0; c < COLS; c++) {
        const x = Math.min(w - 1, Math.floor(cell.x + ((c + 0.5) / COLS) * cell.w));
        const i = (y * w + x) * 4;
        const R = data[i]; const G = data[i + 1]; const B = data[i + 2];
        // Deep banner purple (#3a1c6b family): blue > red > green, dark.
        if (B > R + 12 && R > G + 4 && B < 175 && R < 130) purple++;
        // Warm cream paragraph ground (#fbf6ea family): bright, R>=G>=B.
        else if (R > 232 && G > 218 && B > 188 && R >= G && G >= B - 6 && R - B < 52) cream++;
      }
      return { purple: purple / COLS, cream: cream / COLS };
    }));
  } catch {
    return Array(count).fill(null);
  }
}
const colsMin = (plan: StoryboardPlan): number => plan.cols * 120;

/** Detected picture rects for the loaded storyboard image. */
function pictureRectsFor(
  img: HTMLImageElement, plan: StoryboardPlan, kinds: StoryboardPanel['kind'][],
): { x: number; y: number; w: number; h: number }[] {
  const fullW = img.naturalWidth || img.width;
  const fullH = img.naturalHeight || img.height;
  return detectedPictureCropRects(
    fullW, fullH, plan, kinds, scanPanelRowStats(img, plan, kinds.length),
  );
}

/** Crop ONLY the illustration zone of each panel and encode ONCE
 * at JPEG q0.98 (previously crop q0.95 was re-encoded q0.95 by
 * toJpeg — double JPEG loss). Returns embed-ready images. */
export async function storyboardPictureCrops(
  storyboardImage: string, plan: StoryboardPlan, panels: StoryboardPanel[],
): Promise<JpegImage[]> {
  const img = await loadImage(storyboardImage);
  const rects = pictureRectsFor(img, plan, panels.map((p) => p.kind));
  return rects.map((r) => {
    const { width, height } = hdEmbedSize(r.w, r.h);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, width, height);
    sharpen(ctx, width, height);
    const b64 = canvas.toDataURL('image/jpeg', 0.98).split(',')[1];
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, width, height };
  });
}

export interface StoryboardPdfMeta {
  /** Native cover title lines, e.g. ['THOR', 'THE HERO']. */
  coverTitleLines: string[];
  backHeadingLines: string[];
  backBlurb: string;
  backTaglines: string[];
  childName?: string;
  /** Story language: full English only. */
  language?: 'English';
  /** Approved hybrid story: panel paragraphs used exactly. */
  approvedStory?: boolean;
}

/** One PDF page as composed for buildStoryboardPdf. (The story
 * PDF preview UI was removed 17 Dec 2026 at the user's word —
 * storyboard preview only, then download the PDF.) */
export interface StoryboardPdfPage {
  kind: 'cover' | 'dedication' | 'chapter' | 'about' | 'back';
  imageIndex: number; // panel whose picture crop this page shows
  banner: string;
  titleLines: string[];
  paragraph: string;
  footer: string;
  taglines?: string[];
  milestone?: string;
  quote?: string;
  emotion?: string;
  role?: string;
  chapterNumber?: number;
  stageLine?: string;
}

export function storyboardPdfPages(
  plan: StoryboardPlan, title: string, panels: StoryboardPanel[], meta: StoryboardPdfMeta,
): StoryboardPdfPage[] {
  const chapters = panels.filter((p) => p.kind === 'chapter');
  const coverIdx = panels.findIndex((p) => p.kind === 'cover');
  const backIdx = panels.findIndex((p) => p.kind === 'back');
  const lastChapterIdx = panels.map((p, i) => (p.kind === 'chapter' ? i : -1)).filter((i) => i >= 0).pop() ?? coverIdx;
  const backImageIdx = backIdx >= 0 ? backIdx : lastChapterIdx;
  const cover = panels[coverIdx];
  const totalPages = plan.storyPages + 4;
  return [
    {
      kind: 'cover', imageIndex: coverIdx, banner: cover.banner,
      titleLines: meta.coverTitleLines, paragraph: cleanParagraph(`${cover.paragraph}. A story of dreams, hard work and never giving up.`),
      footer: cover.footer,
    },
    {
      kind: 'dedication' as const, imageIndex: coverIdx, banner: '',
      titleLines: ['A SPECIAL DEDICATION'], paragraph: '', footer: 'ekiddy.com',
    },
    ...chapters.map((panel, n) => {
      // Fuller contents (user 19:50 IST): 6-8 sentence paragraph
      // + milestone + quote, deterministic per chapter stage.
      const contents = meta.approvedStory ? {
        paragraph: panel.paragraph,
        milestone: panel.milestone || '',
        quote: panel.quote || '',
        stageLine: `Chapter ${n + 1} of ${plan.storyPages}${panel.age ? ` - Age ${panel.age}` : ''}`,
      } : chapterContents({
        childName: meta.childName?.trim() || title,
        role: title.replace(/^.*?\bthe\s+/i, '') || title,
        baseParagraph: panel.paragraph,
        age: panel.age, index: n, total: plan.storyPages,
        emotionOverride: { label: panel.emotion, feeling: panel.feeling, milestone: panel.milestone, quote: panel.quote },
      });
      return {
        kind: 'chapter' as const, imageIndex: panels.indexOf(panel), banner: panel.banner,
        titleLines: [panel.title], paragraph: contents.paragraph,
        milestone: contents.milestone, quote: contents.quote, stageLine: contents.stageLine,
        emotion: panel.emotion, chapterNumber: n + 1,
        footer: `${title} - Story page ${n + 1} of ${plan.storyPages} - Book page ${n + 3} of ${totalPages} - ekiddy.com`,
      };
    }),
    {
      kind: 'about' as const, imageIndex: lastChapterIdx, banner: '',
      titleLines: ['ABOUT THE AUTHOR'], paragraph: '', footer: 'ekiddy.com',
    },
    {
      kind: 'back', imageIndex: backImageIdx, banner: '',
      titleLines: meta.backHeadingLines,
      paragraph: cleanParagraph(`${meta.backBlurb} From a small childhood dream to a grown-up promise kept, this is a story about studying with patience, practising with courage, and using every lesson to help others. Read it again whenever you need to remember that big dreams grow one brave day at a time.`),
      footer: 'ekiddy.com',
      taglines: [...meta.backTaglines,
        'The journey: dream, study, practise, achieve, help, give back.',
        '"Dream big, work hard, be kind, and never give up."'],
    },
  ];
}

/** Picture-only crop data URLs (reader pages saved with the book). */
export async function storyboardPictureCropUrls(
  storyboardImage: string, plan: StoryboardPlan, panels: StoryboardPanel[],
): Promise<string[]> {
  const img = await loadImage(storyboardImage);
  const rects = pictureRectsFor(img, plan, panels.map((p) => p.kind));
  return rects.map((r) => {
    const canvas = document.createElement('canvas');
    canvas.width = r.w;
    canvas.height = r.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    return canvas.toDataURL('image/jpeg', 0.92);
  });
}

/** Picture-only crops by panel kind — re-crops a SAVED storyboard
 * sheet for the reader (old saves stored whole panels
 * with baked text; re-cropping is free, no generation). */
export async function storyboardPictureCropUrlsByKinds(
  storyboardImage: string, plan: StoryboardPlan, kinds: StoryboardPanel['kind'][],
): Promise<string[]> {
  const img = await loadImage(storyboardImage);
  return pictureRectsFor(img, plan, kinds).map((r) => {
    const canvas = document.createElement('canvas');
    canvas.width = r.w;
    canvas.height = r.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    return canvas.toDataURL('image/jpeg', 0.92);
  });
}

export async function buildStoryboardPdf(
  storyboardImage: string,
  plan: StoryboardPlan,
  title: string,
  panels: StoryboardPanel[],
  meta: StoryboardPdfMeta,
): Promise<Blob> {
  const chapters = panels.filter((p) => p.kind === 'chapter');
  if (chapters.length !== plan.storyPages) {
    throw new Error(`Storyboard PDF needs ${plan.storyPages} chapter panels, got ${chapters.length}`);
  }
  // Single q0.98 encode at 2x embed size (HD fix, 17 Dec 2026).
  const images = await storyboardPictureCrops(storyboardImage, plan, panels);
  return composeStoryboardPdf(images, plan, title, panels, meta);
}

/** One Ultra HD panel picture at native size (no upscale: the
 * generated picture itself is ~1536px wide, ~219 DPI in the
 * picture box). Native pixels embedded as-is (no downscale),
 * single JPEG q0.98 encode. */
export async function ultraHdJpegImage(dataUrl: string): Promise<JpegImage> {
  const img = await loadImage(dataUrl);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  ctx.drawImage(img, 0, 0, width, height);
  const b64 = canvas.toDataURL('image/jpeg', 0.98).split(',')[1];
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, width, height };
}

/** PDF from separately generated Ultra HD panels (cover + N
 * chapters + back, aligned with ultraHdPanels order), same FB
 * design and contents as the standard storyboard PDF. */
export async function buildUltraHdStoryboardPdf(
  ultraImages: string[],
  plan: StoryboardPlan,
  title: string,
  panels: StoryboardPanel[],
  meta: StoryboardPdfMeta,
): Promise<Blob> {
  if (ultraImages.length !== panels.length || ultraImages.some((i) => !i)) {
    throw new Error(`Ultra HD PDF needs ${panels.length} finished pictures, got ${ultraImages.filter(Boolean).length}`);
  }
  const images = await Promise.all(ultraImages.map(ultraHdJpegImage));
  return composeStoryboardPdf(images, plan, title, panels, meta);
}

async function composeStoryboardPdf(
  images: JpegImage[],
  plan: StoryboardPlan,
  title: string,
  panels: StoryboardPanel[],
  meta: StoryboardPdfMeta,
): Promise<Blob> {
  const names = images.map((_, i) => `Im${i + 1}`);
  // Comic design (user reference 18 Dec 2026): landscape pages,
  // yellow banner + narration box + speech bubble + PAGE tag,
  // all native text over image-only realistic panels.
  const child = meta.childName?.trim() || title;
  const pages: string[] = storyboardPdfPages(plan, title, panels, meta).map((page, pageIdx) => {
    const i = page.imageIndex;
    const pageNumber = pageIdx + 1;
    if (page.kind === 'cover') {
      return comicPage(names, i, images[i], {
        kind: 'cover', seed: `${title}-cover`, title: page.titleLines.join(' '),
        paragraph: page.paragraph, kicker: page.banner, language: meta.language,
      }, pageNumber);
    }
    if (page.kind === 'dedication') {
      return comicPage(names, i, images[i], {
        kind: 'text', seed: `${title}-dedication`, title: 'A Special Dedication',
        paragraph: `This book is dedicated to ${child}, whose brave, curious heart makes every day an adventure. May every dream you hold grow a little closer each day.`,
        emotion: 'Grateful Heart', language: meta.language,
      }, pageNumber);
    }
    if (page.kind === 'about') {
      return comicPage(names, i, images[i], {
        kind: 'text', seed: `${title}-about`, title: 'About the Author',
        paragraph: `${child} is the hero of this story, created with ekiddy.com from a child's own photo. This book teaches patience, practice, and helping others.`,
        emotion: 'Warm Giving Back', language: meta.language,
      }, pageNumber);
    }
    if (page.kind === 'back') {
      return comicPage(names, i, images[i], {
        kind: 'back', seed: `${title}-back`, title: page.titleLines.join(' '), paragraph: page.paragraph, language: meta.language,
      }, pageNumber);
    }
    return comicPage(names, i, images[i], {
      kind: 'chapter', seed: `${title}-chapter-${page.chapterNumber}-${page.emotion || ''}`, title: page.titleLines[0], paragraph: page.paragraph,
      emotion: page.emotion, chapterNumber: page.chapterNumber, role: title,
      dialogue: panels[i]?.dialogue, language: meta.language,
    }, pageNumber);
  });
  try {
    return assemblePdf(pages, images, names, title, COMIC_PAGE);
  } finally {
    setActiveTamilFont(null);
  }
}
