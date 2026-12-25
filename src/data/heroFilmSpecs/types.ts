// Types for json/video-prompts.json, laid out like the person's "Corefall"
// sample: Ref, Scene_Setup, timed Beats (From/End), per-character
// Action/Body/Micro/VFX, Camera, Sound, Negative.
export type ShotRole =
  | 'title' | 'everyday' | 'discovery' | 'powers' | 'trouble' | 'suitUp'
  | 'crisis' | 'struggle' | 'lowPoint' | 'rise' | 'climax' | 'resolution' | 'home' | 'ending';

export interface FilmCamera {
  /** + = camera below looking up, - = above looking down, 0 = eye level. */
  angle_deg: number;
  angle_note: string;
  orbit_deg: number;
  distance_m: number;
  size: string;
  lens: string;
  target: string;
  movement: string;
}

export interface FilmEntityBeat {
  Action: string;
  Body?: string;
  Micro?: string;
  VFX?: string;
}

export interface FilmBeat {
  t: string;
  From?: string;
  End?: string;
  HERO: FilmEntityBeat;
  THREAT?: FilmEntityBeat;
}

export interface FilmShotBlock {
  Scene_Setup: string;
  Beats: FilmBeat[];
  Camera: FilmCamera;
  Light: string;
  Sound: { music?: string; sfx?: string };
}

export interface FilmSceneSpec extends Partial<FilmShotBlock> {
  id: string;
  role: ShotRole;
  /** Book picture used as the first frame. */
  frame: string;
  durationSec: number;
  /** 0/1/2 = this scene takes the theme's key moment (crisis, climax, resolution). */
  key: number | null;
  transition_in: string;
  Uses?: string;
  Sound: { music?: string; sfx?: string };
}

export interface FilmThemeSpec {
  Ref: { THREAT: string; LOCATION: string; color_grade: string };
  ambient_motion: string;
  music: string;
  sfx: string;
  key_moments: [FilmShotBlock, FilmShotBlock, FilmShotBlock];
}

export interface FilmPromptSpecs {
  Ref: { style: string; cartoon_style: string; HERO: string; THREAT: string; LOCATION: string; frame_rate: string; aspect_ratio: string; resolution: string };
  total_length_sec: number;
  identity_lock: string;
  motion_rules: string[];
  /** Asks the video model for its best work; sent with every clip. */
  quality: string;
  safety: string;
  audio: string;
  Negative: string;
  scenes: FilmSceneSpec[];
  themes: Record<string, FilmThemeSpec>;
}
