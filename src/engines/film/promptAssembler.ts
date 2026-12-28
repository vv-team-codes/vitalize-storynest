// Assembles provider prompts within the service limit (Muse Video 2),
// by priority, so the important parts are never the ones cut off.
//
// ROOT CAUSE this fixes (captions with spelling mistakes): clip prompts
// used to contain the dialogue in quotes — `saying exactly: "..."` —
// while the current video model has NO audio. Text-to-video models
// render quoted text as garbled on-screen lettering, which looked like
// misspelt captions. Dialogue is now NEVER put in a video prompt;
// speech is produced by the narration service and captions are
// rendered by our own engine from the approved script.

// 25 Dec 2026: was 1150. The fixed rules alone filled that, so the scene, the
// continuity and the camera plan were cut from EVERY clip and still prompt.
export const PROMPT_LIMIT = 2900;

export const NO_TEXT_RULE =
  'No on-screen text, no subtitles, no captions, no letters, no signs with writing, no logos, no watermarks.';

// No-garland rule (25 Dec 2026): no flower garland/maala around
// the neck in any video frame or still.
export const NO_GARLAND_RULE =
  'NO GARLAND: absolutely no garland, no maala, no flower necklace or flower chain around the neck of the hero or any person or animal - neck and chest stay clear of flowers in every panel/scene.';

// Audit (11 Dec 2026 test film): the model added a superhero eye mask,
// hiding the child's face, and drew the rescued children as small
// copies of the hero. Both rules are now fixed parts of every prompt.
export const OCCUPATION_LOGIC_RULE =
  'OCCUPATION LOGIC: Doctor treats HUMAN patients only, NEVER animal patients; Veterinarian treats animal patients; Teacher teaches human students; Police/Firefighter help the public; animals only where logically fitting, never illogical patient/client/student.';
// Face identity (owner requirement, 28 Dec 2026): the hero's face
// must be a 100% match to the uploaded photo. This ONE constant is
// the only place that wording lives — FACE_RULE carries it into
// every clip prompt AND every still prompt (buildStillPrompt includes
// FACE_RULE and points at this rule), so stills and clips can never
// drift apart.
export const FACE_IDENTITY_RULE =
  "FACE IDENTITY — 100% MATCH REQUIRED: the hero's face must be identical to the child in the reference photo at ANY angle (front, side profile, three-quarter view, turned head) — same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle. Do not beautify, do not age-shift, do not substitute a different or generic child. The face stays fully uncovered — no mask, no eye mask, no helmet, no visor — and recognisably the same child in every shot. Any other people have their own clearly different faces, hair and clothes — never copies of the hero.";
export const FACE_RULE =
  FACE_IDENTITY_RULE + " " + NO_GARLAND_RULE + " " + OCCUPATION_LOGIC_RULE;

export const REFERENCE_STYLE_RULE =
  'Cartoonistic animation illustration like the reference storybook: hand-painted animated-film art, NOT semi-realistic/photorealistic/anime/chibi; rich lush magical background (flowers, lanterns, waterfalls, golden light), people/animals only where logically fitting for the job/story (Doctor=HUMAN patients only, never animal patients; Veterinarian=animal patients). Same child, same face and same outfit every scene.';

// Cinematic look (video-only mode): photorealistic live action instead
// of the cartoon rule above — same identity/continuity discipline.
export const CINEMATIC_STYLE_RULE =
  'Photorealistic live-action Hollywood film, real actors and real locations, natural skin and light, cinematic colour grade; rich detailed environments, people/animals only where logically fitting for the job/story (Doctor=HUMAN patients only, never animal patients; Veterinarian=animal patients). Same child, same face and same outfit every scene.';

export interface PromptPart {
  text: string;
  /** Lower = more important. Parts are cut from the highest number first. */
  priority: number;
  /** Position in the text (defaults to priority): video models follow the start best. */
  order?: number;
  /** Never shortened (identity lock, safety). */
  fixed?: boolean;
}

const squash = (s: string) => (s || '').replace(/\s+/g, ' ').trim();

/** Removes quoted speech and "says ..." clauses from a visual prompt. */
export function stripDialogue(text: string): string {
  return squash(
    (text || '')
      .replace(/(?:[“"])[^”"]{0,300}(?:[”"])/g, ' ')
      .replace(/\b(?:says?|saying|said|shouts?|whispers?|speaks?(?: aloud)?)(?:\s+(?:exactly|aloud|clearly))?\s*:\s*[^.]*\.?/gi, ' ')
      .replace(/with clear lip movement:?/gi, ' ')
  );
}

function cutAtBoundary(s: string, max: number): string {
  if (s.length <= max) return s;
  const slice = s.slice(0, max);
  const stop = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('; '), slice.lastIndexOf(', '));
  return (stop > max * 0.5 ? slice.slice(0, stop + 1) : slice).trim();
}

export function assemble(parts: PromptPart[], limit = PROMPT_LIMIT): string {
  const items = parts.filter((p) => squash(p.text)).map((p) => ({ ...p, text: squash(p.text) }));
  const total = () => items.reduce((n, p) => n + p.text.length + 1, 0);
  // Shrink the least important flexible parts first.
  const order = [...items].filter((p) => !p.fixed).sort((a, b) => b.priority - a.priority);
  for (const p of order) {
    const over = total() - limit;
    if (over <= 0) break;
    const target = Math.max(0, p.text.length - over);
    p.text = target < 40 ? '' : cutAtBoundary(p.text, target);
  }
  const out = items
    .sort((a, b) => (a.order ?? a.priority) - (b.order ?? b.priority))
    .map((p) => p.text)
    .filter(Boolean)
    .join(' ');
  return out.length > limit ? cutAtBoundary(out, limit) : out;
}

const NO_TALK_RULE = 'No character speaks or talks in this clip; every mouth stays closed and still, nobody mouths words — an off-screen narrator tells the story, so lip movement would clash with the narration.';

/** For scenes filmed without the child's photo (villains, crowds,
 *  places): the face-lock rule must not appear, or the model may
 *  invent a child to satisfy it. Hardened after the 28 Dec 2026 test
 *  film, where the model invented a different girl as the "hero" of
 *  the no-photo invasion/runway scenes: the rule now explicitly
 *  forbids any child/superhero/protagonist figure and overrides the
 *  "same child" wording in the style rule. The scene's OWN described
 *  adult characters (a commander, an alien) are unaffected — what is
 *  banned is an invented child or any extra foreground person. */
const NO_HERO_RULE = 'NO CHILD IN THIS SCENE: no child, no kid, no superhero, no main character and no protagonist appears in this scene at all — any "same child" continuity wording elsewhere in this prompt does NOT apply here. The only people are the adult characters this scene itself describes; background crowds, if any, are only distant adult silhouettes far away, tiny in frame, never in the foreground, never looking at the camera. Never invent a child, a young hero, or any extra foreground person.';

/** Removes speaking instructions from scene text for narrator mode
 *  (storyboard visuals sometimes embed "speaks aloud…" directions). */
export function muteSpeechDirections(text: string): string {
  return (text || '')
    .replace(/the hero speaks the line aloud with clear lip movement/gi, 'the moment plays out silently, mouth closed')
    .replace(/[^.!?]*\bspeaks?\s+aloud\b[^.!?]*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function buildClipPrompt(input: {
  styleLine: string;
  identityLock: string;
  continuity: string;
  scene: string;
  shot: string;
  hasAudio: boolean;
  cinematic?: boolean;
  /** Native speech: the clip itself speaks this line (voice-over narration
   *  or the named character's dialogue), so voice and picture match.
   *  Used when the video model has audio; TTS overlay is then skipped. */
  speech?: { text: string; narration?: boolean; speaker?: string; atSec?: number };
  /** Narrator mode: nobody on screen speaks or moves their lips; a
   *  separate storyteller voice-over (TTS) carries the story. */
  noTalk?: boolean;
  /** Scene filmed with NO reference photo (e.g. a villain close-up):
   *  no face-lock wording may appear — there is no photo to lock to. */
  noReference?: boolean;
}): string {
  const speechPart = input.noTalk
    ? 'Sound: natural ambience and effects that match the action, with a soft score. Absolutely no speech, no talking, no voices.'
    : input.speech && input.hasAudio && input.speech.text.trim()
      ? input.speech.narration
        ? `Sound: a warm storyteller narrates in voice-over, saying exactly: "${input.speech.text.trim()}" The characters act the scene out and do not speak over the narration. Natural ambience and a soft score underneath.`
        : input.speech.atSec && input.speech.atSec >= 2
          ? `Sound: ${input.speech.speaker || 'The hero'} stays silent, mouth closed, for the first ${Math.round(input.speech.atSec)} seconds of the clip, then speaks aloud with clear matching lip movement, saying exactly: "${input.speech.text.trim()}" Only that one line is spoken in this clip. Natural ambience and a soft score underneath.`
          : `Sound: ${input.speech.speaker || 'The hero'} speaks aloud with clear matching lip movement, saying exactly: "${input.speech.text.trim()}" Natural ambience and a soft score underneath.`
      : null;
  const out = assemble([
    // Written like a shot: what happens, camera, place, look, sound, then the locks.
    { text: `ACTION: ${input.noTalk ? muteSpeechDirections(stripDialogue(input.scene)) : stripDialogue(input.scene)}`, priority: 1, order: 1 },
    { text: `CAMERA: ${input.shot}`, priority: 3, order: 2 },
    { text: input.continuity, priority: 2, order: 3 },
    { text: input.styleLine, priority: 4, order: 4 },
    { text: input.cinematic ? CINEMATIC_STYLE_RULE : REFERENCE_STYLE_RULE, priority: 1, order: 5, fixed: true },
    { text: input.identityLock, priority: 0, order: 7, fixed: true },
    { text: input.noReference ? NO_HERO_RULE : FACE_RULE, priority: 0, order: 8, fixed: true },
    { text: NO_TEXT_RULE, priority: 0, order: 9, fixed: true },
    ...(input.noTalk ? [{ text: NO_TALK_RULE, priority: 0, order: 10, fixed: true }] : []),
    {
      order: 6,
      // The speech instruction is FIXED (never shrunk). Root cause of
      // the mute hero lines in the 28 Dec 2026 test film: this part
      // used to be the least-important flexible part (priority 5), so
      // assemble() deleted it entirely whenever a photo scene's prompt
      // ran over the limit — the model was then filmed with no Sound
      // section at all and stayed silent. Style/camera/continuity now
      // absorb the trimming instead.
      fixed: !!speechPart,
      text: speechPart
        ? speechPart
        : input.hasAudio
          ? 'Sound: natural ambience and effects that match the action, with a soft score. No speech.'
          : input.cinematic
            ? 'Natural, smooth photorealistic live-action motion; no morphing; face and outfit stay clearly visible and unchanged.'
            : 'Natural, smooth cartoon animation motion; no morphing; face and outfit stay clearly visible and unchanged.',
      priority: 5,
    },
  ]);
  // Guard: a scene with a spoken line must never reach the video
  // service without that line in its prompt. Fail loudly instead of
  // silently generating a mute clip.
  if (!input.noTalk && input.hasAudio && input.speech && input.speech.text.trim()) {
    const line = input.speech.text.trim();
    if (!out.includes(`"${line}"`)) {
      throw new Error(`The spoken line would be lost in this scene's filming prompt: "${line}". The prompt ran over the length limit even after trimming — shorten the scene's action text and try again.`);
    }
  }
  return out;
}

export function buildStillPrompt(input: {
  identity: string;
  continuity: string;
  scene: string;
  shot: string;
  hasPrevFrame: boolean;
  cinematic?: boolean;
  /** Scene drawn with NO reference photo: no face-lock wording. */
  noReference?: boolean;
}): string {
  const faceSentence = input.noReference
    ? 'No child, no superhero and no main character appears in this scene. Every character is an original character created for this scene only — the adult characters this scene itself describes; background people, if any, are only distant adult silhouettes far away, never in the foreground, never a child. (The still sets the clip\'s first frame, so an invented child here would star in the clip.)'
    : 'Main character IS the exact person in reference image 1 — the only face authority; never copy a different face (the FACE IDENTITY 100% MATCH rule in this prompt applies in full).';
  return assemble([
    {
      text: input.cinematic
        ? `Photorealistic live-action film still, real actor and real location, natural skin and light, cinematic colour grade, detailed environment, people/animals only where logically fitting (Doctor=human patients only, never animal patients). ${faceSentence}${input.hasPrevFrame ? ' Reference image 2 is the previous shot: keep its location, background layout, lighting and the character\'s position so this frame continues it.' : ''}`
        : `Cartoonistic animation illustration still, hand-painted, NOT semi-realistic/photorealistic, lush magical background, people/animals only where logically fitting (Doctor=human patients only, never animal patients). ${faceSentence}${input.hasPrevFrame ? ' Reference image 2 is the previous shot: keep its location, background layout, lighting and the character\'s position so this frame continues it.' : ''}`,
      priority: 0,
      fixed: true,
    },
    { text: input.identity, priority: 0, fixed: true },
    { text: NO_TEXT_RULE, priority: 0, fixed: true },
    ...(input.noReference ? [] : [{ text: FACE_RULE, priority: 0, fixed: true }]),
    { text: input.cinematic ? CINEMATIC_STYLE_RULE : REFERENCE_STYLE_RULE, priority: 1, fixed: true },
    { text: stripDialogue(input.scene), priority: 1 },
    { text: input.continuity, priority: 2 },
    { text: input.shot, priority: 3 },
  ]);
}
