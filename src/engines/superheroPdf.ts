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
    const boxW = 78 * MM;
    const boxH = 104 * MM;
    const x = (PAGE_W - boxW) / 2;
    const yTop = PAGE_H - 34 * MM;
    p.rect(x - 3 * MM, yTop - boxH - 3 * MM, boxW + 6 * MM, boxH + 6 * MM, WHITE);
    const scale = Math.min(boxW / last.width, boxH / last.height);
    const dw = last.width * scale;
    const dh = last.height * scale;
    p.image(images.length - 1, x + (boxW - dw) / 2, yTop - boxH + (boxH - dh) / 2, dw, dh);
    let y = yTop - boxH - 22 * MM;
    p.centred('A  S U P E R H E R O   A D V E N T U R E', y, 'F2', 10, GOLD);
    y -= 15 * MM;
    for (const line of wrapText(title, 28, PAGE_W - 36 * MM)) {
      p.centred(line, y, 'F2', 28, WHITE);
      y -= 12 * MM;
    }
    y -= 2 * MM;
    p.centred('A problem. A promise. A hero is born.', y, 'F3', 12, SUB);
    p.rect(PAGE_W / 2 - 15 * MM, y - 10 * MM, 30 * MM, 0.8 * MM, GOLD);
    pages.push(p.build());
  }

  // Story pages — passport photo + three paragraphs.
  chapters.forEach((chapter, i) => {
    const p = new PageBuilder(imageNames);
    p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
    const margin = 16 * MM;
    p.text(
      `PAGE ${i + 1}  -  AGE ${chapter.age}  -  POWER ${chapter.power}%  -  ${chapter.suitStatus.toUpperCase()}`,
      margin, PAGE_H - 18 * MM, 'F2', 10, GOLD,
    );
    p.text(chapter.heading, margin, PAGE_H - 28 * MM, 'F2', 24, NAVY);

    const img = images[i];
    const photoW = chapter.placement === 'centre' ? 62 * MM : 70 * MM;
    const photoH = photoW * 1.42;
    const top = PAGE_H - 38 * MM;
    const photoX =
      chapter.placement === 'left' ? margin
      : chapter.placement === 'right' ? PAGE_W - margin - photoW
      : (PAGE_W - photoW) / 2;
    const photoY = top - photoH;
    // Clean white frame, no blurred background fill.
    p.rect(photoX - 2.5 * MM, photoY - 2.5 * MM, photoW + 5 * MM, photoH + 5 * MM, WHITE);
    const scale = Math.min(photoW / img.width, photoH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    p.image(i, photoX + (photoW - dw) / 2, photoY + (photoH - dh) / 2, dw, dh);

    const paragraphs = chapter.paragraphs(name.trim() || 'Little Hero', heroName, gender);
    if (chapter.placement === 'centre') {
      // Paragraphs below the centred passport photo, full width.
      let y = photoY - 14 * MM;
      for (const para of paragraphs) {
        for (const line of wrapText(para, 11.5, PAGE_W - 2 * margin)) {
          p.text(line, margin, y, 'F1', 11.5, GREY);
          y -= 5.4 * MM;
        }
        y -= 4 * MM;
      }
    } else {
      // Paragraphs in the wider column beside the photo.
      const textX = chapter.placement === 'left' ? margin + photoW + 12 * MM : margin;
      const textW = PAGE_W - 2 * margin - photoW - 12 * MM;
      let y = top - 4 * MM;
      for (const para of paragraphs) {
        for (const line of wrapText(para, 11.5, textW)) {
          p.text(line, textX, y, 'F1', 11.5, GREY);
          y -= 5.4 * MM;
        }
        y -= 4 * MM;
      }
    }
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
