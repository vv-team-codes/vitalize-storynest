// Cinematic Director Engine: gives every scene a deliberate shot plan
// (shot, angle, movement, lens, lighting, composition, blocking,
// expression, mood, grade) instead of one generic "cinematic" line.
//
// Rules a real editor follows, applied deterministically (no API cost):
//  - open on an establishing wide unless the story starts mid-action
//  - never repeat the same shot size twice in a row (avoids jump cuts)
//  - camera moves only when motivated (action, reveal, emotion);
//    dialogue beats get a static or slow push-in
//  - a single visual style (grade + lighting family) for the whole film,
//    chosen from the story prompt.

export type ShotType =
  | 'aerial establishing'
  | 'wide establishing'
  | 'wide'
  | 'medium'
  | 'medium close-up'
  | 'close-up'
  | 'extreme close-up'
  | 'over-the-shoulder';

export type CameraMove =
  | 'static locked-off'
  | 'slow dolly-in'
  | 'slow dolly-out'
  | 'tracking alongside'
  | 'smooth crane up'
  | 'gentle handheld follow'
  | 'slow-motion hold';

export interface FilmStyle {
  id: string;
  label: string;
  grade: string;
  lighting: string;
  lensFamily: string;
}

export const FILM_STYLES: FilmStyle[] = [
  { id: 'blockbuster', label: 'Blockbuster action', grade: 'teal-and-orange grade, rich contrast', lighting: 'dramatic key light with rim light', lensFamily: 'anamorphic look' },
  { id: 'warm-family', label: 'Warm family film', grade: 'warm golden grade, soft contrast', lighting: 'soft natural window light', lensFamily: 'spherical 35mm look' },
  { id: 'fairy-tale', label: 'Fairy-tale fantasy', grade: 'pastel dreamy grade with gentle bloom', lighting: 'magical glowing backlight', lensFamily: 'soft-focus vintage look' },
  { id: 'noir-mystery', label: 'Mystery / night', grade: 'cool desaturated blue grade', lighting: 'low-key moonlight with practical lamps', lensFamily: 'spherical 50mm look' },
  { id: 'documentary', label: 'Natural / realistic', grade: 'neutral true-to-life grade', lighting: 'available daylight', lensFamily: 'spherical 35mm look' },
];

export function styleFromPrompt(prompt: string, explicit?: string): FilmStyle {
  if (explicit) {
    const f = FILM_STYLES.find((s) => s.id === explicit);
    if (f) return f;
  }
  const t = prompt.toLowerCase();
  if (/\b(night|mystery|detective|shadow|moon|spooky)\b/.test(t)) return FILM_STYLES[3];
  if (/\b(fairy|magic|princess|dragon|castle|unicorn|enchanted)\b/.test(t)) return FILM_STYLES[2];
  if (/\b(hero|rescue|battle|race|chase|save|super|fly|flying|action)\b/.test(t)) return FILM_STYLES[0];
  if (/\b(real|documentary|nature|school|daily)\b/.test(t)) return FILM_STYLES[4];
  return FILM_STYLES[1];
}

export interface ShotPlan {
  shot: ShotType;
  angle: string;
  move: CameraMove;
  lens: string;
  lighting: string;
  composition: string;
  blocking: string;
  expression: string;
  mood: string;
  grade: string;
  atmosphere: string;
  timeOfDay: string;
  /** Why the camera moves (or not) — kept for the storyboard UI. */
  motivation: string;
}

export interface SceneBeat {
  index: number;
  text: string; // visual description
  dialogue?: string;
}

type Beat = 'establish' | 'action' | 'dialogue' | 'emotion' | 'reveal' | 'resolution';

export function classifyBeat(scene: SceneBeat, idx: number, total: number): Beat {
  const t = `${scene.text} ${scene.dialogue || ''}`.toLowerCase();
  if (idx === total - 1 && total > 1) return 'resolution';
  if (/\b(run|runs|running|jump|fly|flies|flying|chase|race|leap|rush|swing|catch|lift|climb)\b/.test(t)) return 'action';
  if (/\b(discover|reveal|suddenly|appears|opens|sees|finds|gasp)\b/.test(t)) return 'reveal';
  if (/\b(cry|tears|hug|smile|laugh|sad|happy|proud|afraid|scared|thank)\b/.test(t)) return 'emotion';
  if (idx === 0) return 'establish';
  if ((scene.dialogue || '').trim()) return 'dialogue';
  return 'action';
}

const SHOT_FOR: Record<Beat, ShotType[]> = {
  establish: ['wide establishing', 'aerial establishing'],
  action: ['wide', 'medium'],
  dialogue: ['medium close-up', 'over-the-shoulder', 'medium'],
  emotion: ['close-up', 'medium close-up', 'extreme close-up'],
  reveal: ['medium', 'wide'],
  resolution: ['wide', 'medium'],
};
const MOVE_FOR: Record<Beat, [CameraMove, string]> = {
  establish: ['smooth crane up', 'reveals the location before the story starts'],
  action: ['tracking alongside', 'follows the action so the audience moves with the hero'],
  dialogue: ['static locked-off', 'dialogue needs a still frame so the words land'],
  emotion: ['slow dolly-in', 'pushes in to intensify the feeling'],
  reveal: ['slow dolly-out', 'pulls back to reveal what the hero sees'],
  resolution: ['slow dolly-out', 'lets the story breathe at the end'],
};
const EXPRESSION_FOR: Record<Beat, string> = {
  establish: 'calm, curious expression',
  action: 'focused, determined expression, natural athletic body motion',
  dialogue: 'expressive face, natural eye contact with the other character',
  emotion: 'genuine emotional expression, subtle eye and mouth movement',
  reveal: 'wide-eyed surprise turning into wonder',
  resolution: 'warm proud smile, relaxed posture',
};
const MOOD_FOR: Record<Beat, string> = {
  establish: 'inviting',
  action: 'energetic',
  dialogue: 'intimate',
  emotion: 'heartfelt',
  reveal: 'wondrous',
  resolution: 'uplifting',
};

export function detectTimeOfDay(text: string, fallback = 'day'): string {
  const t = text.toLowerCase();
  if (/\b(sunrise|dawn|morning)\b/.test(t)) return 'morning';
  if (/\b(sunset|dusk|golden hour|evening)\b/.test(t)) return 'golden hour';
  if (/\b(night|midnight|moon|stars)\b/.test(t)) return 'night';
  if (/\b(noon|afternoon|daytime|sunny)\b/.test(t)) return 'day';
  return fallback;
}

/** Plans every scene; consecutive shots never share a shot size. */
export function planShots(scenes: SceneBeat[], style: FilmStyle): ShotPlan[] {
  const plans: ShotPlan[] = [];
  let prevShot: ShotType | null = null;
  let tod = detectTimeOfDay(scenes.map((s) => s.text).join(' '));
  scenes.forEach((sc, idx) => {
    const beat = classifyBeat(sc, idx, scenes.length);
    const options = SHOT_FOR[beat];
    const shot = options.find((o) => o !== prevShot) || options[0];
    prevShot = shot;
    const [move, motivation] = MOVE_FOR[beat];
    tod = detectTimeOfDay(sc.text, tod); // time only changes when the scene says so
    const lens =
      shot.includes('close') ? `85mm portrait lens, shallow depth of field, ${style.lensFamily}`
      : shot.includes('establishing') || shot === 'wide' ? `24mm wide lens, deep focus, ${style.lensFamily}`
      : `50mm lens, natural depth of field, ${style.lensFamily}`;
    plans.push({
      shot,
      angle: beat === 'action' ? 'slightly low angle' : beat === 'establish' ? 'high angle' : 'eye level',
      move,
      lens,
      lighting: `${style.lighting}, ${tod} light`,
      composition: shot === 'over-the-shoulder' ? 'over-the-shoulder framing, rule of thirds' : 'rule-of-thirds composition with clear subject separation',
      blocking: beat === 'dialogue' ? 'characters face each other, hero frame-left' : 'hero clearly in frame, consistent screen direction left-to-right',
      expression: EXPRESSION_FOR[beat],
      mood: MOOD_FOR[beat],
      grade: style.grade,
      atmosphere: beat === 'establish' || beat === 'resolution' ? 'gentle environmental motion (leaves, light dust, clouds)' : 'subtle background motion',
      timeOfDay: tod,
      motivation,
    });
  });
  return plans;
}

/** Compact prompt fragment (≈260 chars) for a video/still request. */
export function shotPrompt(p: ShotPlan): string {
  return `${p.shot} shot, ${p.angle}, ${p.move} camera, ${p.lens}. ${p.lighting}, ${p.grade}. ${p.composition}; ${p.blocking}. ${p.expression}; ${p.mood} mood; ${p.atmosphere}.`;
}
