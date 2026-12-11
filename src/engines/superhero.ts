// Superhero short-film defaults (user, 5 Dec 2026: "mostly all should be
// a superhero kind of story", "something good and saving", realistic
// movie look, narrated like a short movie).
//
// The costume is an original design inspired by classic heroes — never
// an official logo or a real brand's character.

export const HERO_COSTUME =
  'an original superhero costume: royal-blue suit, bright red flowing cape, red boots, golden belt and a golden star emblem on the chest (no real brand logos or letters); NO mask, NO eye mask, NO helmet — the face is fully uncovered';

const HEROIC_WORDS = /super ?hero|rescue|save|saving|cape|fly|flying|powers?|hero/i;

/** Turn any idea into a safe, heroic superhero short-film brief. */
export function superheroIdea(idea: string, name: string, costume: string = HERO_COSTUME): string {
  const who = name || 'the child';
  const base = (idea || '').trim();
  const story = base && HEROIC_WORDS.test(base)
    ? base
    : `${who} becomes a little superhero and saves the day${base ? `: ${base}` : ''}`;
  return [
    `A cinematic superhero short film starring ${who}, the child in the uploaded photo, as a young superhero.`,
    story.endsWith('.') ? story : `${story}.`,
    `${who} wears ${costume}.`,
    'Story arc: a problem appears, the hero arrives flying, brave rescue and helping others, everyone safe, a proud happy ending with friends and family cheering.',
    'Exciting and heroic but safe and kind: no injuries, nothing frightening up close, no villains hurting anyone.',
  ].join(' ');
}
