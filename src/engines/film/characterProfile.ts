// Character Identity Profiles + the Character Continuity Lock.
//
// ROOT CAUSE this fixes (audit, Dec 2026): identity used to be carried
// by free text that was (a) re-typed differently in several places,
// (b) hard-coded to "the same boy" on the server even for girls, and
// (c) never stored as a structured profile, so a second character
// could not be described without mixing traits into the hero.
//
// A profile is created ONCE per character and every generation
// request (still image, video clip, narration) is built from it.
// Honest limit: the current video model accepts a first frame only,
// so the text lock is a helper. The real identity carrier is the
// reference photo, which is sent to the reference-capable image
// model on every still (see filmPipeline.ts).

export type Gender = 'boy' | 'girl' | 'man' | 'woman' | 'child' | 'person';

export interface CharacterIdentityProfile {
  id: string;
  name: string;
  role: 'hero' | 'supporting';
  gender: Gender;
  /** Original reference photo (data URL). Stored locally only. */
  referenceImage?: string;
  /** Stable fingerprint of the reference photo for change detection. */
  referenceHash?: string;
  traits: {
    age?: string;
    face?: string;
    skinTone?: string;
    hair?: string;
    build?: string;
    outfit?: string;
    accessories?: string;
  };
  /** Voice role key understood by /api/narrate. */
  voice: string;
  /** Locked = traits must not change between scenes. */
  locked: boolean;
  createdAt: number;
}

export interface PictureNotesLike {
  character?: string;
  description?: string;
}

const clean = (s: string | undefined | null) => (s || '').replace(/\s+/g, ' ').trim();

function pick(text: string, re: RegExp): string | undefined {
  const m = text.match(re);
  return m ? clean(m[1]).replace(/[.;,]+$/, '') : undefined;
}

export function detectGender(text: string): Gender {
  const t = ` ${text.toLowerCase()} `;
  const fem = /\b(girl|daughter|she|her|woman|lady|female|mother|mom)\b/.test(t);
  const masc = /\b(boy|son|he|his|man|male|father|dad)\b/.test(t);
  if (fem && !masc) return /\b(woman|lady|mother|mom)\b/.test(t) ? 'woman' : 'girl';
  if (masc && !fem) return /\b(man|father|dad)\b/.test(t) && !/\bboy\b/.test(t) ? 'man' : 'boy';
  if (/\b(child|kid|toddler)\b/.test(t)) return 'child';
  return 'person';
}

/** Extracts structured traits from the picture-understanding notes. */
export function extractTraits(notes: PictureNotesLike | null | undefined): CharacterIdentityProfile['traits'] {
  const text = `${clean(notes?.character)}; ${clean(notes?.description)}`;
  const ageNum = text.match(/\b(\d{1,2})\s*(?:-?\s*years?[- ]old|yr\b|y\/o)/i)?.[1];
  return {
    age: ageNum ? `about ${ageNum} years old` : pick(text, /\b(toddler|teen(?:ager)?|young (?:boy|girl|child)|adult)\b/i),
    face: pick(text, /face\s*:\s*([^;]+)/i),
    skinTone: pick(text, /(?:skin(?: tone)?)\s*:\s*([^;]+)/i) || pick(text, /\b((?:fair|light|medium|olive|tan|brown|dark|deep)[a-z -]*skin)\b/i),
    hair: pick(text, /hair\s*:\s*([^;]+)/i) || pick(text, /\b([a-z ,-]{0,30}hair)\b/i),
    build: pick(text, /build\s*:\s*([^;]+)/i),
    outfit: pick(text, /(?:outfit|clothes|wearing)\s*:?\s*([^;]+)/i),
    accessories: pick(text, /accessor(?:y|ies)\s*:\s*([^;]+)/i),
  };
}

export function hashString(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += Math.max(1, Math.floor(s.length / 4096))) {
    h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  }
  return `${h.toString(36)}-${s.length.toString(36)}`;
}

export function createProfile(input: {
  name: string;
  role?: 'hero' | 'supporting';
  notes?: PictureNotesLike | null;
  referenceImage?: string;
  outfitOverride?: string;
  voice?: string;
  language?: string;
}): CharacterIdentityProfile {
  const notesText = `${clean(input.notes?.character)} ${clean(input.notes?.description)}`;
  const gender = detectGender(notesText);
  const traits = extractTraits(input.notes);
  if (input.outfitOverride) traits.outfit = clean(input.outfitOverride);
  const tamil = (input.language || '').toLowerCase().startsWith('ta');
  const female = gender === 'girl' || gender === 'woman';
  const defaultVoice = tamil ? (female ? 'ta_female' : 'ta_male') : female ? 'luna' : 'max';
  const name = clean(input.name) || 'the hero';
  return {
    id: `char-${hashString(name + (input.referenceImage || '')).replace(/[^a-z0-9]/gi, '')}`,
    name,
    role: input.role || 'hero',
    gender,
    referenceImage: input.referenceImage,
    referenceHash: input.referenceImage ? hashString(input.referenceImage) : undefined,
    traits,
    voice: input.voice || defaultVoice,
    locked: !!input.referenceImage,
    createdAt: Date.now(),
  };
}

function noun(g: Gender): string {
  return g === 'person' ? 'person' : g;
}

/**
 * The Character Continuity Lock: one compact, gender-correct line per
 * character. Only characters PRESENT in a scene are included, so
 * traits of one character are never written next to another
 * (prevents identity mixing).
 */
export function continuityLock(profiles: CharacterIdentityProfile[], maxChars = 640): string {
  if (!profiles.length) return '';
  const parts = profiles.map((p) => {
    const t = p.traits;
    const looks = [t.age, t.skinTone, t.hair, t.face, t.build].filter(Boolean).join(', ');
    const outfit = t.outfit ? ` wearing ${t.outfit}` : '';
    return `${p.name} (${noun(p.gender)}${looks ? `: ${looks}` : ''})${outfit}`;
  });
  const who = profiles.length === 1 ? 'the same character' : 'the same distinct characters';
  let text = `IDENTITY LOCK — ${who} as in the reference/first frame: ${parts.join('; ')}. The face must be a 100% match to the reference photo — same face shape, eyes, nose, mouth, skin tone, hair, age and outfit colours identical in every shot at ANY angle (front, side profile, three-quarter, turned head) — recognisably the same person, never beautified, never age-shifted, never a different/generic face; original photo is the only face authority; never swap features between characters; no new outfit unless the story says so.`;
  if (text.length > maxChars) text = `${text.slice(0, maxChars - 1).replace(/[,;\s]+\S*$/, '')}.`;
  return text;
}

/** Which profiles appear in a scene (by name mention; hero always). */
export function profilesInScene(profiles: CharacterIdentityProfile[], sceneText: string): CharacterIdentityProfile[] {
  const t = sceneText.toLowerCase();
  return profiles.filter((p) => p.role === 'hero' || (p.name && t.includes(p.name.toLowerCase())));
}

export type IdentityLockStatus = 'locked' | 'text-only' | 'none';
export function lockStatus(p: CharacterIdentityProfile | null | undefined): IdentityLockStatus {
  if (!p) return 'none';
  return p.referenceImage ? 'locked' : 'text-only';
}
