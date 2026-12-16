import {
  customPowerOrigin,
  heroBookTitle,
  heroChapters,
  heroDisplayName,
  heroBackCoverPrompt,
  heroCoverPrompt,
  heroStagePrompt,
  type HeroGender,
  type PowerPath,
  type Superhero,
} from '../data/superheroes';
import type { EkiddyProject } from '../types/ekiddy';

/** Build the My Creations project for a Superhero Adventure book. */
export function buildSuperheroProject(args: {
  id: string;
  hero: Superhero;
  childName: string;
  gender: HeroGender;
  powerPath: PowerPath;
  powerIdea?: string;
  photo: string;
  images: (string | null)[];
  /** Own generated front/back cover images (new books). */
  coverImage?: string | null;
  backCoverImage?: string | null;
  storyPages?: number;
  createdAt: string;
  updatedAt: string;
}): EkiddyProject {
  const name = args.childName.trim() || 'Little Hero';
  const heroName = heroDisplayName(args.hero, args.gender);
  const chapters = heroChapters(args.hero, args.powerPath === 'custom' ? customPowerOrigin(args.powerIdea || '') : args.powerPath, args.storyPages ?? 10, args.gender);
  const done = args.images.filter(Boolean).length;
  const coversDone = Boolean(args.coverImage && args.backCoverImage);
  return {
    id: args.id,
    type: 'book',
    title: heroBookTitle(name, heroName),
    idea: `Superhero Adventure Story Book: ${name} becomes ${heroName} and saves everyone.`,
    // Completed only with every story picture AND both own covers.
    status: done === chapters.length && coversDone ? 'completed' : 'draft',
    sharedToLibrary: false,
    createdAt: args.createdAt,
    updatedAt: args.updatedAt,
    heroName: name,
    template: 'superhero-adventure',
    characterUploadDataUrl: args.photo,
    superhero: {
      heroId: args.hero.id,
      heroName,
      universe: args.hero.universe,
      childName: name,
      gender: args.gender,
      powerPath: args.powerPath,
      powerIdea: args.powerIdea,
      storyPages: args.storyPages ?? 10,
      coverImageDataUrl: args.coverImage || undefined,
      backCoverImageDataUrl: args.backCoverImage || undefined,
    },
    pages: args.images.flatMap((image, i) =>
      image
        ? [
            {
              id: `${args.id}-page-${i + 1}`,
              pageNumber: i + 1,
              title: `Age ${chapters[i].age} — ${chapters[i].heading}`,
              text: chapters[i].paragraphs(name, heroName, args.gender).join('\n\n'),
              illustrationPrompt: heroStagePrompt(args.hero, chapters[i], args.gender, i, chapters.length, name),
              illustrationSvgDataUrl: image,
              seed: i + 1,
            },
          ]
        : [],
    ),
  };
}

/** Prompts used for this book's own cover images (for records/QC). */
export const superheroCoverPrompts = (hero: Superhero, gender: HeroGender) => ({
  cover: heroCoverPrompt(hero, gender),
  backCover: heroBackCoverPrompt(hero, gender),
});
