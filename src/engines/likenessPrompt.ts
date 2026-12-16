// Builds the final picture prompt for one book page.
//
// Why this exists: a page picture used to be "<style>, <scene>" only,
// and the uploaded photo never reached the picture model, so pages
// drifted away from the customer's child. Now every page prompt is
// built the same way, in a fixed order the picture models follow best:
//   1. what it is (children's picture-book art, in the chosen style)
//   2. WHO it is (likeness lock: the reference photo + the Character Bible)
//   3. the scene for this page
//   4. quality and safety rules
// The same Character Bible text is repeated word-for-word on every
// page, so the character stays identical from page to page.
//
// The image service rejects prompts over 1200 characters, so the
// prompt is trimmed to fit: the scene and the bible are shortened
// first, the likeness lock never is.

import type { ArtStyle } from '../types/ekiddy';

const MAX_PROMPT_CHARS = 1180;

export const REALISTIC_STYLE: ArtStyle = 'Realistic (like the photo)';

const STYLE_HINTS: Partial<Record<ArtStyle, string>> = {
  'Realistic (like the photo)':
    'realistic, true-to-life picture-book art with natural proportions, realistic skin, eyes and hair texture and natural lighting, only a light painterly storybook finish; not a cartoon, no oversized eyes or heads',
  'Storybook Illustration': 'classic hand-painted storybook illustration, soft gouache textures, gentle outlines',
  '3D Cartoon': 'polished 3D cartoon render, soft global illumination, rounded friendly shapes',
  'Pixar-inspired 3D': 'high-quality 3D animated feature film look, expressive large eyes, subsurface skin shading',
  Anime: 'clean anime illustration, crisp line art, soft cel shading',
  Watercolor: 'delicate watercolor painting, soft washes, paper texture',
  'Disney-inspired Fairy Tale': 'classic fairy-tale animation look, warm magical lighting',
  'Clay Animation': 'handmade clay animation look, soft fingerprint textures',
  'Paper Cut': 'layered paper-cut collage, soft drop shadows',
  'Hand Drawn': 'hand-drawn coloured pencil and ink illustration',
  'Digital Painting': 'rich digital painting, painterly brushwork',
};

export interface PagePromptInput {
  style: ArtStyle | string;
  /** Character Bible line for the main character (may be empty). */
  bible: string;
  /** What happens on this page (the story's per-page image prompt). */
  scene: string;
  /** Main character's name, if known. */
  name?: string;
  /** True when the customer's photo is sent along as a reference. */
  hasReference: boolean;
  /** What the hero wears instead of the photo's clothes (e.g. a superhero costume). */
  outfit?: string;
  /** Realistic movie-still look (superhero short films). */
  cinematic?: boolean;
  /** Career storybooks: realistic photographic look in this setting (replaces the superhero-film look). */
  careerLook?: string;
}

function squash(s: string): string {
  return (s || '').replace(/\s+/g, ' ').trim();
}

function cut(s: string, max: number): string {
  if (s.length <= max) return s;
  const slice = s.slice(0, max);
  const lastStop = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('; '), slice.lastIndexOf(', '));
  return (lastStop > max * 0.6 ? slice.slice(0, lastStop) : slice).trim();
}

// The story writer often repeats the Character Bible at the start of
// each scene prompt. It is already in the likeness block, so remove
// it from the scene to leave room for what actually happens.
// Rules the site sends to the story writer that sometimes get echoed
// into a scene description; they mean nothing to a picture model.
const ECHOED_RULES: RegExp[] = [
  /Only named characters allowed:[^.]*\.(\s*Every other character stays unnamed[^.)]*\)?\.?)?/gi,
  /No words, letters, titles,? or text in the picture\.?/gi,
];

/** A scene description with any echoed story-writer rules removed. */
export function cleanSceneText(raw: string): string {
  let scene = raw || '';
  for (const re of ECHOED_RULES) scene = scene.replace(re, ' ');
  return squash(scene);
}

function stripBibleFromScene(rawScene: string, bible: string): string {
  let scene = rawScene;
  for (const re of ECHOED_RULES) scene = scene.replace(re, ' ');
  scene = squash(scene);
  if (!bible) return scene;
  const b = squash(bible).toLowerCase();
  const s = squash(scene);
  if (s.toLowerCase().startsWith(b)) return s.slice(b.length).replace(/^[\s.,;:—-]+/, '');
  const head = b.slice(0, 40);
  const at = head.length >= 20 ? s.toLowerCase().indexOf(head) : -1;
  if (at >= 0) {
    const end = s.indexOf('do not change face, hair, outfit or colours.', at);
    if (end >= 0) return (s.slice(0, at) + s.slice(end + 44)).trim();
  }
  return s;
}

/** First part of a Character Bible line ("Mia — a girl; face: …") → "Mia". */
export function nameFromBible(bible: string | undefined | null): string {
  if (!bible) return '';
  const first = bible.split(/\s[—–-]\s|;|,/)[0]?.trim() || '';
  if (!first || first.length > 30 || /\s{2,}/.test(first)) return '';
  if (/^(a|an|the)\s/i.test(first)) return '';
  return first;
}

export function buildPagePrompt(input: PagePromptInput): string {
  const style = String(input.style || 'Storybook Illustration');
  const styleHint = STYLE_HINTS[style as ArtStyle] || style;
  const name = squash(input.name || '') || 'the main character';
  // With a costume, the photo's clothes must not be described.
  const bible = input.outfit
    ? squash(input.bible).replace(/(outfit|clothes|accessories)\s*:[^;.]*[;.]?/gi, '')
    : squash(input.bible);
  const scene = stripBibleFromScene(squash(input.scene), bible);

  const opener = input.careerLook
    ? `Photorealistic picture-book page that looks like a real photograph of the child: natural skin, eyes and hair detail, true-to-life proportions, soft natural light, shallow depth of field; not a cartoon, not an illustration. Setting: ${squash(input.careerLook)}.`
    : input.cinematic
    ? 'Ultra-realistic cinematic movie still from a family superhero film: photorealistic, natural skin and hair detail, dramatic film lighting, shallow depth of field, widescreen.'
    : `Children's picture-book illustration, ${styleHint}.`;

  const realistic = style === REALISTIC_STYLE;
  const likeness = input.hasReference && input.outfit
    ? `Main character ${name} IS the exact child in the reference photo: same face shape, eyes, nose, smile, skin tone, hair, age and body, instantly recognisable at any angle (front, side profile, three-quarter, turned head), never a different/generic face, now wearing ${input.outfit}. Only the costume, pose, scene and background change.`
    : input.hasReference
    ? realistic
      ? `Main character ${name} IS the exact person in the reference photo: same face shape, features, skin tone, hair, age, body and clothes, as true to the photo as possible at any angle (front, side profile, three-quarter, turned head), never a different/generic face, so the family instantly recognises them; only the pose, scene and background change.`
      : `Main character ${name} IS the child in the reference photo: keep the exact face shape, eyes, nose, skin tone, hair colour and style, age and outfit colours at any angle (front, side profile, three-quarter, turned head), never a different/generic face, so the parent instantly recognises them; restyle as ${style}, new background.`
    : `Main character: ${name}, identical on every page.`;

  const rules = input.careerLook
    ? 'Child clearly visible with a happy, confident face. Child-safe: no weapons, nothing scary. No text, letters, logos, insignia or watermarks.'
    : input.cinematic
    ? 'Hero clearly visible with a brave, confident, happy face. Exciting but safe and kind, no injuries. No text, letters, logos or watermarks.'
    : 'Character clearly visible with a happy expressive face. Warm soft light, harmonious colours, clean composition, child-safe. No text or watermarks.';

  const fixed = `${opener} ${likeness}  ${rules}`;
  let room = MAX_PROMPT_CHARS - fixed.length - 'Character details: . Scene: .'.length - 4;
  if (room < 120) room = 120;

  // Split remaining room: the scene gets at least half; the bible the rest.
  let sceneText = scene;
  let bibleText = bible;
  if (sceneText.length + bibleText.length > room) {
    const sceneMax = Math.max(Math.floor(room / 2), room - bibleText.length);
    sceneText = cut(sceneText, sceneMax);
    bibleText = cut(bibleText, Math.max(0, room - sceneText.length));
  }

  const parts = [
    opener,
    likeness,
    bibleText ? `Character details: ${bibleText}.` : '',
    sceneText ? `Scene: ${sceneText}.` : '',
    rules,
  ].filter(Boolean);
  return cut(parts.join(' ').replace(/\.\./g, '.'), MAX_PROMPT_CHARS + 15);
}
