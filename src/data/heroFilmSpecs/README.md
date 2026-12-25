# Superhero animated movie (live; on Meta Muse Video 2)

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

## Video service: Meta Muse Video 2 (since 25 Dec 2026)

Clips come from `api/generate-video-openrouter.js` (the same service as Animation
Studio), model `muse-video-2.0`, key `META_API_KEY` in Vercel. Meta's facts
(dev.meta.ai/docs/muse-video and pricing page, checked 25 Dec 2026):

- $0.08 per second of video, 4 to 30 s per clip, 720p at 24 fps with sound (the only quality level).
- A clip usually takes 1 to 4 minutes. Meta reports progress 0 until it is done, so the
  percentage on the site is an estimate that keeps moving (`estimateClipPercent`).
- Prompts work best written like a shot: action, camera, look, sound. Pictures are named
  `@Image1` (first frame) and `@Image2` (the cover, as a face and suit reference).

A movie is about 80 seconds, so about $6.40 of video, plus 14 pictures and the narrator.

The Superhero Movie page is cartoon in both pictures and clips (`look: 'cartoon'`).
A movie made from a finished Superhero Storybook keeps that book's own look.
`api/generate-video-fal.js` (Kling, fal.ai) is still in the repo but the site no longer uses it.

## JSON video prompts

`json/video-prompts.json` is the source for every clip, laid out like the
person's "Corefall" sample:

- `Ref`: style, HERO (the child from the photo in the chosen suit), THREAT and LOCATION (per theme)
- 14 `scenes`, each with `Scene_Setup`, timed `Beats` (`From` / `End`), per-character
  `Action` / `Body` / `Micro` (face) / `VFX`, a `Camera` block (angle in degrees,
  orbit, distance, size, lens, target, movement), `Light` and `Sound`
- `themes`: for each of the 12 themes its THREAT, LOCATION, colour grade, background
  motion, music, sounds and the three big moments (scenes ch06, ch10, ch11) in the same layout
- `Ref.cartoon_style`: the look used for cartoon movies; `quality`: asks Muse for its best work, sent with every clip
- `Negative`: kept for models that take a negative prompt; Muse does not

Lengths: chapters 6 s, title and ending 4 s, about 80 s in all. Following the public
image-to-video advice of Runway, Luma, Adobe Firefly and fal.ai: describe the
motion, not the picture; one main movement; camera or big action, not both;
steady faces.

## Checks

1. `GET https://vitalize-storynest.vercel.app/api/generate-video-openrouter?action=capabilities`
   shows `"ready": true`. It is false when Meta refuses the key, and the page then says "coming soon".
2. Limits: one movie = 14 clips; the service allows 24 clips per family per day and 80 a day
   in all, shared with Animation Studio (`VIDEO_PER_IP_DAY_LIMIT`, `VIDEO_GLOBAL_DAY_LIMIT`).
3. Make one test movie and check faces, motion and sound.
