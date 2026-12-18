// Comic design (user reference 18 Dec 2026 17:04 IST: Sky
// Guardian 9-page comic + PDF). Realistic photo panels in a
// comic layout: yellow chapter banner, yellow narration box,
// white speech bubble with dialogue, black PAGE tag, dynamic
// inset sub-panels. Text is NEVER baked into the generated
// image (garbled text risk); the PDF adds every word natively
// over image-only realistic panels, so the final page matches
// the reference look with crisp, correct text.

// MASTER SYSTEM PROMPT (user, 18 Dec 2026 17:28 IST, Sky
// Guardian reference): next-generation comic generator rules
// encoded below and ordered in every generation prompt + PDF.
export const MASTER_FACE_IDENTITY =
  'FACE IDENTITY - HIGHEST PRIORITY: the family-provided reference photo is the primary and permanent facial identity reference. ' +
  'Same recognisable face every panel: face shape, eyes, eyebrows, nose, lips, ears, skin tone, hairstyle. Never a generic face, never changed proportions or identity.';
export const MASTER_EXPRESSIONS =
  'NATURAL EXPRESSIONS: expression MUST change with the story moment, clearly readable - happiness/laughing, excitement wide eyes, surprise raised brows open mouth, wide-eyed concerned look, determined frown furrowed brows intense eyes, focused determination, emotional shining eyes, strained effort/concentration, confident subtle smile, calling out bravely. Never the same neutral expression twice; identity same, expression changes.';
export const MASTER_STORY_ENGINE =
  'STORY ENGINE: original storyline for this book/genre - opening, discovery, central conflict (original gentle villain/challenge for heroes), climax, satisfying ending, original title/characters, never a repeated storyline.';
export const MASTER_VISUAL =
  'VISUAL STYLE: premium cinematic comic - detailed semi-realistic pictures, cinematic lighting, rich colours, detailed backgrounds, dynamic angles, medium-close expression shots, wide action scenes, realistic anatomy. NOT cheap cartoon, flat illustration, plastic/generic faces, repetitive poses, visual noise.';
export const MASTER_PANELS =
  'PANEL DESIGN: clean black borders, balanced spacing - large opening panel, small reaction inset, expression inset, diagonal action inset, wide environmental view, dramatic climax; vary layout panel by panel, never repeat twice in a row.';

export const COMIC_PAGE = { w: 841.89, h: 595.28 } as const; // A4 landscape, like reference PDF

/** Composition ordered in every generated panel so the native
 * overlays sit like the reference: main scene large, 1-2 inset
 * sub-panels (reaction close view / detail), calmer top strip
 * and corners for banner / narration / speech bubble. */
export const COMIC_COMPOSITION =
  'COMIC PANEL COMPOSITION (semi-realistic cinematic comic layout): ' +
  'one large main semi-realistic cinematic scene filling most of the panel, plus one or two smaller inset sub-panels ' +
  'with thin white borders and diagonal-cut corners inside the same picture showing a closer reaction view or an important detail ' +
  'of the same moment (same character, same outfit, same place). Keep the top strip and the top corners ' +
  'calmer (sky/wall) for later book text: banner top-left, narration below, small bubble top-right, PAGE tag bottom-right; face clear of corners. ' +
  'No text, no speech bubbles, no banners in the image itself — layout space only.';

const DIALOGUE_BY_EMOTION: Record<string, string> = {
  'Wonder': 'Wow... one day, that will be me!',
  'Curious Discovery': 'Wow! What is this...?',
  'Hopeful Beginning': 'I am ready. Let us begin!',
  'Hopeful Courage': 'I can do this. One step at a time!',
  'Focused Study': 'Just a few more tries... almost there!',
  'Surprised Discovery': 'Wow! What is happening?!',
  'Amazed Wonder': 'This is amazing!',
  'Determined Training': 'Again! I will get it right!',
  'Trying with Patience': 'One more try... I can do it!',
  'Small Mistake, Big Lesson': 'Oops! Okay, now I know.',
  'Proud Achievement': 'Yes! I did it!',
  'Tired but Focused': 'Steady... keep going.',
  'Hopeful New Beginning': 'A new beginning. I am ready!',
  'Serious and Caring': 'Do not worry. I am here to help.',
  'Surprised by a Challenge': 'I cannot just watch. I have to help!',
  'Determined Helping': 'Hold on, everyone. Help is here!',
  'Brave Protection': 'Stay behind me. I will keep you safe!',
  'Relief and Joy': 'We did it... everyone is safe!',
  'Joy of Victory': 'Yes! We did it!',
  'Grateful Heart': 'Thank you... for believing in me.',
  'Warm Giving Back': 'Your dream can come true too!',
  'Determined Anger': 'I will not let you stop us!',
  'Excited Shout': 'LOOK OUT! I am coming!',
  'Concentration': 'Focus... focus... almost there!',
  'Happiness': 'Ha ha! This is the best day!',
  'Teary Moved': 'Thank you... I will never forget this.',
  'Worried Concern': 'Oh no... I have to think fast!',
  'Confidence': 'I am ready. Watch me!',
};

/** Speech-bubble line for a panel: scene-matched, short enough
 * for a bubble, varied by emotion (reference expressions). */
export function comicDialogue(emotionLabel?: string, kind: 'cover' | 'chapter' | 'back' = 'chapter'): string {
  if (kind === 'cover') return 'This is my story. Are you ready?';
  if (kind === 'back') return 'This is just the beginning... and I am ready!';
  return DIALOGUE_BY_EMOTION[emotionLabel || ''] || 'I can do this!';
}

/** Yellow narration box text: first complete sentences of the
 * chapter paragraph, short like the reference (never cut
 * mid-sentence). */
export function comicNarration(paragraph: string, maxWords = 30): string {
  const clean = paragraph.replace(/\s+/g, ' ').trim();
  const sentences = clean.match(/[^.!?]+[.!?]+["']?/g)?.map((s) => s.trim()) || [clean];
  const kept: string[] = [];
  let words = 0;
  for (const s of sentences) {
    const n = s.split(/\s+/).length;
    if (kept.length && words + n > maxWords) break;
    kept.push(s); words += n;
    if (words >= maxWords) break;
  }
  return kept.join(' ');
}

/** Yellow banner line, reference style: "1. A CURIOUS BOY". */
export function comicBanner(chapterNumber: number, title: string): string {
  return `${chapterNumber}. ${title.toUpperCase()}`;
}

/** Bubble kind by emotion (master prompt): rounded dialogue,
 * jagged shouting, cloud thought bubble. */
export type ComicBubbleKind = 'dialogue' | 'shout' | 'thought';
export function comicBubbleKind(emotionLabel?: string): ComicBubbleKind {
  const e = emotionLabel || '';
  if (/Shout|Determined Anger|Joy of Victory|Brave Protection|Determined Helping/.test(e)) return 'shout';
  if (/Wonder|Curious|Hopeful|Focused|Concentration|Grateful|Teary/.test(e)) return 'thought';
  return 'dialogue';
}

/** Stylized sound-effect word by emotion (native PDF burst). */
export function comicSfx(emotionLabel?: string): string {
  const e = emotionLabel || '';
  if (/Surprised|Amazed|Discovery/.test(e)) return 'WOW!';
  if (/Joy of Victory|Proud|Happiness/.test(e)) return 'YES!';
  if (/Determined|Brave|Helping|Anger/.test(e)) return 'GO!';
  if (/Wonder|Curious/.test(e)) return 'HMM...';
  if (/Relief|Grateful|Giving/.test(e)) return 'SAFE!';
  return '';
}

/** Panel layout variation per page (master prompt: never repeat
 * the same arrangement): inset side/shape + narration side. */
export function comicLayout(seed: string): { inset: 'right' | 'left' | 'none'; diagonal: boolean; narrationRight: boolean } {
  let h = 2166136261;
  for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  h >>>= 0;
  return {
    inset: (['right', 'left', 'none'] as const)[h % 3],
    diagonal: ((h >> 4) % 2) === 0,
    narrationRight: ((h >> 6) % 3) === 0,
  };
}
