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
    const images = [...s.matchAll(/q ([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm \/Im\d+ Do/g)];
    return {
      textYs,
      imageBottoms: images.map((m) => Number(m[4])),
      imageHeights: images.map((m) => Number(m[2])),
    };
  });
}

const FOOTER_Y = 14 * 2.83465; // footer baseline, points from page bottom
// Content (excluding footer) must reach below this height, i.e.
// fill the page instead of stopping in the top half.
const MAX_CONTENT_BOTTOM = 175; // ~62mm from the bottom edge

function expectPageFilled(page: PageContent, label: string) {
  const bodyTextYs = page.textYs.filter((y) => Math.abs(y - FOOTER_Y) > 2);
  expect(bodyTextYs.length, `${label}: story text lines`).toBeGreaterThanOrEqual(5);
  expect(page.imageHeights.length, `${label}: photo present`).toBeGreaterThanOrEqual(1);
  expect(Math.max(...page.imageHeights), `${label}: photo height`).toBeGreaterThan(280);
  const contentBottom = Math.min(...bodyTextYs, ...page.imageBottoms);
  expect(contentBottom, `${label}: content reaches near footer`).toBeLessThan(MAX_CONTENT_BOTTOM);
  expect(Math.min(...bodyTextYs), `${label}: no text overflow past footer`).toBeGreaterThan(FOOTER_Y + 12);
}

describe('storybook pages are filled, never blank', () => {
  it('superhero book: all 9 story pages filled (all power paths)', async () => {
    const batgirl = SUPERHEROES.find((h) => h.id === 'batman')!;
    for (const path of ['research', 'kind-heart', 'forest-fruit'] as const) {
      const blob = await buildSuperheroPdf(batgirl, 'janu', 'girl', path, Array(9).fill(JPEG_1PX));
      const buf = Buffer.from(await blob.arrayBuffer());
      if (process.env.STORY_PDF_OUT && path === 'research') {
        const { writeFileSync } = await import('fs');
        writeFileSync(process.env.STORY_PDF_OUT, buf);
      }
      const pages = parsePages(buf);
      expect(pages.length).toBe(11);
      pages.slice(1, 10).forEach((page, i) => expectPageFilled(page, `${path} page ${i + 1}`));
    }
  });

  it('dream job book: all 9 story pages filled', async () => {
    const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
    const blob = await buildDreamJobPdf(doctor, 'Rithvik', 'boy', Array(9).fill(JPEG_1PX));
    const pages = parsePages(Buffer.from(await blob.arrayBuffer()));
    expect(pages.length).toBe(11);
    pages.slice(1, 10).forEach((page, i) => expectPageFilled(page, `dream page ${i + 1}`));
  });
});
