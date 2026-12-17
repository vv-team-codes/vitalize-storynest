// PDF from storyboard panels (user, 17 Dec 2026): crop each panel
// from the ONE storyboard image, one panel = one PDF page, in
// reading order. No new image generation in this step.
import { sliceStoryboardGrid } from './storyboardGrid';
import { CREAM, PAGE_H, PAGE_W, PageBuilder, assemblePdf, toJpeg } from './dreamJobPdf';
import type { StoryboardPlan } from '../data/storyboardFlow';

export async function storyboardPanels(
  storyboardImage: string, plan: StoryboardPlan,
): Promise<string[]> {
  return sliceStoryboardGrid(storyboardImage, plan.cols, plan.rows, plan.panels);
}

export async function buildStoryboardPdf(
  storyboardImage: string, plan: StoryboardPlan, title: string,
): Promise<Blob> {
  const panels = await storyboardPanels(storyboardImage, plan);
  const images = [];
  for (const panel of panels) images.push(await toJpeg(panel));
  const names = images.map((_, i) => `Im${i + 1}`);
  const margin = 24;
  const pages = images.map((img, i) => {
    const page = new PageBuilder(names);
    page.rect(0, 0, PAGE_W, PAGE_H, CREAM);
    const scale = Math.min((PAGE_W - margin * 2) / img.width, (PAGE_H - margin * 2) / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    page.image(i, (PAGE_W - w) / 2, (PAGE_H - h) / 2, w, h);
    return page.build();
  });
  return assemblePdf(pages, images, names, title);
}
