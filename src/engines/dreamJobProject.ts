import {
  DREAM_STAGES,
  dreamBackCoverPrompt,
  dreamCoverPrompt,
  dreamBookTitle,
  dreamStagePrompt,
  dreamStoryParagraph,
  type DreamGender,
  type DreamJob,
} from '../data/dreamJobs';
import type { EkiddyProject } from '../types/ekiddy';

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
  createdAt: string;
  updatedAt: string;
}): EkiddyProject {
  const name = args.childName.trim() || 'Little Dreamer';
  const done = args.images.filter(Boolean).length;
  const coversDone = Boolean(args.coverImage && args.backCoverImage);
  return {
    id: args.id,
    type: 'book',
    title: `${name} — ${dreamBookTitle(args.job)}`,
    idea: `Dream Job Story Book: ${name} grows up to become a ${args.job.title}.`,
    // Completed only with every story picture AND both own covers.
    status: done === DREAM_STAGES.length && coversDone ? 'completed' : 'draft',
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
    },
    pages: args.images.flatMap((image, i) =>
      image
        ? [
            {
              id: `${args.id}-page-${i + 1}`,
              pageNumber: i + 1,
              title: `${DREAM_STAGES[i].stage} · Age ${DREAM_STAGES[i].age} — ${DREAM_STAGES[i].heading}`,
              text: dreamStoryParagraph(args.job, i, name, args.gender),
              illustrationPrompt: dreamStagePrompt(args.job, i, args.gender, name),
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
