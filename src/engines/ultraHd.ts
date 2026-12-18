// Ultra HD per-panel generation (user approved cost 18 Dec 2026):
// after storyboard approval, each panel is generated separately at
// full size with the original photo (primary face) + that panel's
// storyboard crop (scene/emotion lock) + face close-up references.
// Strict storybook model only — model unavailable stops honestly,
// no weaker model. Finished panels are reused on retry (saved by
// the caller after every panel + deterministic request_id), so a
// retry only pays for the panels still missing.
import {
  remainingUltraHdIndexes, storyboardKey, ultraHdAspectRatio, ultraHdPanelPrompt,
  ultraHdPanels, ultraHdReferenceCropIndex, ultraHdRequestId,
  type StoryboardPanel, type StoryboardPlan,
} from '../data/storyboardFlow';
import { faceCropDataUrl } from './faceCrop';
import { realImageErrorText, submitRealImage, waitForRealImage } from './realImage';
import { storyboardPictureCropUrls } from './storyboardPdf';

export interface UltraHdRunArgs {
  storyboardImage: string;
  plan: StoryboardPlan;
  panels: StoryboardPanel[];
  storyPages: number;
  childName: string;
  gender: 'boy' | 'girl';
  photo: string;
  projectId: string;
  world?: string;
  /** Already-finished Ultra HD panels (reused, never re-charged). */
  existing: (string | null)[];
  isCancelled: () => boolean;
  /** Called after every finished panel so the caller can save it
   * to My Creations immediately (cancel/partial-failure safe). */
  onPanelDone: (images: (string | null)[], doneCount: number) => void;
  onProgress: (doneCount: number, total: number) => void;
}

export type UltraHdRunResult =
  | { images: string[]; modelUsed?: string }
  | { error: string; images: (string | null)[] };

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

export async function generateUltraHdPanels(args: UltraHdRunArgs): Promise<UltraHdRunResult> {
  const ultra = ultraHdPanels(args.panels, args.storyPages);
  const total = ultra.length;
  const images: (string | null)[] = Array.from({ length: total }, (_, i) => args.existing[i] || null);
  const done = () => images.filter(Boolean).length;
  args.onProgress(done(), total);
  const remaining = remainingUltraHdIndexes(images, args.storyPages);
  if (!remaining.length) return { images: images as string[] };

  let crops: string[] = [];
  try {
    crops = await storyboardPictureCropUrls(args.storyboardImage, args.plan, args.panels);
  } catch { /* scene-lock crop optional; original photo still primary */ }
  const faceCrop = await faceCropDataUrl(args.photo).catch(() => null);
  const key = storyboardKey(args.storyboardImage);
  let modelUsed: string | undefined;

  for (const index of remaining) {
    if (args.isCancelled()) {
      return { error: 'Ultra HD stopped. Finished pictures are saved — tap Resume to make only the remaining ones.', images };
    }
    const panel = ultra[index];
    const crop = crops[ultraHdReferenceCropIndex(index, args.storyPages, args.plan)];
    const extraReferences = [crop, faceCrop || undefined].filter(Boolean) as string[];
    const prompt = ultraHdPanelPrompt({
      panel, ultraIndex: index, storyPages: args.storyPages,
      childName: args.childName, gender: args.gender, world: args.world,
    });
    // The image service allows one request per 3s per IP; a fast
    // panel can hit that gap and answer "limit". Wait and retry a
    // few times — a rejected submit spends no credits.
    let submitted: Awaited<ReturnType<typeof submitRealImage>> | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      submitted = await submitRealImage({
        prompt,
        aspectRatio: ultraHdAspectRatio(panel.kind),
        referenceImage: args.photo,
        extraReferences: extraReferences.length ? extraReferences : undefined,
        requireReference: true,
        storybook: true,
        requestId: ultraHdRequestId(args.projectId, key, index),
      });
      if (!('error' in submitted) || submitted.error !== 'limit' || args.isCancelled()) break;
      await sleep(4000);
    }
    if (!submitted || 'error' in submitted) {
      const text = submitted ? realImageErrorText(submitted.error) : realImageErrorText('unavailable');
      return {
        error: `${text} Ultra HD picture ${index + 1} of ${total} was not made. Finished pictures (${done()}/${total}) are saved — tap Resume to retry only the remaining ones. Credits are spent only on pictures actually generated.`,
        images,
      };
    }
    const result = await waitForRealImage(submitted.jobId, () => {}, args.isCancelled);
    if ('error' in result) {
      return {
        error: result.error === 'cancelled'
          ? 'Ultra HD stopped. Finished pictures are saved — tap Resume to make only the remaining ones.'
          : `${realImageErrorText(result.error)} Ultra HD picture ${index + 1} of ${total} was not made. Finished pictures (${done()}/${total}) are saved — tap Resume to retry only the remaining ones. Credits are spent only on pictures actually generated.`,
        images,
      };
    }
    if (result.modelUsed) modelUsed = result.modelUsed;
    images[index] = result.image;
    args.onPanelDone([...images], done());
    args.onProgress(done(), total);
  }
  return { images: images as string[], modelUsed };
}
