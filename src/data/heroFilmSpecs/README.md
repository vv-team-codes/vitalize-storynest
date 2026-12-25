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

## Video service: Muse Video 2 (since 25 Dec 2026)

Clips come from `api/generate-video-openrouter.js` (the same service as Animation
Studio) and storybook pictures from `api/generate-image-openrouter.js`. `api/_muse.js`
decides who runs Muse: fal.ai when `FAL_KEY` is set or when `META_API_KEY` holds
anything but one of Meta's own keys (those start with `LLM`), otherwise Meta directly. The two kinds of key are not
interchangeable. `MUSE_PROVIDER=fal` or `meta` forces the choice.

Facts checked on 25 Dec 2026 (fal.ai model pages, dev.meta.ai/docs/muse-video):

- Video $0.08 per second on both, 4 to 30 s per clip, 720p at 24 fps with sound (the only quality level).
- Pictures $0.01 each on fal, no quality setting; we ask for about 2.4 megapixels.
- A clip usually takes 1 to 4 minutes with no real progress figure, so the percentage on
  the site is an estimate that keeps moving (`estimateClipPercent`).
- fal is told to keep no copy of the request and to delete finished files after a day.

## Superhero Movie page (format of the person's sample video)

`src/engines/storyMovie.ts`: upright 9:16, about 90 to 100 seconds, a title picture and seven
scenes of 8 to 15 s with two camera views each. The narrator speaks first; the
characters then speak inside the clip (Muse makes the voices and lips). The site adds
captions, the painted title and "The End". Video costs about $7 to $8 a movie, plus 8
pictures and the narrator. "Kingdom of Talking Animals" (`src/data/kingdomStory.ts`)
keeps the child in their own clothes; the superhero themes use seven of their chapters.
A movie made from a finished Superhero Storybook still uses `planThemeFilm` (16:9, below).
`api/generate-video-fal.js` (Kling) is not used by the site.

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
