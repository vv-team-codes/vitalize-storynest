export interface HeroPromptBeat {
  title: string;
  /** Inciting Crisis & Arrival / Peak Action & Climax / Heroic Resolution & Aftermath. */
  stage: string;
  scene: string;
  camera: string;
  lighting: string;
  palette: string;
  /** Filter-friendly version used instead of scene/camera/lighting when
   *  the image service refuses the original (approved 19 Dec 2026). */
  safe?: { scene: string; camera?: string; lighting?: string };
}

export interface HeroPromptSpec {
  themeId: string;
  label: string;
  heroTitle: string;
  style: string;
  /** Theme-specific wear on the suit (soot, frost, rain...). */
  suitWear: string;
  negative: string;
  beats: [HeroPromptBeat, HeroPromptBeat, HeroPromptBeat];
  /** Extra guidance for the story writer so pages stay drawable. */
  writerNote?: string;
}
