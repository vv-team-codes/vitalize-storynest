// Switch and settings for the Superhero animated movie.
// The panel shows "coming soon" until the server has a video key (see README.md).
export const HERO_FILM_CONFIG = {
  /** Show "Make it an animated movie" under a finished Superhero Storybook. */
  enabled: true,
  // Clips come from the site's video service, api/generate-video-openrouter.js
  // (Meta muse-video-2.0, META_API_KEY), through src/engines/videoService.ts.
  // Scene lengths are in json/video-prompts.json (chapters 6 s, title and ending 4 s);
  // the nearest length the video model offers is used.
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
