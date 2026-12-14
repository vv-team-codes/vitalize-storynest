# Environment variables (Vercel → Settings → Environment Variables)

Redeploy after any change. Never put keys in client code.

## Required
| Variable | Used by | Notes |
|---|---|---|
| `OPENROUTER_API_KEY` | `api/generate-video-openrouter.js`, `api/generate-image-openrouter.js` | Video clips + reference stills |
| `ELEVENLABS_API_KEY` | `api/narrate.js`, `api/transcribe.js` | Voices (with timestamps) + caption verification |

## Career storybooks (ChatGPT via OpenRouter)
Career books (Doctor, Police Officer, Armed Forces, Teacher, Fashion Designer) use `OPENROUTER_API_KEY` (already required above): the story is written by a ChatGPT model on OpenRouter, pictures by the OpenRouter reference-image models.
| Variable | Default | Meaning |
|---|---|---|
| `OPENROUTER_STORY_MODEL` | `openai/gpt-6.1-sol` | First story writer (`api/generate-story-groq.js`) |
| `OPENAI_API_KEY` | — | Optional direct OpenAI key; used only as a later fallback when set |
| `OPENAI_STORY_MODEL` / `OPENAI_IMAGE_MODEL` / `OPENAI_IMAGE_QUALITY` | `gpt-6-luna` / `gpt-image-2.6-flare` / `medium` | Only with `OPENAI_API_KEY` |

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
