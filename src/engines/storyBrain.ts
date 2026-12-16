// The site's story brain — a serverless proxy that turns a story idea
// into a finished picture book. The browser never sees a provider
// name, a model name, or any key. If the service is not configured,
// out of credits, or busy, every call returns null and the caller
// falls back silently to the built-in story engine — generation
// always works, with or without the service.
import type { CharacterBible } from '../types/ekiddy';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || 'https://vitalize-storynest.vercel.app';
const STORY_BRAIN_URL = `${API_BASE}/api/generate-story-groq`;

export interface RemoteStoryPage {
  text: string;
  imagePrompt: string;
  videoPrompt: string;
  dialogue: string;
}

export interface RemoteStory {
  title: string;
  pages: RemoteStoryPage[];
  /** 'chatgpt' when the ChatGPT API wrote it, 'fallback' for another writer. */
  brain?: string;
}

export interface StoryBrainInput {
  idea: string;
  ageGroup: string;
  storyType: string;
  pages: number;
  language?: string;
  hero?: string;
  character?: string;
  picture?: string;
  /** True when the hero is the child from an uploaded photo (no superhero names). */
  photoHero?: boolean;
  /** Career template brief (Doctor, Police, Armed Forces, Teacher, Fashion Designer). */
  career?: string;
  /** Career outfit the child wears on every page. */
  outfit?: string;
  /** Audience region; 'US' asks for American settings and spelling. */
  region?: 'US';
  /** 'openai' = ChatGPT API writes first, other writers as fallback. */
  prefer?: 'openai';
}

// What the picture service says about a dropped picture: what it
// shows, a story idea for it, a Character Bible line for its
// character, and the closest art style.
export interface PictureDescription {
  description: string;
  idea: string;
  character: string;
  style: string;
  // Motion prompt for a short clip that starts from the picture
  // (the story service writes it; older answers may not have it).
  videoPrompt?: string;
}

function validatePictureDescription(data: unknown): PictureDescription | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const description = cleanStr(d.description, 600);
  const idea = cleanStr(d.idea, 300);
  const character = cleanStr(d.character, 900);
  const style = cleanStr(d.style, 40);
  if (!description || !idea || !character || !style) return null;
  const videoPrompt = cleanStr(d.videoPrompt, 400);
  return { description, idea, character, style, ...(videoPrompt ? { videoPrompt } : {}) };
}

// Ask the story service to describe a dropped picture. The picture
// is downscaled before sending (small JPEG data URL). Any failure
// returns null and the caller keeps the old behaviour — picture as
// page 1 + inspiration, no description — never blocking generation.
export async function fetchPictureDescription(imageDataUrl: string): Promise<PictureDescription | null> {
  if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) return null;
  if (imageDataUrl.length > 1400000) return null;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 60000);
    let res: Response;
    try {
      res = await fetch(STORY_BRAIN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'describe', image: imageDataUrl }),
        signal: controller.signal,
      });
    } finally {
      window.clearTimeout(timer);
    }
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return validatePictureDescription(data);
  } catch {
    return null;
  }
}

function cleanStr(v: unknown, maxLen: number): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (!s) return null;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

// A refusal note dressed up as a story ("I can't create a picture
// book…") must never become the book: treat it as no answer, so the
// built-in engine writes the book instead.
const REFUSAL_RE = /\b(i can[’']?t|i cannot|i can not|i am unable|i[’']?m unable|i[’']?m sorry|unable to create|can[’']?t create|cannot create|not able to create)\b/i;

const REFUSAL_START_RE = /^\s*(sorry|unfortunately|apologies|as an ai|i[\u2019']?m sorry|i can[\u2019']?t|i cannot|i won[\u2019']?t|i[\u2019']?m (not able|unable)|i am (not able|unable)|i (do not|don[\u2019']?t) (create|write))/i;

function validateRemoteStory(data: unknown, pageCount: number): RemoteStory | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const title = cleanStr(d.title, 120);
  if (!title) return null;
  if (REFUSAL_RE.test(title) || REFUSAL_START_RE.test(title)) return null;
  if (Array.isArray(d.pages)) {
    for (const p of d.pages.slice(0, 2) as Record<string, unknown>[]) {
      if (p && typeof p.text === 'string' && (REFUSAL_RE.test(p.text) || REFUSAL_START_RE.test(p.text))) return null;
    }
  }
  if (!Array.isArray(d.pages) || d.pages.length < 3) return null;
  const pages: RemoteStoryPage[] = [];
  for (let i = 0; i < d.pages.length && pages.length < pageCount; i++) {
    const p = d.pages[i] as Record<string, unknown> | null;
    if (!p || typeof p !== 'object') continue;
    const text = cleanStr(p.text, 600);
    const imagePrompt = cleanStr(p.imagePrompt, 400);
    const videoPrompt = cleanStr(p.videoPrompt, 400);
    const dialogue = cleanStr(p.dialogue, 200) || '';
    if (!text || !imagePrompt || !videoPrompt) continue;
    pages.push({ text, imagePrompt, videoPrompt, dialogue });
  }
  if (pages.length < 3) return null;
  const brain = cleanStr(d.brain, 20) || undefined;
  return { title, pages, ...(brain ? { brain } : {}) };
}

export async function fetchRemoteStory(input: StoryBrainInput): Promise<RemoteStory | null> {
  const pageCount = Math.max(4, Math.min(12, Math.round(input.pages) || 6));
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 75000);
    let res: Response;
    try {
      res = await fetch(STORY_BRAIN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: input.idea,
          ageGroup: input.ageGroup,
          storyType: input.storyType,
          pages: pageCount,
          language: input.language || 'English',
          hero: input.hero || 'Superman',
          character: [
            input.character || '',
            input.photoHero && input.outfit
              ? `The hero is the real child from the uploaded photo, wearing ${input.outfit} on every page. Other characters stay unnamed or get simple everyday American first names.`
              : input.photoHero
              ? 'The hero is the real child from the uploaded photo, as they are (no superhero costume). Other characters stay unnamed (a friend, a grandma, a puppy).'
              : 'Only named characters allowed: Superman, Spider-Man, Iron Man, Batman, and any name the user typed in the idea. Every other character stays unnamed (a friend, a grandma, a puppy).',
          ].filter(Boolean).join(' '),
          picture: input.picture || '',
          ...(input.career ? { career: input.career } : {}),
          ...(input.region ? { region: input.region } : {}),
          ...(input.prefer ? { prefer: input.prefer } : {}),
        }),
        signal: controller.signal,
      });
    } finally {
      window.clearTimeout(timer);
    }
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return validateRemoteStory(data, pageCount);
  } catch {
    return null;
  }
}

// One locked character description, repeated verbatim in every scene
// prompt so the same character appears on every page.
export function characterBibleLine(c: CharacterBible | null | undefined): string {
  if (!c) return '';
  const parts = [
    c.name,
    c.kind ? `a ${c.kind}` : '',
    c.face ? `face: ${c.face}` : '',
    c.hair ? `hair: ${c.hair}` : '',
    c.outfit ? `outfit: ${c.outfit}` : '',
    c.colors ? `colours: ${c.colors}` : '',
    c.accessories ? `accessories: ${c.accessories}` : '',
    c.expression ? `expression: ${c.expression}` : '',
  ].filter(Boolean);
  const line = parts.join('; ');
  return line ? `${line}. SAME character in every scene — do not change face, hair, outfit or colours.` : '';
}

// A short readable title from a page's text ("Superman Finds a Glowing
// Trail"), so pages from the story service still get a proper title.
export function pageTitleFromText(text: string, pageNumber: number): string {
  const firstSentence = text.split(/[.!?]/)[0] || text;
  const words = firstSentence.trim().split(/\s+/).filter(Boolean).slice(0, 6);
  if (words.length < 2) return `Page ${pageNumber}`;
  const title = words.join(' ');
  return title.charAt(0).toUpperCase() + title.slice(1);
}

const CHAPTER_WORDS: Record<string, string> = {
  English: 'Chapter',
  Tamil: 'அத்தியாயம்',
  Hindi: 'अध्याय',
  Spanish: 'Capítulo',
  French: 'Chapitre',
  Arabic: 'الفصل',
  Chinese: '章节',
  Japanese: 'チャプター',
};

export function chapterWordFor(language: string): string {
  return CHAPTER_WORDS[language] || CHAPTER_WORDS.English;
}

export interface StoryboardStoryInput {
  panels: string[];
  childName: string;
  heroName: string;
  gender: 'boy' | 'girl';
  chaptersMeta: { heading: string; suitStatus: string; hint: string }[];
}

export interface StoryboardStoryResult {
  pages: { heading: string; text: string }[];
  backBlurb?: string;
}

/** Generate continuous story headings and paragraphs directly from the
 * sliced storyboard panels via Vision, falling back to null if unavailable. */
export async function fetchStoryboardStory(input: StoryboardStoryInput): Promise<StoryboardStoryResult | null> {
  if (!input.panels.length || input.panels.length < 3 || input.panels.length > 15) return null;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 55000);
    let res: Response;
    try {
      res = await fetch(STORY_BRAIN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'storyboard_story',
          panels: input.panels,
          childName: input.childName,
          heroName: input.heroName,
          gender: input.gender,
          chaptersMeta: input.chaptersMeta,
        }),
        signal: controller.signal,
      });
    } finally {
      window.clearTimeout(timer);
    }
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data || typeof data !== 'object' || !Array.isArray(data.pages) || data.pages.length !== input.panels.length) {
      return null;
    }
    const pages: { heading: string; text: string }[] = [];
    for (const raw of data.pages as Record<string, unknown>[]) {
      const heading = cleanStr(raw?.heading, 60);
      const text = cleanStr(raw?.text, 550);
      if (!heading || !text) return null;
      if (REFUSAL_RE.test(heading) || REFUSAL_RE.test(text) || REFUSAL_START_RE.test(text)) return null;
      pages.push({ heading, text });
    }
    const backBlurb = cleanStr((data as Record<string, unknown>).backBlurb, 450) || undefined;
    return { pages, ...(backBlurb ? { backBlurb } : {}) };
  } catch {
    return null;
  }
}
