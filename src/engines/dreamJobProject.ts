import {
  DREAM_STAGES,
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
  createdAt: string;
  updatedAt: string;
}): EkiddyProject {
  const name = args.childName.trim() || 'Little Dreamer';
  const done = args.images.filter(Boolean).length;
  return {
    id: args.id,
    type: 'book',
    title: `${name} — ${dreamBookTitle(args.job)}`,
    idea: `Dream Job Story Book: ${name} grows up to become a ${args.job.title}.`,
    status: done === DREAM_STAGES.length ? 'completed' : 'draft',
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
    },
    pages: args.images.flatMap((image, i) =>
      image
        ? [
            {
              id: `${args.id}-page-${i + 1}`,
              pageNumber: i + 1,
              title: `${DREAM_STAGES[i].stage} · Age ${DREAM_STAGES[i].age} — ${DREAM_STAGES[i].heading}`,
              text: dreamStoryParagraph(args.job, i, name, args.gender),
              illustrationPrompt: dreamStagePrompt(args.job, i, args.gender),
              illustrationSvgDataUrl: image,
              seed: i + 1,
            },
          ]
        : [],
    ),
  };
}
