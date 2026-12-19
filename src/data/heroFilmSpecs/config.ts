// Switch and settings for the Superhero animated movie.
// OFF until the video API key is set up (see README.md in this folder).
export const HERO_FILM_CONFIG = {
  /** Show "Make it an animated movie" on the Superhero Storybook page. */
  enabled: false,
  /** Video service on our server: api/generate-video-fal.js (fal.ai, model picked by FAL_VIDEO_MODEL). */
  servicePath: '/api/generate-video-fal',
  /** Seconds per chapter clip (the nearest length the model offers is used). */
  clipSec: 6,
  /** Seconds for the title (cover) and ending (back cover) clips. */
  cardSec: 4,
  /** Ask models that make sound for music and background sound (never speech). */
  withSound: true,
  /** Clip sound under the narrator (0 to 1). */
  clipVolume: 0.35,
  aspectRatio: '16:9' as const,
  quality: '720p' as const,
  /** Narrator voice for /api/narrate. */
  voice: 'narrator',
  /** Clips made at the same time (the video service also rate-limits). */
  concurrency: 2,
};
