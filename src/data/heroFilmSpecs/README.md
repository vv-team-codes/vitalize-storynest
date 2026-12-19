# Superhero animated movie (live; shows "coming soon" until a video key is set)

Same 12 themes and big moments as the Superhero Storybook. The movie is made
from the finished book, so the story, the child's face and the suit are
already approved:

    title clip (cover)  ->  12 chapter clips  ->  ending clip (back cover)

- Each chapter's wide picture is the clip's first frame (the face stays the child's).
- Chapters 6, 10 and 11 (the big moments) use the movement written in `<theme>.ts`
  (`keyMotions`); other chapters get a gentle camera move over that page's scene.
- The narrator reads each chapter's text, cut to fit the clip.
- Clips + narration are joined into one MP4 and saved in My Creations with the book.
- Finished clips are kept, so "Finish the movie" after a failure pays only for the gaps.

Files: `src/engines/heroThemeFilm.ts` (plan + making), `src/components/HeroFilmPanel.tsx`
(button on the book's done screen), `tests/hero-film.test.ts`.

## Video service: fal.ai (OpenAI's Sora video API was shut down in 2026)

`api/generate-video-fal.js` talks to fal.ai, so one key covers several video
models. Pick the model with `FAL_VIDEO_MODEL` (no code change):

| FAL_VIDEO_MODEL      | Model                    | Lengths     | Sound      | Listed price (19 Dec 2026) |
|----------------------|--------------------------|-------------|------------|----------------------------|
| kling-v3-turbo-std   | Kling 3 Turbo Standard   | 3 to 10 s   | yes        | about $0.11 per second     |
| kling-v3-turbo-pro   | Kling 3 Turbo Pro, 1080p | 3 to 10 s   | yes        | about $0.14 per second     |
| veo31-fast           | Google Veo 3.1 Fast      | 4, 6, 8 s   | on or off  | about $0.15/s with sound   |
| veo31-lite           | Google Veo 3.1 Lite      | 4, 6, 8 s   | on or off  | check fal.ai/pricing       |

A movie is 12 chapter clips of 6 s plus two 4 s clips, about 80 seconds,
so roughly $9 (Kling Standard) to $12 (Veo Fast with sound) per movie.

## JSON video prompts

`json/video-prompts.json` is the source for every clip, laid out like the
person's "Corefall" sample:

- `Ref`: style, HERO (the child from the photo in the chosen suit), THREAT and LOCATION (per theme)
- 14 `scenes`, each with `Scene_Setup`, timed `Beats` (`From` / `End`), per-character
  `Action` / `Body` / `Micro` (face) / `VFX`, a `Camera` block (angle in degrees,
  orbit, distance, size, lens, target, movement), `Light` and `Sound`
- `themes`: for each of the 12 themes its THREAT, LOCATION, colour grade, background
  motion, music, sounds and the three big moments (scenes ch06, ch10, ch11) in the same layout
- `Negative`: sent as the negative prompt to models that take one (Veo)

Lengths: chapters 6 s, title and ending 4 s, about 80 s in all. Both work on
Kling 3 Turbo (3 to 10 s) and Veo 3.1 (4, 6 or 8 s). Following the public
image-to-video advice of Runway, Luma, Adobe Firefly and fal.ai: describe the
motion, not the picture; one main movement; camera or big action, not both;
steady faces.

## Go-live checklist (when the video API key is ready)

1. In Vercel > Settings > Environment Variables add ONE of:
   - Kling direct: `KLING_API_KEY`, or the key pair `KLING_ACCESS_KEY` + `KLING_SECRET_KEY`.
     Optional: `KLING_MODEL` (default `kling-v2-1`), `KLING_MODE` (`std` or `pro`),
     `KLING_API_BASE` (default `https://api-singapore.klingai.com`).
   - fal.ai: `FAL_KEY` (optional `FAL_VIDEO_MODEL`, `FAL_VIDEO_RESOLUTION`).
   Redeploy.
2. Check: `GET https://vitalize-storynest.vercel.app/api/generate-video-fal?action=capabilities`
   shows `"ready": true`. The "coming soon" note on the site turns into the Make the movie button.
3. Limits: one movie = 14 clips. `FAL_VIDEO_PER_IP_DAY_LIMIT` (default 30, about 2 movies
   per family a day) and `FAL_VIDEO_GLOBAL_DAY_LIMIT` (default 140, about 10 movies a day)
   apply to both providers. Set a spending cap in the provider's dashboard too.
4. Make one test movie from a finished book and check faces, motion and sound.
