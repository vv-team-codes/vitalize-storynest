import {
  customPowerOrigin,
  heroBookTitle,
  heroChapters,
  heroDisplayName,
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
  totalPages?: number;
  createdAt: string;
  updatedAt: string;
}): EkiddyProject {
  const name = args.childName.trim() || 'Little Hero';
  const heroName = heroDisplayName(args.hero, args.gender);
  const chapters = heroChapters(args.hero, args.powerPath === 'custom' ? customPowerOrigin(args.powerIdea || '') : args.powerPath, args.totalPages ?? 14);
  const done = args.images.filter(Boolean).length;
  return {
    id: args.id,
    type: 'book',
    title: heroBookTitle(name, heroName),
    idea: `Superhero Adventure Story Book: ${name} becomes ${heroName} and saves everyone.`,
    status: done === chapters.length ? 'completed' : 'draft',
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
      totalPages: args.totalPages ?? 14,
    },
    pages: args.images.flatMap((image, i) =>
      image
        ? [
            {
              id: `${args.id}-page-${i + 1}`,
              pageNumber: i + 1,
              title: `Age ${chapters[i].age} — ${chapters[i].heading}`,
              text: chapters[i].paragraphs(name, heroName, args.gender).join('\n\n'),
              illustrationPrompt: heroStagePrompt(args.hero, chapters[i], args.gender, i, chapters.length),
              illustrationSvgDataUrl: image,
              seed: i + 1,
            },
          ]
        : [],
    ),
  };
}
