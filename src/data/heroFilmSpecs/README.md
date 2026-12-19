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

## Go-live checklist (when the video API key is ready)

1. In Vercel > Settings > Environment Variables set the key the video service reads
   (`OPENROUTER_API_KEY` in `api/generate-video-openrouter.js`), and pick the model:
   `VIDEO_MODEL_ID`, `VIDEO_DURATIONS` (e.g. `4,6,8`), `VIDEO_MODEL_HAS_AUDIO`,
   `VIDEO_RESOLUTION`. Redeploy.
2. Raise the limits for movies: one movie = 14 clips. `VIDEO_PER_IP_DAY_LIMIT`
   (default 24) and `VIDEO_GLOBAL_DAY_LIMIT` (default 80, about 5 movies a day).
3. Make one test movie from a finished book and check faces, motion and sound.
4. Set `enabled: true` in `config.ts`, build and push.
