// Comic design (user reference 18 Dec 2026 17:04 IST: Sky
// Guardian 9-page comic + PDF). Realistic photo panels in a
// comic layout: yellow chapter banner, yellow narration box,
// white speech bubble with dialogue, black PAGE tag, dynamic
// inset sub-panels. Text is NEVER baked into the generated
// image (garbled text risk); the PDF adds every word natively
// over image-only realistic panels, so the final page matches
// the reference look with crisp, correct text.

export const COMIC_PAGE = { w: 841.89, h: 595.28 } as const; // A4 landscape, like reference PDF

/** Composition ordered in every generated panel so the native
 * overlays sit like the reference: main scene large, 1-2 inset
 * sub-panels (reaction close view / detail), calmer top strip
 * and corners for banner / narration / speech bubble. */
export const COMIC_COMPOSITION =
  'COMIC PANEL COMPOSITION (realistic photo comic layout, NOT illustrated comic art): ' +
  'one large main realistic scene filling most of the panel, plus one or two smaller inset sub-panels ' +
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
