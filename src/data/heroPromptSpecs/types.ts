export interface HeroPromptBeat {
  title: string;
  /** Inciting Crisis & Arrival / Peak Action & Climax / Heroic Resolution & Aftermath. */
  stage: string;
  scene: string;
  camera: string;
  lighting: string;
  palette: string;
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
}
