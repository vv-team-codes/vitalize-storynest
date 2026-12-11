// Cinematic Story Text — a SEPARATE system from dialogue captions.
// Opening title, location cards, chapter cards and end title, with
// their own timing, placement (upper / lower-left thirds, never the
// caption safe area) and movie typography. Never long paragraphs.

export type StoryTextKind = 'title' | 'location' | 'chapter' | 'highlight' | 'end';

export interface StoryTextItem {
  id: string;
  kind: StoryTextKind;
  text: string;
  sub?: string;
  start: number;
  end: number;
}

export interface StoryTextStyle {
  enabled: boolean;
  font: string; // display family
  color: string;
  accent: string;
}

export const DEFAULT_STORY_TEXT_STYLE: StoryTextStyle = {
  enabled: true,
  font: '"Cinzel", "Playfair Display", Georgia, serif',
  color: '#FFFFFF',
  accent: '#F2C46D',
};

const MAX_WORDS = 8;

export function shortTitle(text: string, maxWords = MAX_WORDS): string {
  const w = (text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  return w.length <= maxWords ? w.join(' ') : `${w.slice(0, maxWords).join(' ')}…`;
}

/** Builds the story text track from scene timings + environments. */
export function buildStoryText(input: {
  title: string;
  tagline?: string;
  scenes: { sceneIndex: number; filmStart: number; filmEnd: number; environment?: string }[];
  locationCards?: boolean;
}): StoryTextItem[] {
  const items: StoryTextItem[] = [];
  const first = input.scenes[0];
  if (first && input.title) {
    items.push({ id: 'title', kind: 'title', text: shortTitle(input.title, 7), sub: input.tagline ? shortTitle(input.tagline, 10) : undefined, start: first.filmStart + 0.5, end: Math.min(first.filmEnd - 0.3, first.filmStart + 3.6) });
  }
  if (input.locationCards !== false) {
    let lastEnv = '';
    input.scenes.forEach((s, i) => {
      const env = (s.environment || '').trim();
      if (!env || env.toLowerCase() === lastEnv.toLowerCase() || /same location/i.test(env)) return;
      lastEnv = env;
      if (i === 0) {
        // after the opening title, so they never overlap
        const st = Math.min(s.filmEnd - 2.2, s.filmStart + 3.9);
        if (st > s.filmStart + 3.7) items.push({ id: `loc-${i}`, kind: 'location', text: shortTitle(capitalize(env), 5), start: st, end: st + 2 });
        return;
      }
      items.push({ id: `loc-${i}`, kind: 'location', text: shortTitle(capitalize(env), 5), start: s.filmStart + 0.4, end: Math.min(s.filmEnd - 0.2, s.filmStart + 2.6) });
    });
  }
  return items.filter((x) => x.end - x.start >= 1);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function storyTextAt(items: StoryTextItem[], t: number): StoryTextItem[] {
  return items.filter((i) => t >= i.start && t < i.end);
}

/** Fade 0..1 with 0.5 s in/out — used by the renderer. */
export function fadeAlpha(item: StoryTextItem, t: number, fade = 0.5): number {
  const a = Math.min(1, (t - item.start) / fade);
  const b = Math.min(1, (item.end - t) / fade);
  return Math.max(0, Math.min(a, b));
}
