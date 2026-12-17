// PDF from a storyboard image (user, 17 Dec 2026): the PDF text is
// NATIVE rendered text on top (old approved design: banner + title
// + paragraph), and ONLY the picture (scene with its background,
// no baked banner/title/paragraph/footer) is cropped from each
// storyboard panel and shown large below the text. Whole-panel
// baked-text crops letterboxed on A4 were rejected. No new image
// generation in this step; back cover always included.
import { sliceStoryboardGrid } from './storyboardGrid';
import {
  assemblePdf, backCoverPage, coverPage, storyPage, type JpegImage,
} from './dreamJobPdf';
import {
  cleanParagraph, pictureCropRects, shortComplete,
  type StoryboardPanel, type StoryboardPlan,
} from '../data/storyboardFlow';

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
 * a 184mm box (17 Dec 2026 "photo not HD in PDF"). */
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

/** Crop ONLY the illustration zone of each panel and encode ONCE
 * at JPEG q0.98 (previously crop q0.95 was re-encoded q0.95 by
 * toJpeg — double JPEG loss). Returns embed-ready images. */
export async function storyboardPictureCrops(
  storyboardImage: string, plan: StoryboardPlan, panels: StoryboardPanel[],
): Promise<JpegImage[]> {
  const img = await loadImage(storyboardImage);
  const fullW = img.naturalWidth || img.width;
  const fullH = img.naturalHeight || img.height;
  const rects = pictureCropRects(fullW, fullH, plan, panels.map((p) => p.kind));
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
}

/** One PDF page as composed: shared by the PDF builder AND the
 * website preview (user, 17 Dec 2026: preview must look exactly
 * like the PDF, not the raw storyboard image). */
export interface StoryboardPdfPage {
  kind: 'cover' | 'chapter' | 'back';
  imageIndex: number; // panel whose picture crop this page shows
  banner: string;
  titleLines: string[];
  paragraph: string;
  footer: string;
  taglines?: string[];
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
  const totalPages = plan.storyPages + 2;
  return [
    {
      kind: 'cover', imageIndex: coverIdx, banner: cover.banner,
      titleLines: meta.coverTitleLines, paragraph: cleanParagraph(cover.paragraph),
      footer: cover.footer,
    },
    ...chapters.map((panel, n) => ({
      kind: 'chapter' as const, imageIndex: panels.indexOf(panel), banner: panel.banner,
      titleLines: [panel.title], paragraph: shortComplete(panel.paragraph, 42),
      footer: `${title} - Story page ${n + 1} of ${plan.storyPages} - Book page ${n + 2} of ${totalPages}`,
    })),
    {
      kind: 'back', imageIndex: backImageIdx, banner: '',
      titleLines: meta.backHeadingLines, paragraph: cleanParagraph(meta.backBlurb),
      footer: 'ekiddy.com', taglines: meta.backTaglines,
    },
  ];
}

/** Picture-only crop data URLs for the on-screen PDF preview. */
export async function storyboardPictureCropUrls(
  storyboardImage: string, plan: StoryboardPlan, panels: StoryboardPanel[],
): Promise<string[]> {
  const img = await loadImage(storyboardImage);
  const rects = pictureCropRects(
    img.naturalWidth || img.width, img.naturalHeight || img.height,
    plan, panels.map((p) => p.kind),
  );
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
  const names = images.map((_, i) => `Im${i + 1}`);
  // Same composition the website preview renders — one source.
  const pages: string[] = storyboardPdfPages(plan, title, panels, meta).map((page) => {
    const i = page.imageIndex;
    if (page.kind === 'cover') {
      return coverPage(names, i, images[i], page.banner, page.titleLines, page.paragraph, page.footer);
    }
    if (page.kind === 'back') {
      return backCoverPage(names, i, images[i], page.titleLines, page.paragraph, page.taglines ?? []);
    }
    return storyPage(names, i, images[i],
      { kicker: page.banner, heading: page.titleLines[0], paragraph: page.paragraph }, page.footer);
  });
  return assemblePdf(pages, images, names, title);
}
