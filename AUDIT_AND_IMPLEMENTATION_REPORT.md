# Vitalize StoryNest — Cinematic Pipeline Audit & Implementation Report

Date: 11 Dec 2026 · Base commit: `e228237`

## 1. Architecture found

| Layer | What it is |
|---|---|
| Frontend | React 18 + Vite + TS SPA (`src/`). Root `index.html` + `/assets` are the **pre-built output** served by GitHub Pages; there was no source entry html. |
| Film UI | `src/pages/AnimationStudioPage.tsx` (two flows: photo film, text film). |
| Backend | Vercel serverless functions in `api/` (CommonJS). Keys only in env vars. |
| Video | `api/generate-video-openrouter.js` → OpenRouter `tbc/mischief-1`: 3/5 s clips, 720p, **first frame only, no audio**. (`generate-video-eleven.js` = Veo 3.1 via ElevenLabs, not wired to the UI.) |
| Stills | `api/generate-image-openrouter.js` → reference-capable models (Gemini 3.1 Flash Image, GPT-image) with `input_references`. |
| Voice | `api/narrate.js` → ElevenLabs `eleven_flash_v2_5`, 4 English role voices. |
| Join | `src/engines/videoJoin.ts` — canvas + MediaRecorder in the browser. |
| Storage | localStorage projects + IndexedDB clip resume (`clipResume.ts`). No server DB. |

## 2. Root causes

**Captions with spelling mistakes** — There was *no caption renderer at all*. Clip prompts contained the dialogue in quotes (`saying exactly: "…"`), but the video model has no audio, so it drew the quoted words as garbled on-screen lettering. Those were the "misspelt captions".

**Unclear dialogue** — (a) every scene used one fixed voice (`'max'`) whatever the character; (b) lines were cut to the first sentence / 13 words; (c) the join loop ended each clip at `clipSec + 0.4 s`, so longer lines were **cut mid-word**; (d) no loudness normalisation and no ducking; voice and clip audio were mixed at fixed gains.

**Face drift** — The server identity lock was hard-coded to *"the same boy"* for every film (wrong for girls and adults). Identity was free text repeated differently in several places, and there was no structured profile, so multi-character films could not be separated.

**No scene continuity** — To stop face drift, the photo flow drew **every clip from a brand-new still**. That fixed identity, but each clip then started with a new background, position and lighting, so the film looked like unrelated shots. The text flow chained last frames, but dropped continuity silently when frame extraction failed (CORS), and nothing tracked position, action, location or time of day.

**"Slideshow" look** — Every scene had the same generic "cinematic" line: no shot plan, no motivated camera movement, no consistent grade, and hard cuts between clips.

**Render issues** — The old join was clocked by `requestAnimationFrame` and per-element clocks, which drift apart (A/V desync) and stall in background tabs. It used hard cuts only and had no caption or title layer.

**No quality gate** — A film was marked complete as soon as the join finished.

**Other findings** — Rate-limit counters are in memory only (they reset on cold start). There was no test suite. A production build from source was impossible because there was no source `index.html`. `fetchRemoteStory` was hard-coded to English.

## 3. What was implemented

New engine: `src/engines/film/`

| Module | Purpose |
|---|---|
| `characterProfile.ts` | **Character Identity Profile** (name, gender, age, skin, hair, outfit, voice, reference photo + hash) and **Character Continuity Lock**. The lock uses the correct gender and only includes characters present in the scene, so traits do not mix between characters. |
| `cinematicDirector.ts` | **Cinematic Director**: every scene gets a shot type, angle, motivated move, lens/DoF, lighting, composition, blocking, expression, mood, grade and atmosphere. The film opens on an establishing shot, never repeats a shot size back-to-back, and keeps time of day continuous. Five film styles: picked from the story or chosen by the user. |
| `continuityLedger.ts` | **Continuity Ledger** per scene: end frame, start frame and its source, position, appearance, environment, action, camera, lighting, time of day, unresolved dialogue. Produces the "continues directly from…" directive. |
| `promptAssembler.ts` | Priority-based prompt assembly within the 1200-char limit. **Strips all dialogue from video prompts** and always adds a no-on-screen-text rule. |
| `captions.ts` | Caption engine (see §4). |
| `timeline.ts` | Speech-fitted edit: picture slowed (≥0.75×, never frozen) so lines are never cut; 0.35 s dissolves (no black gaps); lines never overlap; music ducking points; RMS normalisation with peak limit; silence detection. |
| `storyText.ts` | **Cinematic story text**, a system separate from captions: opening title, location cards. Own timing, placement and typography; never paragraphs. |
| `filmRenderer.ts` | New renderer: AudioContext master clock, sample-accurate voice scheduling, compressor on the voice bus, ducked music bus, cover-fit (consistent aspect), dissolves, two independent text layers, constant 24 fps, QC frame sampling. Supports 16:9 / 9:16 / 1:1. |
| `qualityChecker.ts` | Frame metrics (luma, frame diff, colour histogram) and report builder. Skipped checks are excluded from scores and never shown as passed. |
| `speechService.ts` | TTS with alignment, transcription, audio decode. |
| `filmPipeline.ts` | Orchestrator; see the flow below. |

**Per-scene flow:** shot plan → voice line (with alignment) → first frame → clip → end frame → ledger.

The first frame is a still from the reference image model, built from the **original photo plus the previous clip's real end frame**. Identity is re-anchored to the photo on every clip, so drift cannot compound, while the composition continues from the previous shot. If the still fails, the end frame itself is used.

The clip is requested with the profile lock, a fixed seed and the shot plan, plus a continuity directive; it never includes dialogue. Finished clips and voice lines are persisted immediately, so a retry never pays twice.

**Targeted scene regeneration:** `handleRealVideo([i])` redoes scene *i* only and reuses everything else.

**APIs**

- `api/generate-video-openrouter.js`:
  - gender-neutral lock, plus an optional sanitized `character_lock` from the profile
  - no-text suffix
  - one retry on 5xx or network failure
  - env-configurable model and capabilities (`VIDEO_MODEL_ID`, `VIDEO_MODEL_HAS_AUDIO`, `VIDEO_DURATIONS`, `VIDEO_FRAME_TYPES`, limits)
  - `last_frame` is sent only if configured as supported
  - `GET ?action=capabilities` (no provider name exposed)
- `api/narrate.js`:
  - `with_timestamps` mode (ElevenLabs `/with-timestamps` → audio + character alignment)
  - `language` (`en`/`ta`, sent as `language_code` on v2.5 models)
  - Tamil voices `ta_male` / `ta_female`
  - `previous_text` / `next_text` for prosody continuity
  - clarity-tuned voice settings
  - retry, env-configurable model and limits
- `api/transcribe.js` (new): ElevenLabs Speech-to-Text `scribe_v1` with word timestamps, used for caption verification.

**Frontend**

- `src/components/film/FilmStudioPanel.tsx`: identity-lock status, cinematic style selector, language selector (English/Tamil), caption / speaker / title / verification toggles, scene-by-scene storyboard (shot plan, live state, continuity source, **Redo scene**), quality report with per-scene **Fix**, caption preview with `.srt` download.
- The story brain now receives the selected language.
- Noto Sans, Noto Sans Tamil and Cinzel fonts were added.

## 4. Caption pipeline (as required)

1. Text = the **approved script line**. A caption can never show anything else.
2. Timing = from the **generated audio**:
   - First choice: the TTS service's character alignment (forced alignment of the exact text).
   - Otherwise: speech recognition word timestamps, mapped onto the script words by edit-distance alignment.
   - Last resort: a proportional estimate, flagged `review`.
3. Recognition of the generated audio is compared with the script (WER per line). A line with WER above 25 % is flagged.
4. Cue segmentation:
   - silence of more than 0.35 s ends a cue, so nothing is on screen during silence
   - at most 2 balanced lines, 42 graphemes per line for English and 34 for Tamil
   - grapheme-aware counting for Tamil
   - reading-speed check, maximum 6 s per cue, short tail hold that never runs into the next cue
5. Validation before render: the text must equal the script, with no overlaps, no cue starting outside its speech, and no estimated timing. Any failure sets `needsReview`, and the QC report shows it.

## 5. Tests and verification performed

- `npm test`: **40 unit/integration tests pass**. They cover captions (alignment, silence gaps, spelling validation, ASR alignment, WER, Tamil graphemes, SRT/VTT), the director, the ledger (the walk → door → open-door example), prompt assembly (no dialogue leaks, length limit), profiles (gender, Tamil voice, no identity mixing), the timeline, audio analysis, QC, story text and line fitting, and all three API handlers with mocked upstreams (lock text, retry, capabilities, Tamil plus timestamps, STT parsing).
- `npm run build:verify`: TypeScript strict typecheck plus a Vite production build **succeed**.
- `npm run test:e2e`: real headless Chrome renders a 3-scene film from fixture clips (a man walks to a door, reaches it, opens it) with voice lines and alignment, in 16:9 English and 9:16 Tamil. Verified:
  - output ≈24 fps, 14.6 s
  - the audio energy timeline matches the planned voice windows (0.3–4.0, 5.0–9.3, 9.65–13.7 s)
  - captions match the script and are absent during silences
  - dissolves with no black frames
  - title and location cards in their own zones
  - Tamil glyphs render correctly
  - QC flagged real freezes in the 9:16 crop, where the subject was outside the centre crop. That is correct detection, and it shows why clips must be generated at the target ratio, which the pipeline does.

## 6. Not done / external limitations (honest)

- **No live generation was run.** There are no provider keys in this environment, so real Veo/OpenRouter/ElevenLabs calls were not exercised end-to-end. Request shapes follow the providers' documented APIs and are covered by mocked tests. Run one real film after deploying.
- **Face identity check is skipped.** It needs a face-embedding model that isn't in the build. Identity is enforced by sending the reference photo for every scene. The QC report shows a colour/outfit *proxy*, labelled as a proxy.
- **Current video model limits** (`tbc/mischief-1`): first frame only, no audio, no lip-sync, maximum 5 s per clip. True lip-sync and native continuation need a model with audio and/or `last_frame` support. Switch it via env (`VIDEO_MODEL_ID`, `VIDEO_MODEL_HAS_AUDIO=true`, `VIDEO_DURATIONS`, `VIDEO_FRAME_TYPES`) after confirming its capabilities at `GET https://openrouter.ai/api/v1/videos/models`.
- **Rendering stays in the browser** (MediaRecorder) because the deployment has no long-running server for FFmpeg:
  - The tab must stay in the foreground.
  - Container and codec depend on the browser: Chrome/Edge/Safari usually give H.264 MP4, while Firefox and some headless builds give WebM or VP9.
  - Server-side FFmpeg rendering would need a worker host (for example Cloud Run).
- **Tamil voices** (`OP382u5y4MvFmE1mReFV`, `OUBMjq0LvBjb07bhwD3H`) must be added to the ElevenLabs account library. Otherwise set `NARRATE_VOICE_TA_MALE` / `NARRATE_VOICE_TA_FEMALE`.
- **In-memory rate limits** are unchanged; use KV or Redis for strict accounting.
- **`src/engines/videoJoin.ts`** is kept but is no longer used by the Animation Studio.
- **Deploying** needs a rebuild of the root `index.html` and `/assets` (see `vite.verify.config.ts`). Pushing source alone does not change the live GitHub Pages site.
