// Superhero Adventure Story Book PDF (user, 15 Dec 2026): A4,
// cover + 9 story pages + closing. Passport-size clean framed
// photo (left/right/centre as fits the picture), plain cream
// page, NO blurred background, exactly three story paragraphs
// per page beside/around the photo, no points, no logo.

import {
  heroBookTitle,
  heroChapters,
  heroDisplayName,
  type HeroGender,
  type PowerPath,
  type Superhero,
} from '../data/superheroes';
import {
  FOOT, GOLD, GREY, MM, NAVY, PAGE_H, PAGE_W, SUB,
  PageBuilder, assemblePdf, toJpeg, wrapText, type JpegImage,
} from './dreamJobPdf';

const CREAM = '0.984 0.965 0.918'; // #fbf6ea
const WHITE = '1 1 1';

export async function buildSuperheroPdf(
  hero: Superhero,
  name: string,
  gender: HeroGender,
  path: PowerPath,
  stageImages: string[],
): Promise<Blob> {
  const chapters = heroChapters(path);
  if (stageImages.length !== chapters.length) {
    throw new Error(`A superhero book needs ${chapters.length} story pictures.`);
  }
  const images: JpegImage[] = [];
  for (const src of stageImages) images.push(await toJpeg(src));
  const imageNames = images.map((_, i) => `Im${i + 1}`);
  const heroName = heroDisplayName(hero, gender);
  const title = heroBookTitle(name, heroName);
  const pages: string[] = [];

  // Cover — passport photo centred on navy, title below.
  {
    const p = new PageBuilder(imageNames);
    p.rect(0, 0, PAGE_W, PAGE_H, NAVY);
    const last = images[images.length - 1];
    const boxW = 94 * MM;
    const boxH = 125 * MM;
    const x = (PAGE_W - boxW) / 2;
    const yTop = PAGE_H - 26 * MM;
    p.rect(x - 3 * MM, yTop - boxH - 3 * MM, boxW + 6 * MM, boxH + 6 * MM, WHITE);
    const scale = Math.min(boxW / last.width, boxH / last.height);
    const dw = last.width * scale;
    const dh = last.height * scale;
    p.image(images.length - 1, x + (boxW - dw) / 2, yTop - boxH + (boxH - dh) / 2, dw, dh);
    let y = yTop - boxH - 20 * MM;
    p.centred('A  S U P E R H E R O   A D V E N T U R E', y, 'F2', 11, GOLD);
    y -= 17 * MM;
    for (const line of wrapText(title, 30, PAGE_W - 36 * MM)) {
      p.centred(line, y, 'F2', 30, WHITE);
      y -= 13 * MM;
    }
    y -= 4 * MM;
    p.centred('A problem. A promise. A hero is born.', y, 'F3', 13, SUB);
    p.rect(PAGE_W / 2 - 15 * MM, y - 12 * MM, 30 * MM, 0.8 * MM, GOLD);
    pages.push(p.build());
  }

  // Story pages — large passport photo (left/right/centre as fits
  // the picture) over three full-width paragraphs, sized to fill
  // the whole A4 page down to the footer (user report 15 Dec 2026:
  // pages were mostly blank cream). Text size/spacing auto-fits
  // the space under the photo so no page is left half-empty and
  // nothing overflows past the footer.
  chapters.forEach((chapter, i) => {
    const p = new PageBuilder(imageNames);
    p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
    const margin = 16 * MM;
    p.text(
      `PAGE ${i + 1}  -  AGE ${chapter.age}  -  POWER ${chapter.power}%  -  ${chapter.suitStatus.toUpperCase()}`,
      margin, PAGE_H - 18 * MM, 'F2', 10, GOLD,
    );
    p.text(chapter.heading, margin, PAGE_H - 28 * MM, 'F2', 24, NAVY);
    // Power bar, same as the reader.
    const barW = PAGE_W - 2 * margin;
    p.rect(margin, PAGE_H - 33 * MM, barW, 1.8 * MM, '0.918 0.875 0.769');
    p.rect(margin, PAGE_H - 33 * MM, (barW * chapter.power) / 100, 1.8 * MM, GOLD);

    const img = images[i];
    const paragraphs = chapter.paragraphs(name.trim() || 'Little Hero', heroName, gender);
    const top = PAGE_H - 38 * MM;
    const bottomLimit = 24 * MM;
    const textW = PAGE_W - 2 * margin;

    // Pick the largest readable text size whose three paragraphs
    // fit under a tall photo; shrink the photo only if needed.
    let photoH = 118 * MM;
    let dw = 0;
    let dh = 0;
    let size = 11.5;
    let lines: string[][] = [];
    let lineH = 0;
    let paraGap = 0;
    for (const tryPhotoH of [118, 110, 102, 94, 86]) {
      const tryScale = Math.min((96 * MM) / img.width, (tryPhotoH * MM) / img.height);
      const tryDw = img.width * tryScale;
      const tryDh = img.height * tryScale;
      const avail = top - tryDh - 10 * MM - bottomLimit;
      let fitted = false;
      for (const trySize of [13.5, 13, 12.5, 12, 11.5]) {
        const tryLines = paragraphs.map((para) => wrapText(para, trySize, textW));
        const count = tryLines.reduce((n, l) => n + l.length, 0);
        const tryLineH = trySize * 1.55;
        const tryGap = 6 * MM;
        const needed = count * tryLineH + (paragraphs.length - 1) * tryGap;
        if (needed <= avail) {
          photoH = tryPhotoH * MM;
          dw = tryDw;
          dh = tryDh;
          size = trySize;
          lines = tryLines;
          lineH = tryLineH;
          paraGap = tryGap;
          // Spread any leftover space through the leading/gaps so
          // the text block ends just above the footer.
          const extra = avail - needed;
          const perLine = Math.min(extra / Math.max(count, 1), tryLineH * 0.35);
          lineH += perLine;
          paraGap += (extra - perLine * count) / Math.max(paragraphs.length - 1, 1);
          fitted = true;
          break;
        }
      }
      if (fitted) break;
      photoH = tryPhotoH * MM;
      dw = tryDw;
      dh = tryDh;
    }
    if (!lines.length) {
      size = 11.5;
      lines = paragraphs.map((para) => wrapText(para, size, textW));
      lineH = size * 1.55;
      paraGap = 6 * MM;
    }

    const photoX =
      chapter.placement === 'left' ? margin
      : chapter.placement === 'right' ? PAGE_W - margin - dw
      : (PAGE_W - dw) / 2;
    const photoY = top - Math.min(dh, photoH);
    // Clean white frame, no blurred background fill.
    p.rect(photoX - 2.5 * MM, photoY - 2.5 * MM, dw + 5 * MM, dh + 5 * MM, WHITE);
    p.image(i, photoX, photoY, dw, dh);

    let y = top - dh - 10 * MM;
    lines.forEach((paraLines, k) => {
      for (const line of paraLines) {
        p.text(line, margin, y, 'F1', size, GREY);
        y -= lineH;
      }
      if (k < lines.length - 1) y -= paraGap;
    });
    p.centred(`${title}  -  Page ${i + 1} of ${chapters.length}`, 14 * MM, 'F1', 9, FOOT);
    pages.push(p.build());
  });

  // Closing.
  {
    const p = new PageBuilder(imageNames);
    p.rect(0, 0, PAGE_W, PAGE_H, NAVY);
    p.rect(PAGE_W / 2 - 15 * MM, PAGE_H / 2 + 34 * MM, 30 * MM, 0.8 * MM, GOLD);
    let y = PAGE_H / 2 + 20 * MM;
    for (const line of ['Every hero was once', 'a child with a question.']) {
      p.centred(line, y, 'F2', 24, WHITE);
      y -= 12 * MM;
    }
    p.centred(`The End - ${title}`, y - 8 * MM, 'F3', 12, SUB);
    pages.push(p.build());
  }

  return assemblePdf(pages, images, imageNames, title);
}
