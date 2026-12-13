# Environment variables (Vercel → Settings → Environment Variables)

Redeploy after any change. Never put keys in client code.

## Required
| Variable | Used by | Notes |
|---|---|---|
| `OPENROUTER_API_KEY` | `api/generate-video-openrouter.js`, `api/generate-image-openrouter.js` | Video clips + reference stills |
| `ELEVENLABS_API_KEY` | `api/narrate.js`, `api/transcribe.js` | Voices (with timestamps) + caption verification |

## ChatGPT API (career storybooks)
| Variable | Default | Meaning |
|---|---|---|
| `OPENAI_API_KEY` | — | Required for career storybooks to be written and pictured by the ChatGPT API. Without it the book falls back to the other writers / OpenRouter pictures. |
| `OPENAI_STORY_MODEL` | `gpt-6-luna` | Story writer model (`api/generate-story-groq.js`) |
| `OPENAI_IMAGE_MODEL` | `gpt-image-2.6-flare` | Picture model, photo as reference (`api/generate-image-openrouter.js`) |
| `OPENAI_IMAGE_QUALITY` | `medium` | `low` / `medium` / `high` (higher = better likeness, higher cost) |

## Video model (optional — defaults = current model)
| Variable | Default | Meaning |
|---|---|---|
| `VIDEO_MODEL_ID` | `tbc/mischief-1` | OpenRouter video model id |
| `VIDEO_MODEL_HAS_AUDIO` | `false` | `true` only if the model generates sound |
| `VIDEO_DURATIONS` | `3,5` | Allowed clip seconds, comma-separated |
| `VIDEO_FRAME_TYPES` | `first_frame` | Add `last_frame` only if the model supports it |
| `VIDEO_RESOLUTION` | `720p` | |
| `VIDEO_GLOBAL_DAY_LIMIT` / `VIDEO_PER_IP_DAY_LIMIT` | `80` / `24` | Cost guards |

Check real capabilities at `GET https://openrouter.ai/api/v1/videos/models` before changing.

## Narration (optional)
| Variable | Default | Meaning |
|---|---|---|
| `NARRATE_MODEL_ID` | `eleven_flash_v2_5` | `eleven_multilingual_v2` = higher quality (no `language_code`) |
| `NARRATE_VOICE_TA_MALE` / `NARRATE_VOICE_TA_FEMALE` | Ashwin / Vanishree ids | Tamil voices in your library |
| `NARRATE_MONTHLY_CHAR_LIMIT` / `NARRATE_PER_IP_DAY_CHARS` | `18000` / `4000` | Raise with your plan |

## Caption verification (optional)
| Variable | Default |
|---|---|
| `TRANSCRIBE_MODEL_ID` | `scribe_v1` |
| `TRANSCRIBE_DAY_LIMIT` / `TRANSCRIBE_PER_IP_DAY_LIMIT` | `200` / `40` |

## Frontend (build time)
| Variable | Meaning |
|---|---|
| `VITE_API_BASE` | API origin; default `https://vitalize-storynest.vercel.app` (use a local `vercel dev` URL for development) |
