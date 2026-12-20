// Shared helpers for the hand-written Superhero Storybook stories.
// "{name}" = the child's name, "{suit}" = the chosen suit description.
import type { PictureOutfit, ThemePicture } from '../heroThemeStories';

/** One picture: outfit, scene, acting (face and body), camera, light. */
export const pic = (outfit: PictureOutfit, scene: string, acting: string, camera: string, light: string): ThemePicture =>
  ({ outfit, scene, acting, camera, light });
