export interface HeroFilmSpec {
  themeId: string;
  /** Music bed for the whole movie (for a music model or a library pick). */
  music: string;
  /** Background sound for the clips (used when the video model makes sound). */
  ambience: string;
  /** Movement for the three big moments (crisis, climax, resolution). */
  keyMotions: [string, string, string];
}
