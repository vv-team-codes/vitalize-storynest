import { describe, it, expect, beforeAll } from 'vitest';
import { DREAM_JOBS } from '../src/data/dreamJobs';
import { SUPERHEROES } from '../src/data/superheroes';
import { buildDreamJobPdf } from '../src/engines/dreamJobPdf';
import { buildSuperheroPdf } from '../src/engines/superheroPdf';

// Regression test (user report 15 Dec 2026): generated storybook
// pages were mostly blank cream with only the footer visible —
// photo + text filled only the top half of the A4 page. Every
// story page must carry its photo and story text down to near
// the footer, with nothing overflowing past it.

const JPEG_1PX =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==';

beforeAll(() => {
  (globalThis as any).Image = class {
    width = 630;
    height = 840;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_v: string) {
      queueMicrotask(() => this.onload && this.onload());
    }
  };
  (globalThis as any).document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ fillStyle: '', fillRect: () => {}, drawImage: () => {} }),
      toDataURL: () => JPEG_1PX,
    }),
  };
});

interface PageContent {
  textYs: number[];
  imageBottoms: number[];
  imageHeights: number[];
}

function parsePages(buf: Buffer): PageContent[] {
  const text = buf.toString('latin1');
  const streams = [...text.matchAll(/stream\n([\s\S]*?)\nendstream/g)]
    .map((m) => m[1])
    .filter((s) => s.includes(' Tj'));
  return streams.map((s) => {
    const textYs = [...s.matchAll(/([\d.]+) ([\d.]+) Td \(/g)].map((m) => Number(m[2]));
    // Visible image bottom: clipped images (cover/back/story) extend
    // past their box; the clip rect gives what the reader sees.
    const ops = [...s.matchAll(/q (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) re W n|q (-?[\d.]+) 0 0 (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) cm \/Im\d+ Do/g)];
    let clipY = 0;
    const imageBottoms: number[] = [];
    const imageHeights: number[] = [];
    for (const m of ops) {
      if (m[1] !== undefined) clipY = Number(m[2]);
      else {
        imageBottoms.push(Math.max(Number(m[8]), clipY));
        imageHeights.push(Math.min(Number(m[6]), 841.89));
        clipY = 0;
      }
    }
    return { textYs, imageBottoms, imageHeights };
  });
}

const FOOTER_Y = 12 * 2.83465; // footer baseline, points from page bottom
// Content (excluding footer) must reach below this height, i.e.
// fill the page instead of stopping in the top half.
const MAX_CONTENT_BOTTOM = 175; // ~62mm from the bottom edge

function expectPageFilled(page: PageContent, label: string) {
  const bodyTextYs = page.textYs.filter((y) => Math.abs(y - FOOTER_Y) > 2);
  expect(bodyTextYs.length, `${label}: story text lines`).toBeGreaterThanOrEqual(3);
  expect(page.imageHeights.length, `${label}: illustration present`).toBeGreaterThanOrEqual(1);
  expect(Math.max(...page.imageHeights), `${label}: illustration height`).toBeGreaterThan(280);
  const contentBottom = Math.min(...bodyTextYs, ...page.imageBottoms);
  expect(contentBottom, `${label}: content reaches near footer`).toBeLessThan(MAX_CONTENT_BOTTOM);
  expect(Math.min(...bodyTextYs), `${label}: no text overflow past footer`).toBeGreaterThan(FOOTER_Y + 12);
}

// Approved 14-page format (16 Dec 2026): cover, dedication, 10 story
// pages, About the Author, back cover. Cover title sits on the sky
// (top of page, no box); back-cover text sits on the cream panel in
// the lower half, clear of the illustration above it.
function expectCoverAndBack(pages: PageContent[], label: string) {
  expect(pages.length, `${label}: 14 pages`).toBe(14);
  const cover = pages[0];
  expect(Math.max(...cover.imageHeights), `${label}: cover full illustration`).toBeGreaterThan(700);
  // Title text in the top quarter of the page (sky), author line low.
  expect(Math.max(...cover.textYs), `${label}: cover title on sky`).toBeGreaterThan(841.89 * 0.78);
  const back = pages[13];
  expect(back.imageHeights.length, `${label}: back illustration`).toBeGreaterThanOrEqual(1);
  const backImgBottom = Math.min(...back.imageBottoms);
  // All back-cover text below the illustration (cream panel), none over it.
  expect(Math.max(...back.textYs), `${label}: back text clear of character`).toBeLessThan(backImgBottom);
  // Dedication + About carry an illustration and text.
  for (const idx of [1, 12]) {
    expect(pages[idx].imageHeights.length, `${label}: page ${idx + 1} illustration`).toBeGreaterThanOrEqual(1);
    expect(pages[idx].textYs.length, `${label}: page ${idx + 1} text`).toBeGreaterThanOrEqual(3);
  }
}

describe('storybook pages are filled, never blank', () => {
  it('superhero book: 14 pages, all 10 story pages filled (all power paths)', async () => {
    const batgirl = SUPERHEROES.find((h) => h.id === 'batman')!;
    for (const path of ['research', 'kind-heart', 'forest-fruit'] as const) {
      const blob = await buildSuperheroPdf(batgirl, 'janu', 'girl', path, Array(10).fill(JPEG_1PX));
      const buf = Buffer.from(await blob.arrayBuffer());
      if (process.env.STORY_PDF_OUT && path === 'research') {
        const { writeFileSync } = await import('fs');
        writeFileSync(process.env.STORY_PDF_OUT, buf);
      }
      const pages = parsePages(buf);
      expectCoverAndBack(pages, path);
      pages.slice(2, 12).forEach((page, i) => expectPageFilled(page, `${path} page ${i + 1}`));
    }
  });

  it('superhero book honours selected page count (6 and 10 pages)', async () => {
    const flash = SUPERHEROES.find((h) => h.id === 'flash')!;
    for (const total of [6, 10]) {
      const blob = await buildSuperheroPdf(flash, 'Ram', 'boy', 'flash-lightning', Array(total - 4).fill(JPEG_1PX), total);
      const pages = parsePages(Buffer.from(await blob.arrayBuffer()));
      expect(pages).toHaveLength(total);
      pages.slice(2, total - 2).forEach((page, i) => expectPageFilled(page, `${total}p page ${i + 1}`));
    }
  });

  it('dream job book: 14 pages, all 10 story pages filled', async () => {
    const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
    const blob = await buildDreamJobPdf(doctor, 'Rithvik', 'boy', Array(10).fill(JPEG_1PX));
    const pages = parsePages(Buffer.from(await blob.arrayBuffer()));
    expectCoverAndBack(pages, 'dream');
    pages.slice(2, 12).forEach((page, i) => expectPageFilled(page, `dream page ${i + 1}`));
  });
});
