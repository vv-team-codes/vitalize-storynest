// Switch and settings for the Superhero animated movie.
// OFF until the video API key is set up (see README.md in this folder).
export const HERO_FILM_CONFIG = {
  /** Show "Make it an animated movie" on the Superhero Storybook page. */
  enabled: false,
  /** Seconds per chapter clip; the service's longest supported length is used if this is not offered. */
  clipSec: 8,
  /** Seconds for the title (cover) and ending (back cover) clips. */
  cardSec: 5,
  aspectRatio: '16:9' as const,
  quality: '720p' as const,
  /** Narrator voice for /api/narrate. */
  voice: 'narrator',
  /** Clips made at the same time (the video service also rate-limits). */
  concurrency: 2,
};
