import {
  customDreamPath,
  dreamBackCoverPrompt,
  dreamChapterPrompt,
  dreamChapters,
  dreamCoverPrompt,
  dreamBookTitle,
  CUSTOM_JOB_PATH_ID,
  type DreamGender,
  type DreamJob,
} from '../data/dreamJobs';
import type { EkiddyProject } from '../types/ekiddy';
import type { StoryboardPanel } from '../data/storyboardFlow';

/** Build the My Creations project for a Dream Job story book. */
export function buildDreamJobProject(args: {
  id: string;
  job: DreamJob;
  childName: string;
  gender: DreamGender;
  photo: string;
  images: (string | null)[];
  /** Own generated front/back cover images (new books). */
  coverImage?: string | null;
  backCoverImage?: string | null;
  /** Typed story pages 5-15 (default legacy 10). */
  storyPages?: number;
  /** Chosen job-path option id / custom idea. */
  pathId?: string;
  pathIdea?: string;
  createdAt: string;
  updatedAt: string;
  engineVersion?: string;
  characterProfile?: unknown;
  storyBible?: unknown;
  storyboardSheets?: string[];
  storyboardPanels?: StoryboardPanel[];
  ultraHdImages?: (string | null)[];
}): EkiddyProject {
  const name = args.childName.trim() || 'Little Dreamer';
  const storyPages = args.storyPages ?? args.images.length;
  const pathSelection = args.pathId === CUSTOM_JOB_PATH_ID
    ? customDreamPath(args.pathIdea || '')
    : (args.pathId || null);
  const chapters = dreamChapters(args.job, pathSelection, storyPages);
  const done = args.images.filter(Boolean).length;
  const coversDone = Boolean(args.coverImage && args.backCoverImage);
  return {
    id: args.id,
    type: 'book',
    title: `${name} — ${dreamBookTitle(args.job)}`,
    idea: `Dream Job Story Book: ${name} grows up to become a ${args.job.title}.`,
    // Completed only with every story picture AND both own covers.
    status: done === storyPages && coversDone ? 'completed' : 'draft',
    sharedToLibrary: false,
    createdAt: args.createdAt,
    updatedAt: args.updatedAt,
    heroName: name,
    template: 'dream-job',
    characterUploadDataUrl: args.photo,
    dreamJob: {
      jobId: args.job.id,
      jobTitle: args.job.title,
      childName: name,
      gender: args.gender,
      coverImageDataUrl: args.coverImage || undefined,
      backCoverImageDataUrl: args.backCoverImage || undefined,
      storyPages: args.storyPages,
      pathId: args.pathId,
      pathIdea: args.pathIdea,
      engineVersion: args.engineVersion,
      characterProfile: args.characterProfile,
      storyBible: args.storyBible,
      storyboardSheets: args.storyboardSheets?.length ? args.storyboardSheets : undefined,
      storyboardPanels: args.storyboardPanels?.length ? args.storyboardPanels : undefined,
      ultraHdImages: args.ultraHdImages?.some(Boolean) ? args.ultraHdImages : undefined,
    },
    pages: args.images.flatMap((image, i) =>
      image
        ? [
            {
              id: `${args.id}-page-${i + 1}`,
              pageNumber: i + 1,
              title: `${chapters[i].stage} · Age ${chapters[i].age} — ${chapters[i].heading}`,
              text: chapters[i].paragraph(name, args.gender),
              illustrationPrompt: dreamChapterPrompt(args.job, chapters[i], i, storyPages, args.gender, name),
              illustrationSvgDataUrl: image,
              seed: i + 1,
            },
          ]
        : [],
    ),
  };
}

/** Prompts used for this book's own cover images (for records/QC). */
export const dreamJobCoverPrompts = (job: DreamJob, gender: DreamGender) => ({
  cover: dreamCoverPrompt(job, gender),
  backCover: dreamBackCoverPrompt(job, gender),
});
