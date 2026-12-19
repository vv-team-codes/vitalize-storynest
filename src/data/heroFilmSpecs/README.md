# Superhero animated movie (prepared, switched OFF)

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

## Prompt templates

`shots.ts` holds one shot template per story role (everyday, discovery,
powers, trouble, suit up, crisis, struggle, low point, rise, climax,
resolution, home, plus title and ending). Every clip prompt has the same
order: camera, action, expression, atmosphere, sound, then the face and
suit lock. The big moments (chapters 6, 10, 11) use the theme's own
`keyMotions`. This follows the public image-to-video advice of Runway,
Luma, Adobe Firefly and fal.ai: describe the motion, not the picture; one
main movement; camera OR big action, not both; steady faces.

## Go-live checklist (when the video API key is ready)

1. In Vercel > Settings > Environment Variables add `FAL_KEY` (and optionally
   `FAL_VIDEO_MODEL`, `FAL_VIDEO_RESOLUTION`). Redeploy.
   Check: `GET /api/generate-video-fal?action=capabilities` shows `"ready": true`.
2. Limits: one movie = 14 clips. `FAL_VIDEO_PER_IP_DAY_LIMIT` (default 30, about
   2 movies per family a day) and `FAL_VIDEO_GLOBAL_DAY_LIMIT` (default 140, about
   10 movies a day). Set a spending cap in the fal.ai dashboard too.
3. Make one test movie from a finished book and check faces, motion and sound.
4. Set `enabled: true` in `config.ts`, build and push.
