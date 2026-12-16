// Superhero Adventure Story Book PDF — approved 14-page format
// (user, 16 Dec 2026): full-illustration cover with the title on
// the sky (NO box over the face), dedication, 10 story pages
// (purple chapter banner, short child-voice paragraph, large
// illustration filling the page), About the Author, back cover
// (illustration on top, text on a cream panel below, NO box over
// the character). Cover/back/dedication/about reuse story
// illustrations, so a book generates only its 10 story pictures.

import {
  customPowerOrigin,
  heroBookTitle,
  heroChapters,
  heroTitleLine,
  heroDisplayName,
  heroShortParagraph,
  type HeroGender,
  type PowerPath,
  type Superhero,
} from '../data/superheroes';
import {
  aboutPage, assemblePdf, backCoverPage, coverPage, dedicationPage,
  storyPage, toJpeg, type JpegImage,
} from './dreamJobPdf';

export async function buildSuperheroPdf(
  hero: Superhero,
  name: string,
  gender: HeroGender,
  path: PowerPath,
  stageImages: string[],
  totalPages: number = 14,
  powerIdea?: string,
): Promise<Blob> {
  const chapters = heroChapters(hero, path === 'custom' ? customPowerOrigin(powerIdea || '') : path, totalPages);
  if (stageImages.length !== chapters.length) {
    throw new Error(`A superhero book needs ${chapters.length} story pictures.`);
  }
  const images: JpegImage[] = [];
  for (const src of stageImages) images.push(await toJpeg(src));
  const imageNames = images.map((_, i) => `Im${i + 1}`);
  const heroName = heroDisplayName(hero, gender);
  const child = name.trim() || 'Little Hero';
  const title = heroBookTitle(name, heroName);
  const coverIdx = chapters.length >= 3 ? chapters.length - 2 : chapters.length - 1; // suit portrait (Everyone Safe)
  const pages: string[] = [
    coverPage(
      imageNames, coverIdx, images[coverIdx],
      'A  S U P E R H E R O   A D V E N T U R E',
      [child.toUpperCase(), heroTitleLine(heroName).toUpperCase()],
      'How a kind heart learned to fly and save everyone',
      `A storybook starring ${child}`,
    ),
    dedicationPage(imageNames, 0, images[0], child, [
      `For ${child}, who asks big questions and helps with kind hands.`,
      'May you always believe that a small promise can grow into a hero.',
    ]),
    ...chapters.map((chapter, i) =>
      storyPage(
        imageNames, i, images[i],
        {
          kicker: `CHAPTER ${i + 1}  -  AGE ${chapter.age}  -  POWER ${chapter.power}%  -  ${chapter.suitStatus.toUpperCase()}`,
          heading: chapter.heading,
          paragraph: heroShortParagraph(chapter, child, heroName, gender),
        },
        `${title}  -  Page ${i + 1} of ${chapters.length}`,
      ),
    ),
    aboutPage(imageNames, 0, images[0], child, [
      `${child} is the hero of this story, growing from a curious child with a question to ${heroName}.`,
      'Every hero was once a child with a question.',
    ]),
    backCoverPage(
      imageNames, images.length - 1, images[images.length - 1],
      ['READY TO FLY WITH', `${child.toUpperCase()}?`],
      `When trouble blocks the road and ${child} is too small to help, a promise is made. Year by year, learning and kind hands build the way to becoming ${heroName} — until the day everyone needs saving. A heart-warming superhero adventure about learning, patience and kindness.`,
      ['Because a real hero is not just strong.', 'A real hero has a kind heart.'],
    ),
  ];
  return assemblePdf(pages, images, imageNames, title);
}
