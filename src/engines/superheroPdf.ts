// Superhero Adventure Story Book PDF. Book structure
// (16 Dec 2026): front cover + story pages (typed 5-15) + back
// cover. Dedication/About removed; front and back covers use
// their OWN generated images, never a repeated chapter picture
// (legacy books without saved covers fall back to two different
// chapter pictures so they still open). Cover title sits in its
// own sky band (NO box over the face); back-cover text sits on a
// cream panel below its illustration.

import {
  customPowerOrigin,
  heroBackHeading,
  heroBookImageSlots,
  heroBookTitle,
  heroCoverSubtitle,
  heroChapters,
  heroTitleLine,
  heroDisplayName,
  heroShortParagraph,
  type HeroGender,
  type PowerPath,
  type Superhero,
} from '../data/superheroes';
import type { StorybookCoverImages } from '../data/storybookImages';
import {
  assemblePdf, backCoverPage, coverPage, storyPage, toJpeg, type JpegImage,
} from './dreamJobPdf';

export interface SuperheroPdfStoryOverrides {
  chapters?: ({ heading: string; text: string } | null)[];
  backBlurb?: string;
}

export async function buildSuperheroPdf(
  hero: Superhero,
  name: string,
  gender: HeroGender,
  path: PowerPath,
  stageImages: string[],
  storyPages: number = 10,
  powerIdea?: string,
  covers?: StorybookCoverImages,
  storyOverrides?: SuperheroPdfStoryOverrides,
): Promise<Blob> {
  const chapters = heroChapters(hero, path === 'custom' ? customPowerOrigin(powerIdea || '') : path, storyPages, gender);
  if (stageImages.length !== chapters.length) {
    throw new Error(`A superhero book needs ${chapters.length} story pictures.`);
  }
  const images: JpegImage[] = [];
  for (const src of stageImages) images.push(await toJpeg(src));
  const slots = heroBookImageSlots(chapters); // legacy fallback only
  let coverIndex = slots.cover;
  let backIndex = slots.back;
  if (covers?.coverImage) { images.push(await toJpeg(covers.coverImage)); coverIndex = images.length - 1; }
  if (covers?.backCoverImage) { images.push(await toJpeg(covers.backCoverImage)); backIndex = images.length - 1; }
  const imageNames = images.map((_, i) => `Im${i + 1}`);
  const heroName = heroDisplayName(hero, gender);
  const child = name.trim() || 'Little Hero';
  const title = heroBookTitle(name, heroName);
  const totalPages = chapters.length + 2;
  const backBlurb = storyOverrides?.backBlurb?.trim()
    || `When trouble blocks the road and ${child} is too small to help, a promise is made. Year by year, learning and kind hands build the way to becoming ${heroName} — until the day everyone needs saving. A heart-warming superhero adventure about learning, patience and kindness.`;
  const pages: string[] = [
    coverPage(
      imageNames, coverIndex, images[coverIndex],
      'A  S U P E R H E R O   A D V E N T U R E',
      [child.toUpperCase(), heroTitleLine(heroName).toUpperCase()],
      heroCoverSubtitle(hero, gender),
      `A storybook starring ${child}`,
    ),
    ...chapters.map((chapter, i) => {
      const custom = storyOverrides?.chapters?.[i];
      return storyPage(
        imageNames, i, images[i],
        {
          kicker: `CHAPTER ${i + 1}  -  POWER ${chapter.power}%  -  ${chapter.suitStatus.toUpperCase()}`,
          heading: custom?.heading?.trim() || chapter.heading,
          paragraph: custom?.text?.trim() || heroShortParagraph(chapter, child, heroName, gender),
        },
        `${title}  -  Story page ${i + 1} of ${chapters.length}  -  Book page ${i + 2} of ${totalPages}`,
      );
    }),
    backCoverPage(
      imageNames, backIndex, images[backIndex],
      [heroBackHeading(hero, gender), `${child.toUpperCase()}?`],
      backBlurb,
      ['Because a real hero is not just strong.', 'A real hero has a kind heart.'],
    ),
  ];
  return assemblePdf(pages, images, imageNames, title);
}
