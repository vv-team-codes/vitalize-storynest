// Builds the background-job payload for a cinematic script: the
// per-scene still + clip prompts, assembled EXACTLY the way the
// in-tab pipeline (filmPipeline.ts) assembles them — same shot plans,
// same continuity ledger, same identity lock, same speech rules — so
// a background film is prompted identically to an in-tab film. The
// server (api/film-job.js) stays dumb: it only submits these prompts
// to the image/video/narration endpoints, one step at a time.

import { continuityLock, profilesInScene, type CharacterIdentityProfile } from './characterProfile';
import { planShots, shotPrompt, styleFromPrompt } from './cinematicDirector';
import { buildEntry, continuityDirective, type LedgerEntry } from './continuityLedger';
import { buildClipPrompt, buildStillPrompt } from './promptAssembler';
import { fitLine, type FilmScene } from './filmPipeline';
import { MIN_RATE } from './timeline';
import type { CineHero, CineScript } from './cineScript';
import type { FilmJobCreateScene } from '../filmJobApi';

/**
 * Assembles the create-payload scenes for one approved script.
 * `hero`/`photo` are accepted for parity with the in-tab flow (the
 * profile already carries the photo and the hero's name/age/gender);
 * the prompts themselves come from the profile + script, exactly as
 * runFilm builds them.
 */
export function buildJobPayload(
  script: CineScript,
  hero: CineHero,
  photo: string,
  profile: CharacterIdentityProfile,
): FilmJobCreateScene[] {
  void hero;
  void photo;
  const profiles = [profile];
  // The same FilmScene mapping CineStudioPage uses for runFilm.
  const scenes: FilmScene[] = script.clips.map((c, i) => ({
    index: i,
    visual: `${c.usePhoto ? `${script.heroBlock} ` : ''}${c.action} Camera: ${c.camera} Soundscape: ${c.sound}`,
    line: c.dialogue?.line || '',
    speaker: c.dialogue?.speaker,
    narration: c.narrator || '',
    durationSec: c.durationSec,
    usePhoto: c.usePhoto,
    narratorDelaySec: c.narratorDelaySec,
    dialogueDelaySec: c.dialogue?.delaySec,
  }));

  const style = styleFromPrompt(`${script.styleBlock} ${script.heroBlock}`);
  const plans = planShots(scenes.map((s) => ({ index: s.index, text: s.visual, dialogue: s.line })), style);

  // Spoken content per scene, fitted exactly like the pipeline:
  // dialogue is spoken inside the clip; narration is recorded by the
  // storyteller and laid over the join.
  const spoken = scenes.map((sc) => {
    const maxFor = (sc.durationSec ?? 8) / MIN_RATE;
    return {
      dialogue: fitLine(sc.line, maxFor),
      narration: fitLine((sc.narration || '').trim(), maxFor),
    };
  });

  const out: FilmJobCreateScene[] = [];
  let prev: LedgerEntry | undefined;
  scenes.forEach((sc, i) => {
    const present = profilesInScene(profiles, sc.visual);
    const lock = continuityLock(present.length ? present : profiles);
    const entry = buildEntry({ sceneIndex: i, sceneText: sc.visual, dialogue: sc.line, plan: plans[i], appearance: lock, prev });
    const directive = continuityDirective(prev, entry);
    prev = entry;

    const dialogue = spoken[i].dialogue;
    const clipPrompt = buildClipPrompt({
      styleLine: script.styleBlock,
      identityLock: '',
      continuity: sc.usePhoto === false ? '' : directive,
      scene: sc.visual,
      shot: shotPrompt(plans[i]),
      hasAudio: true,
      cinematic: true,
      noTalk: !dialogue,
      noReference: sc.usePhoto === false,
      speech: dialogue
        ? { text: dialogue, narration: false, speaker: sc.speaker || profile.name, atSec: sc.dialogueDelaySec }
        : undefined,
    });

    // Server jobs have no previous end frame to chain, so stills rely
    // on the photo + continuity text (hasPrevFrame stays false).
    const stillPrompt = sc.usePhoto === false
      ? buildStillPrompt({ identity: '', continuity: '', scene: sc.visual, shot: shotPrompt(plans[i]), hasPrevFrame: false, cinematic: true, noReference: true })
      : buildStillPrompt({ identity: lock, continuity: directive, scene: sc.visual, shot: shotPrompt(plans[i]), hasPrevFrame: false, cinematic: true });

    out.push({
      durationSec: sc.durationSec ?? 8,
      usePhoto: sc.usePhoto !== false,
      stillPrompt,
      clipPrompt,
      narrationText: spoken[i].narration,
      narrationDelaySec: sc.narratorDelaySec ?? 0,
      dialogueDelaySec: sc.dialogueDelaySec ?? 0,
      dialogueText: dialogue,
      dialogueSpeaker: sc.speaker || profile.name,
      characterLock: lock,
    });
  });
  return out;
}
