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
import { submitRealImage, waitForRealImage, type RealImageError } from './realImage';
import { HD_PACING_MS, HD_PANEL_ATTEMPTS, hdFailureSummary, hdRetryDelayMs, isTransientHdError, type HdPanelFailure } from './hdRetry';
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
  /** Live status line, e.g. retrying a busy model. */
  onStatus?: (text: string) => void;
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

  const failures: HdPanelFailure[] = [];
  const sleepCancellable = async (ms: number) => {
    const end = Date.now() + ms;
    while (Date.now() < end && !args.isCancelled()) await sleep(Math.min(500, end - Date.now()));
  };
  let firstPanel = true;
  for (const index of remaining) {
    if (args.isCancelled()) {
      return { error: 'Ultra HD stopped. Finished pictures are saved — tap Resume to make only the remaining ones.', images };
    }
    // Pace submits: service allows one request per 3s per IP.
    if (!firstPanel) await sleepCancellable(HD_PACING_MS);
    firstPanel = false;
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
    let lastError: RealImageError | 'failed' = 'unavailable';
    let lastStatus: number | undefined; let lastReason: string | undefined;
    let made = false;
    for (let attempt = 1; attempt <= HD_PANEL_ATTEMPTS; attempt++) {
      if (attempt > 1) {
        args.onStatus?.(`Picture ${index + 1}/${total} — model busy, retrying (attempt ${attempt} of ${HD_PANEL_ATTEMPTS})…`);
        await sleepCancellable(hdRetryDelayMs(attempt - 1));
        if (args.isCancelled()) break;
      } else {
        args.onStatus?.(`Making HD picture ${index + 1} of ${total}…`);
      }
      // Same deterministic request_id every attempt: a retry can
      // never double-charge a picture already generated.
      const submitted = await submitRealImage({
        prompt,
        aspectRatio: ultraHdAspectRatio(panel.kind),
        referenceImage: args.photo,
        extraReferences: extraReferences.length ? extraReferences : undefined,
        requireReference: true,
        storybook: true,
        comicText: panel.kind === 'chapter',
        requestId: ultraHdRequestId(args.projectId, key, index),
      });
      if ('error' in submitted) {
        lastError = submitted.error; lastStatus = submitted.upstreamStatus; lastReason = submitted.reason;
        if (!isTransientHdError(lastError)) break;
        continue;
      }
      const result = await waitForRealImage(submitted.jobId, () => {}, args.isCancelled);
      if ('error' in result) {
        if (result.error === 'cancelled') {
          return { error: 'Ultra HD stopped. Finished pictures are saved — tap Resume to make only the remaining ones.', images };
        }
        lastError = result.error; lastStatus = result.upstreamStatus;
        if (!isTransientHdError(lastError)) break;
        continue;
      }
      if (result.modelUsed) modelUsed = result.modelUsed;
      images[index] = result.image;
      made = true;
      args.onPanelDone([...images], done());
      args.onProgress(done(), total);
      break;
    }
    if (args.isCancelled()) {
      return { error: 'Ultra HD stopped. Finished pictures are saved — tap Resume to make only the remaining ones.', images };
    }
    // One failed picture must not stop the book: continue with the
    // rest, report failures at the end, Resume retries only those.
    if (!made) failures.push({ index, error: lastError, upstreamStatus: lastStatus, reason: lastReason });
    // Systematic failure (e.g. Meta endpoint rejecting every HD
    // request): stop after 3 identical failures instead of
    // grinding through all 17 and looking merely "busy".
    if (failures.length >= 3 && done() === 0 && failures.every((f) => f.error === failures[0].error)) break;
  }
  if (failures.length) {
    return { error: hdFailureSummary(failures, done(), total), images };
  }
  return { images: images as string[], modelUsed };
}
