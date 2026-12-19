// Shot templates for the Superhero animated movie (19 Dec 2026).
//
// Written for this project from the public image-to-video prompting advice
// of the big video tools (Runway, Luma, Adobe Firefly, fal.ai guides; read
// 19 Dec 2026, nothing copied):
//  - the picture already shows who and where, so the prompt describes MOTION
//  - one main movement plus at most one small supporting movement
//  - either a strong camera move OR strong action, never both
//  - plain camera words: push-in, pull-back, track, orbit, crane, tilt, static
//  - the same order every time: camera, action, atmosphere, sound
//  - calm, steady faces; motion that suits the picture (close shots move less)
export type ShotRole =
  | 'title' | 'everyday' | 'discovery' | 'powers' | 'trouble' | 'suitUp'
  | 'crisis' | 'struggle' | 'lowPoint' | 'rise' | 'climax' | 'resolution' | 'home' | 'ending';

export interface ShotTemplate {
  role: ShotRole;
  /** The single camera move. */
  camera: string;
  /** What the child does: a small, readable action ({who} = the child). */
  action: string;
  /** How the child should feel, shown in the face. */
  mood: string;
}

export const SHOT_TEMPLATES: Record<ShotRole, ShotTemplate> = {
  title: { role: 'title', camera: 'slow push-in toward the hero', action: '{who} lifts the chin and the cape ripples in the wind', mood: 'proud and brave' },
  everyday: { role: 'everyday', camera: 'gentle sideways track', action: '{who} walks and looks around with a curious smile', mood: 'relaxed and happy' },
  discovery: { role: 'discovery', camera: 'slow push-in on the face', action: '{who} looks down at their glowing hands, eyes widening', mood: 'amazed, a little unsure' },
  powers: { role: 'powers', camera: 'low-angle static shot', action: '{who} tries the new power and a soft glow pulses outward', mood: 'excited and delighted' },
  trouble: { role: 'trouble', camera: 'slow pull-back revealing the danger far away', action: '{who} turns toward the danger, hair moving in the wind', mood: 'worried but focused' },
  suitUp: { role: 'suitUp', camera: 'slow upward crane from boots to face', action: 'light ripples over the suit as {who} stands tall', mood: 'determined' },
  crisis: { role: 'crisis', camera: 'tracking shot beside the hero', action: '{who} flies or runs toward the danger', mood: 'brave and focused' },
  struggle: { role: 'struggle', camera: 'steady handheld follow', action: '{who} pushes forward against the wind, cape snapping', mood: 'straining, refusing to give up' },
  lowPoint: { role: 'lowPoint', camera: 'static close shot, almost still', action: '{who} takes a slow deep breath and looks up', mood: 'tired, then finding courage' },
  rise: { role: 'rise', camera: 'slow orbit around the hero', action: '{who} rises up as the chest light glows brighter', mood: 'hopeful and strong' },
  climax: { role: 'climax', camera: 'dynamic tracking shot', action: '{who} uses the power with both hands', mood: 'fierce and brave' },
  resolution: { role: 'resolution', camera: 'slow pull-back', action: '{who} lowers the hands as the danger fades', mood: 'relieved and proud' },
  home: { role: 'home', camera: 'gentle push-in', action: '{who} smiles and is hugged or cheered by family and friends', mood: 'warm, happy, safe' },
  ending: { role: 'ending', camera: 'slow peaceful pull-back into the sky', action: '{who} waves goodbye as the light turns golden', mood: 'content and happy' },
};

/** Which shot each chapter gets in a 12-chapter book (key pages 6, 10, 11). */
export const CHAPTER_ROLES: ShotRole[] = [
  'everyday', 'discovery', 'powers', 'trouble', 'suitUp', 'crisis',
  'struggle', 'lowPoint', 'rise', 'climax', 'resolution', 'home',
];

/** Sent to models that take a negative prompt (Veo). */
export const FILM_NEGATIVE = 'morphing or changing face, different child, extra fingers, distorted hands, flicker, warping, sudden cuts, text, subtitles, watermark, logo, blood, injury, weapons, scary, horror';
