// PDF from a storyboard image (user, 17 Dec 2026): the PDF text is
// NATIVE rendered text on top (old approved design: banner + title
// + paragraph), and ONLY the picture (scene with its background,
// no baked banner/title/paragraph/footer) is cropped from each
// storyboard panel and shown large below the text. Whole-panel
// baked-text crops letterboxed on A4 were rejected. No new image
// generation in this step; back cover always included.
import { sliceStoryboardGrid } from './storyboardGrid';
import {
  assemblePdf, backCoverPage, coverPage, storyPage, toJpeg, type JpegImage,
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

/** Crop ONLY the illustration zone of each panel at native
 * resolution (no downscale before the high-quality JPEG embed). */
export async function storyboardPictureCrops(
  storyboardImage: string, plan: StoryboardPlan, panels: StoryboardPanel[],
): Promise<string[]> {
  const img = await loadImage(storyboardImage);
  const fullW = img.naturalWidth || img.width;
  const fullH = img.naturalHeight || img.height;
  const rects = pictureCropRects(fullW, fullH, plan, panels.map((p) => p.kind));
  return rects.map((r) => {
    const canvas = document.createElement('canvas');
    canvas.width = r.w;
    canvas.height = r.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    return canvas.toDataURL('image/jpeg', 0.95);
  });
}

export interface StoryboardPdfMeta {
  /** Native cover title lines, e.g. ['THOR', 'THE HERO']. */
  coverTitleLines: string[];
  backHeadingLines: string[];
  backBlurb: string;
  backTaglines: string[];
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
  const crops = await storyboardPictureCrops(storyboardImage, plan, panels);
  // Embed at native crop resolution, high quality (user: picture
  // highlighted, quality correct in the PDF).
  const images: JpegImage[] = [];
  for (const crop of crops) images.push(await toJpeg(crop, 2048, 0.95));
  const names = images.map((_, i) => `Im${i + 1}`);
  const coverIdx = panels.findIndex((p) => p.kind === 'cover');
  const backIdx = panels.findIndex((p) => p.kind === 'back');
  const lastChapterIdx = panels.map((p, i) => (p.kind === 'chapter' ? i : -1)).filter((i) => i >= 0).pop() ?? coverIdx;
  // Back cover always present: its own panel picture when the grid
  // has one, otherwise the last chapter picture (distinct from the
  // cover picture) with native back-cover text below it.
  const backImageIdx = backIdx >= 0 ? backIdx : lastChapterIdx;
  const cover = panels[coverIdx];
  const totalPages = plan.storyPages + 2;
  const pages: string[] = [
    coverPage(
      names, coverIdx, images[coverIdx],
      cover.banner, meta.coverTitleLines, cleanParagraph(cover.paragraph), cover.footer,
    ),
    ...chapters.map((panel) => {
      const i = panels.indexOf(panel);
      const n = chapters.indexOf(panel);
      return storyPage(
        names, i, images[i],
        {
          kicker: panel.banner,
          heading: panel.title,
          // Complete sentences only, native text (never truncated).
          paragraph: shortComplete(panel.paragraph, 42),
        },
        `${title} - Story page ${n + 1} of ${plan.storyPages} - Book page ${n + 2} of ${totalPages}`,
      );
    }),
    backCoverPage(
      names, backImageIdx, images[backImageIdx],
      meta.backHeadingLines, cleanParagraph(meta.backBlurb), meta.backTaglines,
    ),
  ];
  return assemblePdf(pages, images, names, title);
}
