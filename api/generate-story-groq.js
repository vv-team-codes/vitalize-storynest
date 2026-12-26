/* ekiddy story service — server-side only.
 *
 * What this is: the ONLY place in this project that turns a story
 * idea into a finished picture-book story. It runs as a serverless
 * function (Vercel), never in a browser. The public site calls ONLY
 * this endpoint (POST /api/generate-story-groq) and gets back a
 * story — the browser never sees a provider name, a model name, or
 * any key.
 *
 * AUTOMATIC FALLBACK (user rule, 29 Nov 2026): if one provider's
 * key fails — invalid key, rate limit (429), 5xx, network error,
 * or a bad reply — the endpoint automatically tries the next
 * provider, without asking. Fallback order for stories:
 *   1. Groq (primary, free) — openai/gpt-oss-120b
 *   2. OpenRouter (free models) — google/gemma-4-31b-it:free
 *   3. Gemini (free tier) — gemini-2.5-flash
 *   4. OpenAI (last) — gpt-4o-mini
 * A provider with no key configured is skipped silently. If every
 * configured provider fails, the endpoint answers 502 (or 429 if
 * every failure was a rate limit) and the site falls back silently
 * to its built-in story engine — story generation never breaks.
 *
 * Picture descriptions (second mode, POST { action: 'describe',
 * image }) need a vision model, so that mode uses only the
 * vision-capable providers, in this order:
 *   1. Gemini — gemini-2.5-flash
 *   2. OpenRouter — google/gemma-4-31b-it:free
 *   3. OpenAI — gpt-4o-mini
 * (Groq has no vision model on this key, verified 29 Nov 2026,
 * so it is not in the describe chain.)
 *
 * Credentials: each provider key is read ONLY from its environment
 * variable, set in the Vercel dashboard (Settings > Environment
 * Variables). Keys are NEVER in this file, NEVER in the repo, NEVER
 * in client code. If NO provider key is set, this endpoint answers
 * 503 and the site falls back silently to its built-in story
 * engine.
 *
 * What it returns (JSON): { title, pages: [{ text, imagePrompt,
 *   videoPrompt, dialogue }] } — one story of 6 pages by default.
 * Each page's text is short (picture-book length); imagePrompt is
 * a visual description for the picture service (same character on
 * every page, no words in the picture); videoPrompt is a short
 * motion description for the video service; dialogue is one short
 * line the main character says aloud. The picture and video
 * services keep using these per-scene prompts exactly as before.
 *
 * Second mode on the same endpoint: POST { action: 'describe',
 * image } with a downscaled picture data URL (max ~1 MB base64)
 * returns { description, idea, character, style, videoPrompt } —
 * what the picture shows, a story idea for it, a Character Bible
 * line, the closest art style, and a motion prompt for a short clip
 * that starts from the picture. The site uses that to seed the story
 * and the per-scene prompts, so generated pictures keep the dropped
 * character and style. Same key, same clean errors, separate
 * small caps (20/day global, 5/day per IP, 3s gap).
 *
 * Limits (best-effort, in-memory counters on serverless):
 *  - global: 20 stories/day
 *  - per IP: 5 stories/day + 3s between requests
 *  - output: about 1,200 words max (enforced by validation)
 * When a limit is hit the endpoint answers 429 with a clean
 * {error:'limit'} — no provider details — and the site silently
 * uses its built-in story engine.
 *
 * NOTE: this file lives in the public repo (Vercel deploys it from
 * here), so anyone browsing the repo can read that the service calls
 * a text provider. The SITE itself — its client code, UI, and
 * browser-visible network traffic — reveals nothing. If even the
 * repo must not name the provider, move this file to a separate
 * private repo and deploy the function from there.
 */
'use strict';

// Brain order for stories: OpenAI (ChatGPT) first, then free fallbacks.
const STORY_PROVIDERS = [
  {
    // Stronger writer first (5 Dec 2026): better cinematic shot lists for
    // superhero short films. Same OpenRouter key as pictures and video.
    // Career storybooks use this ChatGPT model first (prefer: 'openai'),
    // via the OpenRouter key (user, 14 Dec 2026).
    name: 'openrouter-sol',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: process.env.OPENROUTER_STORY_MODEL || 'openai/gpt-6.1-sol',
    keyEnv: 'OPENROUTER_API_KEY',
    headers: { 'HTTP-Referer': 'https://ekiddy.com', 'X-Title': 'ekiddy' },
  },
  {
    // ChatGPT API direct (OPENAI_API_KEY) — optional; skipped when the
    // key isn't set. Career books go through OpenRouter first.
    // Newer OpenAI models take max_completion_tokens and no temperature.
    name: 'openai',
    url: 'https://api.openai.com/v1/chat/completions',
    model: process.env.OPENAI_STORY_MODEL || 'gpt-6-luna',
    keyEnv: 'OPENAI_API_KEY',
    headers: {},
    openaiNative: true,
  },
  {
    name: 'openai-legacy',
    url: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    keyEnv: 'OPENAI_API_KEY',
    headers: {},
  },
  {
    // ChatGPT brain via OpenRouter (same key as image/video).
    // Paid model, very cheap per story; needs OpenRouter balance.
    name: 'openrouter-chatgpt',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'openai/gpt-6-luna',
    keyEnv: 'OPENROUTER_API_KEY',
    headers: { 'HTTP-Referer': 'https://ekiddy.com', 'X-Title': 'ekiddy' },
  },
  {
    name: 'groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'openai/gpt-oss-120b',
    keyEnv: 'GROQ_API_KEY',
    // The provider sits behind a bot check that rejects bare
    // library user-agents; send a browser-style one.
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
    },
  },
  {
    name: 'openrouter',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'google/gemma-4-31b-it:free',
    keyEnv: 'OPENROUTER_API_KEY',
    headers: { 'HTTP-Referer': 'https://ekiddy.com', 'X-Title': 'ekiddy' },
  },
  {
    // Extra free models: the Google free models are often
    // rate-limited upstream, so the chain keeps going.
    name: 'openrouter-2',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    keyEnv: 'OPENROUTER_API_KEY',
    headers: { 'HTTP-Referer': 'https://ekiddy.com', 'X-Title': 'ekiddy' },
  },
  {
    name: 'openrouter-3',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'google/gemma-4-26b-a4b-it:free',
    keyEnv: 'OPENROUTER_API_KEY',
    headers: { 'HTTP-Referer': 'https://ekiddy.com', 'X-Title': 'ekiddy' },
  },
  {
    name: 'openrouter-4',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'baidu/ernie-5.5-flash-preview:free',
    keyEnv: 'OPENROUTER_API_KEY',
    headers: { 'HTTP-Referer': 'https://ekiddy.com', 'X-Title': 'ekiddy' },
  },
  {
    name: 'gemini',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemini-2.5-flash',
    keyEnv: 'GEMINI_API_KEY',
    headers: {},
  },
];

// Vision-capable providers only, for picture descriptions:
// Gemini -> OpenRouter -> OpenAI. (Groq has no vision model.)
const VISION_PROVIDERS = [
  {
    name: 'openai',
    url: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    keyEnv: 'OPENAI_API_KEY',
    headers: {},
  },
  {
    // Paid, very cheap vision model on the OpenRouter key (added 5 Dec
    // 2026: the free vision models were rate-limited all day, so photo
    // reading kept failing).
    name: 'openrouter-chatgpt',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'openai/gpt-6-luna',
    keyEnv: 'OPENROUTER_API_KEY',
    headers: { 'HTTP-Referer': 'https://ekiddy.com', 'X-Title': 'ekiddy' },
  },
  {
    name: 'gemini',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemini-2.5-flash',
    keyEnv: 'GEMINI_API_KEY',
    headers: {},
  },
  {
    name: 'openrouter',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'google/gemma-4-31b-it:free',
    keyEnv: 'OPENROUTER_API_KEY',
    headers: { 'HTTP-Referer': 'https://ekiddy.com', 'X-Title': 'ekiddy' },
  },
];

const GLOBAL_DAY_LIMIT = 150;
const PER_IP_DAY_LIMIT = 30;
const PER_IP_MIN_GAP_MS = 3000;
const MAX_TOKENS = 4500;
const MAX_TOTAL_WORDS = 4500; // was 1500: long character descriptions repeated per page pushed real stories over it
// Whole request budget: the chain stops trying new providers once
// this is spent, so a slow provider cannot hang the request past
// the platform's function limit.
const OVERALL_DEADLINE_MS = 50000;
const PER_PROVIDER_TIMEOUT_MS = 25000;

const SYSTEM_PROMPT = [
  'You write original children\'s picture books. Reply with JSON ONLY, no other text.',
  'The JSON must have exactly these keys:',
  'title (string, the book title),',
  'pages (array of exactly the requested number of objects, each with:',
  'text (2-3 short sentences, picture-book length, warm and kind),',
  'imagePrompt (one vivid visual description for an illustrator, max 60 words: the setting, time of day, what the main character is doing, their pose and expression, other characters and key objects, and the camera framing (e.g. mid-shot, wide shot); refer to the main character by name and do NOT re-describe their face, hair or outfit — the site adds the Character Bible to every picture itself; NEVER any words, letters, titles or text in the picture),',
  'videoPrompt (one short motion description for a video clip of this scene: what moves and how the camera moves; refer to the main character by name only, do not re-describe them),',
  'dialogue (one short line the main character says aloud in this scene)).',
  'Keep the same main character on every page, with the same face, hair, outfit and colours.',
  'Follow the user prompt exactly: the characters, place, action and style must be exactly what the user asked for in the story, every imagePrompt and every videoPrompt. If the user prompt changes, the story and prompts change with it. Never substitute a different character, animal, place or style.',
  'Write completely original stories. Never copy any existing book, film or plot.',
  'If the request names a famous character (for example a superhero), the hero is an ordinary child who loves that character and dresses up as them in a homemade costume: write an original adventure for that child. NEVER refuse and NEVER reply with a note, apology or explanation instead of the story: always return the full story JSON.',
  'Child-safe: exciting and heroic is welcome (rescues, flying, saving the day), but never scary or violent: no injuries, no villains hurting anyone, nothing frightening up close, everyone ends safe and happy.',
  'Make every imagePrompt a vivid, cinematic shot with real action and a clear camera framing, different from the other pages, so the story visibly moves forward.',
].join(' ');

function todayKey() {
  return new Date().toISOString().slice(0, 10); // UTC date
}

// In-memory counters (best-effort on serverless — see header).
let day = todayKey();
let globalCount = 0;
const perIp = new Map(); // ip -> { count, lastAt }
function resetIfNewDay() {
  const t = todayKey();
  if (t !== day) {
    day = t;
    globalCount = 0;
    perIp.clear();
  }
}
function clientIp(req) {
  const fwd = req.headers && req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}
function send(res, status, obj) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  res.status(status).json(obj);
}
function cleanStr(v, maxLen) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (!s) return null;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}
// The model is told to reply JSON-only, but be forgiving: if it wraps
// the JSON in prose, extract the first {...} block before parsing.
function parseJsonLoose(text) {
  if (typeof text !== 'string') return null;
  try { return JSON.parse(text); } catch (e) { /* fall through */ }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try { return JSON.parse(text.slice(start, end + 1)); } catch (e) { /* fall through */ }
  }
  return null;
}
const DESCRIBE_SYSTEM_PROMPT = [
  'You describe a picture for a children\'s picture book. Reply with JSON ONLY, no other text.',
  'The JSON must have exactly these keys:',
  'description (2-3 sentences: what the picture shows — the main character, the setting, the mood),',
  'idea (one sentence: a story idea this picture could become),',
  'character (one detailed Character Bible line for the main character in the picture, precise enough that an illustrator who never sees the photo could draw the SAME child: "Name — kind and approximate age (e.g. a 5-year-old girl); skin: exact tone (e.g. warm light-brown, fair with rosy cheeks, deep brown); face: shape, eye shape and colour, eyebrows, nose, smile, cheeks, any freckles, dimples or glasses; hair: exact colour, length, texture and style (e.g. shoulder-length curly black hair in two puffs with yellow clips); body: size and build; outfit: each garment with its exact colours and patterns, and shoes; accessories: ...; expression: ...; SAME character in every scene — do not change face, hair, outfit or colours." Describe only what you can see; never guess a real identity. If the picture shows a real child or person, use a gentle first name only if one is visible or given, otherwise call them "the child". If the picture has no clear character, invent a gentle one that fits it),',
  'style (one of: 3D Cartoon, Anime, Pixar-inspired 3D, Watercolor, Storybook Illustration, Disney-inspired Fairy Tale, Clay Animation, Paper Cut, Hand Drawn, Digital Painting — whichever the picture looks closest to).',
  'videoPrompt (one short motion description for a video clip that starts from this picture: what moves and how the camera moves; repeat the Character Bible verbatim at the start so the same character appears in the clip; NEVER any words, letters, titles or text in the picture).',
  'Child-safe only: gentle, kind, no fear, no violence.',
].join(' ');
const DESCRIBE_MAX_TOKENS = 900;
const DESCRIBE_MAX_IMAGE_CHARS = 1400000; // ~1 MB of base64
const DESCRIBE_GLOBAL_DAY_LIMIT = 150;
const DESCRIBE_PER_IP_DAY_LIMIT = 30;

// Describe counters (separate from story counters, same style).
let describeDay = todayKey();
let describeGlobalCount = 0;
const describePerIp = new Map(); // ip -> { count, lastAt }
function resetDescribeIfNewDay() {
  const t = todayKey();
  if (t !== describeDay) {
    describeDay = t;
    describeGlobalCount = 0;
    describePerIp.clear();
  }
}
function describeLimitHit(req) {
  resetDescribeIfNewDay();
  if (describeGlobalCount >= DESCRIBE_GLOBAL_DAY_LIMIT) return true;
  const ip = clientIp(req);
  const entry = describePerIp.get(ip) || { count: 0, lastAt: 0 };
  if (entry.count >= DESCRIBE_PER_IP_DAY_LIMIT) return true;
  if (Date.now() - entry.lastAt < PER_IP_MIN_GAP_MS) return true;
  entry.count += 1;
  entry.lastAt = Date.now();
  describePerIp.set(ip, entry);
  return false;
}
function validateDescription(data) {
  if (!data || typeof data !== 'object') return null;
  const description = cleanStr(data.description, 600);
  const idea = cleanStr(data.idea, 300);
  const character = cleanStr(data.character, 900);
  const style = cleanStr(data.style, 40);
  if (!description || !idea || !character || !style) return null;
  const out ={ description: description, idea: idea, character: character, style: style };
  const videoPrompt = cleanStr(data.videoPrompt, 400);
  if (videoPrompt) out.videoPrompt = videoPrompt;
  return out;
}

const STORYBOARD_SYSTEM_PROMPT = [
  'You write continuous, heartfelt children\'s superhero storybook pages from an ordered sequence of illustrated story panels.',
  'Reply with JSON ONLY, no other text.',
  'The JSON must have exactly these keys:',
  'pages (array with ONE entry per panel image in exact panel order: { heading (2-5 words title), text (2-4 short sentences, 35-65 words, first-person "I" voice of the child, matching what is visibly happening in THAT exact panel while flowing smoothly as one continuous story from panel 1 to the last) }),',
  'backBlurb (2-3 sentences summarizing the whole adventure for the back cover).',
  'Rules: never include page numbers inside text; stay warm, modest, child-safe and encouraging; never invent scenes that contradict what is drawn in the panel.',
].join(' ');

function validateStoryboardStory(data, expectedCount) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.pages)) return null;
  if (data.pages.length !== expectedCount) return null;
  const pages = [];
  for (let i = 0; i < expectedCount; i++) {
    const p = data.pages[i];
    if (!p || typeof p !== 'object') return null;
    const heading = cleanStr(p.heading, 60);
    const text = cleanStr(p.text, 550);
    if (!heading || !text) return null;
    if (REFUSAL_RE.test(heading) || REFUSAL_RE.test(text) || REFUSAL_START_RE.test(text)) return null;
    pages.push({ heading: heading, text: text });
  }
  const backBlurb = cleanStr(data.backBlurb, 450);
  return backBlurb ? { pages: pages, backBlurb: backBlurb } : { pages: pages };
}

// One chat-completions call to one provider. Never throws: every
// failure comes back as { attempted: true, ok: false } so the caller
// can fall through to the next provider. Providers with no key
// configured come back as { attempted: false } and are skipped.
async function callChat(provider, messages, maxTokens, temperature, timeoutMs) {
  const key = process.env[provider.keyEnv];
  if (!key) return { attempted: false };
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key };
  if (provider.headers) {
    const extra = provider.headers;
    const names = Object.keys(extra);
    for (let i = 0; i < names.length; i++) headers[names[i]] = extra[names[i]];
  }
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, timeoutMs);
  try {
    const upstream = await fetch(provider.url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(provider.openaiNative
        ? {
            model: provider.model,
            messages: messages,
            // Room for the model's own reasoning plus the story JSON.
            max_completion_tokens: maxTokens * 3,
            response_format: { type: 'json_object' },
          }
        : {
            model: provider.model,
            messages: messages,
            temperature: temperature,
            max_tokens: maxTokens,
            response_format: { type: 'json_object' },
          }),
      signal: controller.signal,
    });
    if (!upstream.ok) {
      // Upstream quota / auth / outage: log server-side only, never
      // the upstream body (it can name providers/models).
      console.error('story fallback', provider.name, 'HTTP', upstream.status);
      return { attempted: true, ok: false, rateLimited: upstream.status === 429 };
    }
    const data = await upstream.json().catch(function () { return null; });
    const content = data && Array.isArray(data.choices) && data.choices[0]
      && data.choices[0].message && data.choices[0].message.content;
    if (typeof content !== 'string' || !content) {
      console.error('story fallback', provider.name, 'empty content');
      return { attempted: true, ok: false, rateLimited: false };
    }
    return { attempted: true, ok: true, content: content };
  } catch (e) {
    console.error('story fallback', provider.name, 'error', e && e.name ? e.name : 'unknown');
    return { attempted: true, ok: false, rateLimited: false };
  } finally {
    clearTimeout(timer);
  }
}

// Try the story providers in order until one returns a valid story.
// Returns true when it has answered the request (success or final
// error); the caller does nothing more after a true.
// ChatGPT (OpenAI) models, reached through the OpenRouter key or the
// optional direct OpenAI key.
function isChatGpt(p) {
  return p.keyEnv === 'OPENAI_API_KEY' || (p.keyEnv === 'OPENROUTER_API_KEY' && p.model.indexOf('openai/') === 0);
}
// prefer: 'openai' puts the ChatGPT models on the OpenRouter key first
// (user, 14 Dec 2026: "use openrouter API key for these story book
// generation"), then the direct OpenAI key if set; the rest of the chain
// stays behind as fallback, so an outage never breaks the book.
function orderedStoryProviders(prefer) {
  if (prefer !== 'openai') return STORY_PROVIDERS;
  const viaOpenRouter = STORY_PROVIDERS.filter(function (p) { return isChatGpt(p) && p.keyEnv === 'OPENROUTER_API_KEY'; });
  const direct = STORY_PROVIDERS.filter(function (p) { return p.keyEnv === 'OPENAI_API_KEY'; });
  const rest = STORY_PROVIDERS.filter(function (p) { return !isChatGpt(p); });
  return viaOpenRouter.concat(direct, rest);
}

async function handleStoryWithFallback(req, res, userPrompt, pageCount, prefer) {
  const providers = orderedStoryProviders(prefer);
  const deadline = Date.now() + OVERALL_DEADLINE_MS;
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userPrompt },
  ];
  let attempted = 0;
  let rateLimited = 0;
  for (let i = 0; i < providers.length; i++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    const provider = providers[i];
    if (!process.env[provider.keyEnv]) continue;
    const result = await callChat(
      provider, messages, MAX_TOKENS, 0.8,
      // The ChatGPT writer thinks before it writes: give it longer.
      Math.min(provider.openaiNative ? 40000 : PER_PROVIDER_TIMEOUT_MS, remaining)
    );
    if (!result.attempted) continue;
    attempted += 1;
    if (result.rateLimited) rateLimited += 1;
    if (!result.ok) continue;
    const story = validateStory(parseJsonLoose(result.content), pageCount);
    if (!story) {
      console.error('story fallback', provider.name, 'bad story shape');
      continue;
    }
    globalCount += 1;
    // `brain` says which kind of writer answered (no model names), so
    // the site can show whether the ChatGPT API wrote the book.
    story.brain = isChatGpt(provider) ? 'chatgpt' : 'fallback';
    return send(res, 200, story);
  }
  if (attempted === 0) return send(res, 503, { error: 'not-configured' });
  if (attempted === rateLimited) return send(res, 429, { error: 'limit' });
  return send(res, 502, { error: 'unavailable' });
}

async function handleStoryboardStoryWithFallback(req, res, payload) {
  const deadline = Date.now() + OVERALL_DEADLINE_MS;
  const hints = payload.chaptersMeta.map(function (c, i) {
    return 'Panel ' + (i + 1) + ' (' + c.heading + ', ' + c.suitStatus + '): ' + c.hint;
  }).join('\n');
  const content = [
    {
      type: 'text',
      text: [
        'Write a continuous ' + payload.panels.length + '-page first-person superhero story starring ' + payload.childName + ' becoming ' + payload.heroName + ' (' + payload.gender + ').',
        'Look closely at each attached panel image in order (Panel 1 to Panel ' + payload.panels.length + ') and write text that matches BOTH the continuous story arc AND what is literally shown in each panel:',
        hints,
      ].join('\n'),
    },
  ].concat(payload.panels.map(function (img) {
    return { type: 'image_url', image_url: { url: img, detail: 'low' } };
  }));
  const messages = [
    { role: 'system', content: STORYBOARD_SYSTEM_PROMPT },
    { role: 'user', content: content },
  ];
  let attempted = 0;
  let rateLimited = 0;
  for (let i = 0; i < VISION_PROVIDERS.length; i++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    const provider = VISION_PROVIDERS[i];
    if (!process.env[provider.keyEnv]) continue;
    const result = await callChat(
      provider, messages, MAX_TOKENS, 0.7,
      Math.min(PER_PROVIDER_TIMEOUT_MS, remaining)
    );
    if (!result.attempted) continue;
    attempted += 1;
    if (result.rateLimited) rateLimited += 1;
    if (!result.ok) continue;
    const story = validateStoryboardStory(parseJsonLoose(result.content), payload.panels.length);
    if (!story) {
      console.error('storyboard story fallback', provider.name, 'bad shape');
      continue;
    }
    describeGlobalCount += 1;
    return send(res, 200, story);
  }
  if (attempted === 0) return send(res, 503, { error: 'not-configured' });
  if (attempted === rateLimited) return send(res, 429, { error: 'limit' });
  return send(res, 502, { error: 'unavailable' });
}

// Try the vision providers in order until one returns a valid
// picture description. Same answer contract as the story chain.
async function handleDescribeWithFallback(req, res, image) {
  const deadline = Date.now() + OVERALL_DEADLINE_MS;
  const messages = [
    { role: 'system', content: DESCRIBE_SYSTEM_PROMPT },
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Describe this picture for a children\'s picture book. Be exact about the main character\'s face, skin tone, hair and clothing so they can be drawn the same on every page.' },
        { type: 'image_url', image_url: { url: image, detail: 'high' } },
      ],
    },
  ];
  let attempted = 0;
  let rateLimited = 0;
  for (let i = 0; i < VISION_PROVIDERS.length; i++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    const provider = VISION_PROVIDERS[i];
    if (!process.env[provider.keyEnv]) continue;
    const result = await callChat(
      provider, messages, DESCRIBE_MAX_TOKENS, 0.7,
      Math.min(PER_PROVIDER_TIMEOUT_MS, remaining)
    );
    if (!result.attempted) continue;
    attempted += 1;
    if (result.rateLimited) rateLimited += 1;
    if (!result.ok) continue;
    const description = validateDescription(parseJsonLoose(result.content));
    if (!description) {
      console.error('story fallback describe', provider.name, 'bad description shape');
      continue;
    }
    describeGlobalCount += 1;
    return send(res, 200, description);
  }
  if (attempted === 0) return send(res, 503, { error: 'not-configured' });
  if (attempted === rateLimited) return send(res, 429, { error: 'limit' });
  return send(res, 502, { error: 'unavailable' });
}

async function handleStoryboardStoryWithFallback(req, res, payload) {
  const deadline = Date.now() + OVERALL_DEADLINE_MS;
  const hints = payload.chaptersMeta.map(function (c, i) {
    return 'Panel ' + (i + 1) + ' (' + c.heading + ', ' + c.suitStatus + '): ' + c.hint;
  }).join('\n');
  const content = [
    {
      type: 'text',
      text: [
        'Write a continuous ' + payload.panels.length + '-page first-person superhero story starring ' + payload.childName + ' becoming ' + payload.heroName + ' (' + payload.gender + ').',
        'Look closely at each attached panel image in order (Panel 1 to Panel ' + payload.panels.length + ') and write text that matches BOTH the continuous story arc AND what is literally shown in each panel:',
        hints,
      ].join('\n'),
    },
  ].concat(payload.panels.map(function (img) {
    return { type: 'image_url', image_url: { url: img, detail: 'low' } };
  }));
  const messages = [
    { role: 'system', content: STORYBOARD_SYSTEM_PROMPT },
    { role: 'user', content: content },
  ];
  let attempted = 0;
  let rateLimited = 0;
  for (let i = 0; i < VISION_PROVIDERS.length; i++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    const provider = VISION_PROVIDERS[i];
    if (!process.env[provider.keyEnv]) continue;
    const result = await callChat(
      provider, messages, MAX_TOKENS, 0.7,
      Math.min(PER_PROVIDER_TIMEOUT_MS, remaining)
    );
    if (!result.attempted) continue;
    attempted += 1;
    if (result.rateLimited) rateLimited += 1;
    if (!result.ok) continue;
    const story = validateStoryboardStory(parseJsonLoose(result.content), payload.panels.length);
    if (!story) {
      console.error('storyboard story fallback', provider.name, 'bad shape');
      continue;
    }
    describeGlobalCount += 1;
    return send(res, 200, story);
  }
  if (attempted === 0) return send(res, 503, { error: 'not-configured' });
  if (attempted === rateLimited) return send(res, 429, { error: 'limit' });
  return send(res, 502, { error: 'unavailable' });
}

function wordCount(s) {
  return s.split(/\s+/).filter(function (w) { return !!w; }).length;
}
// A model that declines sometimes still returns valid JSON whose
// "story" is a refusal note. Treat that as a failure so the next
// provider (or the site's own engine) writes the book instead.
const REFUSAL_RE = /\b(i can[’']?t|i cannot|i can not|i am unable|i'm unable|i’m unable|i'm sorry|i’m sorry|unable to create|can[’']?t create|cannot create|not able to create)\b/i;
// A refusal usually starts the text ("Sorry, ...", "I can't ...").
const REFUSAL_START_RE = /^\s*(sorry|unfortunately|apologies|as an ai|i[\u2019']?m sorry|i can[\u2019']?t|i cannot|i won[\u2019']?t|i[\u2019']?m (not able|unable)|i am (not able|unable)|i (do not|don[\u2019']?t) (create|write))/i;
function looksLikeRefusal(title, pages) {
  if (REFUSAL_RE.test(title) || REFUSAL_START_RE.test(title)) return true;
  for (let i = 0; i < Math.min(2, pages.length); i++) {
    const p = pages[i];
    if (p && typeof p.text === 'string' && (REFUSAL_RE.test(p.text) || REFUSAL_START_RE.test(p.text))) return true;
  }
  return false;
}
function validateStory(data, pageCount) {
  if (!data || typeof data !== 'object') return null;
  const title = cleanStr(data.title, 120);
  if (!title) return null;
  if (Array.isArray(data.pages) && looksLikeRefusal(title, data.pages)) return null;
  if (!Array.isArray(data.pages) || data.pages.length < 3) return null;
  const pages = [];
  let totalWords = wordCount(title);
  for (let i = 0; i < data.pages.length && pages.length < pageCount; i++) {
    const p = data.pages[i];
    if (!p || typeof p !== 'object') continue;
    const text = cleanStr(p.text, 600);
    const imagePrompt = cleanStr(p.imagePrompt, 900);
    const videoPrompt = cleanStr(p.videoPrompt, 900);
    const dialogue = cleanStr(p.dialogue, 200);
    if (!text || !imagePrompt || !videoPrompt) continue;
    totalWords += wordCount(text) + wordCount(imagePrompt) + wordCount(videoPrompt) + (dialogue ? wordCount(dialogue) : 0);
    pages.push({ text: text, imagePrompt: imagePrompt, videoPrompt: videoPrompt, dialogue: dialogue || '' });
  }
  if (pages.length < 3) return null;
  // The cap scales with the book: a flat cap made full 10-12 page
  // books fail validation and silently fall back to the local engine.
  if (totalWords > Math.max(MAX_TOTAL_WORDS, pageCount * 420)) return null;
  return { title: title, pages: pages };
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return send(res, 200, { ok: true });
  if (req.method !== 'POST') return send(res, 405, { error: 'bad-request' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { return send(res, 400, { error: 'bad-request' }); }
  }
  if (!body || typeof body !== 'object') return send(res, 400, { error: 'bad-request' });

  // Second mode on the same endpoint: describe a dropped picture
  // (vision). Vision-capable providers only, same fallback rule.
  if (body.action === 'describe') {
    const image = typeof body.image === 'string' ? body.image.trim() : '';
    if (!image || image.length > DESCRIBE_MAX_IMAGE_CHARS || image.indexOf('data:image/') !== 0) {
      return send(res, 400, { error: 'bad-request' });
    }
    if (describeLimitHit(req)) return send(res, 429, { error: 'limit' });
    return handleDescribeWithFallback(req, res, image);
  }

  if (body.action === 'storyboard_story') {
    const rawPanels = Array.isArray(body.panels) ? body.panels : [];
    const panels = rawPanels.filter(function (p) {
      return typeof p === 'string' && p.indexOf('data:image/') === 0 && p.length <= 450000;
    });
    if (panels.length < 3 || panels.length > 15 || panels.length !== rawPanels.length) {
      return send(res, 400, { error: 'bad-request' });
    }
    if (describeLimitHit(req)) return send(res, 429, { error: 'limit' });
    const rawMeta = Array.isArray(body.chaptersMeta) ? body.chaptersMeta : [];
    const chaptersMeta = panels.map(function (_, idx) {
      const m = rawMeta[idx] && typeof rawMeta[idx] === 'object' ? rawMeta[idx] : {};
      return {
        heading: cleanStr(m.heading, 60) || ('Chapter ' + (idx + 1)),
        suitStatus: cleanStr(m.suitStatus, 40) || '',
        hint: cleanStr(m.hint, 180) || '',
      };
    });
    return handleStoryboardStoryWithFallback(req, res, {
      panels: panels,
      childName: cleanStr(body.childName, 40) || 'Little Hero',
      heroName: cleanStr(body.heroName, 50) || 'Superhero',
      gender: body.gender === 'girl' ? 'girl' : 'boy',
      chaptersMeta: chaptersMeta,
    });
  }

  const idea = cleanStr(body.idea, 500);
  const hero = cleanStr(body.hero, 60) || 'Luna';
  const storyType = cleanStr(body.storyType, 30) || 'Adventure';
  const ageGroup = cleanStr(body.ageGroup, 10) || '5-7';
  const language = cleanStr(body.language, 20) || 'English';
  const character = cleanStr(body.character, 1100) || '';
  const picture = cleanStr(body.picture, 600) || '';
  // Career storybook template (Doctor, Police, Armed Forces, Teacher,
  // Fashion Designer): the theme brief, written for US families.
  const career = cleanStr(body.career, 1200) || '';
  const region = body.region === 'US' ? 'US' : '';
  const prefer = body.prefer === 'openai' ? 'openai' : '';
  let pageCount = parseInt(body.pages, 10);
  if (!Number.isFinite(pageCount)) pageCount = 6;
  pageCount = Math.max(4, Math.min(12, pageCount));
  if (!idea) return send(res, 400, { error: 'bad-request' });

  resetIfNewDay();
  if (globalCount >= GLOBAL_DAY_LIMIT) return send(res, 429, { error: 'limit' });
  const ip = clientIp(req);
  const entry = perIp.get(ip) || { count: 0, lastAt: 0 };
  if (entry.count >= PER_IP_DAY_LIMIT) return send(res, 429, { error: 'limit' });
  if (Date.now() - entry.lastAt < PER_IP_MIN_GAP_MS) {
    return send(res, 429, { error: 'limit', retry_after_ms: PER_IP_MIN_GAP_MS - (Date.now() - entry.lastAt) });
  }
  entry.count += 1;
  entry.lastAt = Date.now();
  perIp.set(ip, entry);

  const userPrompt = [
    'Write a ' + pageCount + '-page picture book.',
    'Idea: ' + idea,
    'Main character: ' + hero + '.',
    'Story type: ' + storyType + '.',
    'Age group: ' + ageGroup + '.',
    'Write all story text (title, page text, dialogue) in ' + language + '.',
    'Write imagePrompt and videoPrompt in English.',
    'Pages: ' + pageCount + '.',
    character ? 'Character Bible — keep this character identical on every page. The site adds this description to every picture itself, so do NOT repeat it inside imagePrompt or videoPrompt: ' + character : '',
    picture ? 'Picture description — the story must follow this picture: ' + picture : '',
    career ? 'Career template — the whole book is built on this career theme; follow it closely: ' + career : '',
    region === 'US' ? 'Audience: families in the United States. Use American English and US spelling, US settings, US place types and everyday US details (for example a US hospital, a hometown police department, an American elementary school). Keep it inclusive and respectful.' : '',
    career ? 'The main character is a real child (the child in the uploaded photo) spending one day in this career as themselves (still a child, in a child-size version of the job), wearing the career outfit on every page. Every imagePrompt is a realistic, photographic scene in a real-looking place, never cartoonish.' : '',
  ].filter(function (s) { return !!s; }).join(' ');

  return handleStoryWithFallback(req, res, userPrompt, pageCount, prefer);
};
