// Continuity Ledger: one entry per scene recording the visual state
// the next scene must continue from.
//
// ROOT CAUSE this fixes: the photo flow generated every clip from a
// brand-new still (to stop face drift), so each clip started with a
// new background, a new position and new lighting — the film felt like
// unrelated shots. The text flow chained last frames but silently
// dropped continuity when frame extraction failed (CORS), and nothing
// tracked where the character was or what they were doing.
//
// Strategy now (hybrid, per clip):
//  1. Extract the previous clip's real last frame (end-state).
//  2. Generate the next clip's first frame with the reference-capable
//     image model using BOTH the original photo (identity) AND that end
//     frame (position / environment / lighting), plus the ledger text.
//     Identity is re-anchored to the photo every clip (no compounding
//     drift) while the composition continues from the previous shot.
//  3. If the image model is unavailable, fall back to using the end
//     frame directly as the first frame (pure continuation).

import type { ShotPlan } from './cinematicDirector';

export interface LedgerEntry {
  sceneIndex: number;
  endFrame?: string; // data URL of the clip's last frame
  startFrame?: string; // data URL actually used as this clip's first frame
  startFrameSource?: 'identity+continuity still' | 'previous end frame' | 'identity still' | 'text-to-video' | 'text still';
  characterPosition: string;
  characterAppearance: string;
  environment: string;
  action: string;
  camera: string;
  lighting: string;
  timeOfDay: string;
  unresolved: string;
}

export interface ContinuityLedger {
  entries: LedgerEntry[];
}

const clean = (s: string) => (s || '').replace(/\s+/g, ' ').trim();

const LOCATION_RE = /\b(?:in|at|inside|on|near|through|across)\s+(?:the|a|an)\s+([a-z' -]{3,40}?)(?=[,.;]|\s+(?:where|as|while|and|with)\b|$)/i;
const ACTION_RE = /\b(walks?|runs?|flies|flying|opens?|enters?|climbs?|jumps?|reaches?|holds?|looks?|turns?|sits?|stands?|hugs?|lifts?|catches?|waves?|smiles?|rescues?|helps?)\b[^.;]{0,60}/i;
const POSITION_RE = /\b(frame-left|frame-right|centre|center|foreground|background|left side|right side|doorway|on the roof|in the air|at the door|by the window)\b/i;

export function inferEnvironment(text: string, fallback: string): string {
  const m = text.match(LOCATION_RE);
  return m ? clean(m[1]) : fallback;
}

export function inferAction(text: string): string {
  const m = text.match(ACTION_RE);
  return m ? clean(m[0]).replace(/[,]+$/, '') : '';
}

export function buildEntry(params: {
  sceneIndex: number;
  sceneText: string;
  dialogue?: string;
  plan: ShotPlan;
  appearance: string;
  prev?: LedgerEntry;
}): LedgerEntry {
  const { sceneText, prev } = params;
  const environment = inferEnvironment(sceneText, prev?.environment || 'the same location as the previous shot');
  const action = inferAction(sceneText) || prev?.action || 'continues the previous movement';
  const pos = sceneText.match(POSITION_RE)?.[0];
  const dlg = clean(params.dialogue || '');
  return {
    sceneIndex: params.sceneIndex,
    characterPosition: pos ? clean(pos) : prev?.characterPosition || 'hero frame-left moving right',
    characterAppearance: params.appearance,
    environment,
    action,
    camera: `${params.plan.shot}, ${params.plan.move}`,
    lighting: params.plan.lighting,
    timeOfDay: params.plan.timeOfDay,
    // A line ending in "?" or "…" leaves something for the next scene.
    unresolved: /[?…]$|\.\.\.$/.test(dlg) ? `answer to: "${dlg.slice(0, 80)}"` : '',
  };
}

/**
 * Text that tells the generator how this scene continues the previous
 * one. Kept short: the provider prompt limit is 1200 characters.
 */
export function continuityDirective(prev: LedgerEntry | undefined, cur: LedgerEntry): string {
  if (!prev) {
    return `Opening shot. Establish ${cur.environment} at ${cur.timeOfDay}.`;
  }
  const sameEnv = prev.environment.toLowerCase() === cur.environment.toLowerCase();
  const envLine = sameEnv
    ? `Same location (${cur.environment}), same props and background layout as the first frame.`
    : `Move naturally from ${prev.environment} to ${cur.environment}; keep the same ${cur.timeOfDay} light.`;
  const unresolved = prev.unresolved ? ` Pick up the ${prev.unresolved}.` : '';
  return `CONTINUES directly from the previous shot: the hero was ${prev.action} (${prev.characterPosition}). ${envLine} Keep the same lighting and colour grade, same screen direction, no jump in position, no new outfit.${unresolved}`;
}

/**
 * Status shown per scene in the storyboard: whether a real end-frame
 * hand-off happened. Never reports continuity that did not happen.
 */
export function continuityStatus(e: LedgerEntry | undefined): 'linked' | 'identity-only' | 'unlinked' | 'pending' {
  if (!e || !e.startFrameSource) return 'pending';
  if (e.startFrameSource === 'identity+continuity still' || e.startFrameSource === 'previous end frame') return 'linked';
  if (e.startFrameSource === 'identity still') return 'identity-only';
  return 'unlinked';
}
