/* ekiddy image service — server-side only.
 *
 * What this is: the ONLY place in this project that turns a prompt
 * into a real picture. It runs as a serverless function (Vercel),
 * never in a browser. The public site calls ONLY this endpoint and
 * gets back a finished picture — the browser never sees a provider
 * name, a model name, or any key.
 *
 * Image generation here is SYNC under the hood (the provider
 * answers with the finished picture), but this endpoint keeps the
 * same async shape as the old image service so the site needs no
 * changes:
 *   POST /api/generate-image-openrouter -> {job_id} immediately (200)
 *   GET  /api/generate-image-openrouter?action=status&id=<job_id>
 *       -> {status, progress, image} (image is a base64 data URL
 *          once completed)
 * The finished picture is held in memory keyed by job id
 * (best-effort on serverless: a cold start forgets old jobs, and
 * the site then keeps its built-in illustration for that page).
 * The key is never exposed to the browser.
 *
 * Credentials: the provider key is read ONLY from the environment
 * variable OPENROUTER_API_KEY, set in the Vercel dashboard
 * (Settings > Environment Variables). It is NEVER in this file,
 * NEVER in the repo, NEVER in client code. If the variable is not
 * set, this endpoint answers 503 and the site keeps its built-in
 * illustrations.
 *
 * Plan note: the image model used here is a free-tier model
 * (no charge per picture). The free tier allows a limited number
 * of free-model requests per day per key, so the caps below are
 * deliberately small:
 *  - global: 40 successful images/day
 *  - per IP: 6 images/day (one 6-page book) + 3s between requests
 * When a limit is hit the endpoint answers 429 with a clean
 * {error:'limit'} and the site silently uses the built-in picture
 * for that page. A 402 from upstream (free limit reached) is also
 * reported as {error:'limit'}.
 * Counters are in-memory (best-effort on serverless: a cold start
 * resets them). For strict accounting, add a small KV/Redis store.
 *
 * Prompt rule learned from a real test: an image model sometimes
 * renders garbled title text on top of the picture, so every prompt
 * gets "no text, no words, no letters, no title" appended HERE,
 * server-side, so no client can forget it.
 *
 * NOTE: this file lives in the public repo (Vercel deploys it from
 * here), so anyone browsing the repo can read that the service calls
 * an image provider. The SITE itself — its client code, UI, and
 * browser-visible network traffic — reveals nothing. If even the
 * repo must not name the provider, move this file to a separate
 * private repo and deploy the function from there.
 */
'use strict';
const muse = require('./_muse.js');

const PROVIDER_URL = 'https://openrouter.ai/api/v1/images';
const MODEL = 'recraft/recraft-v4.1-flash-v2'; // paid, $0.007/image — the :free variant was removed by the provider (Dec 2026)
const KEY_ENV = 'OPENROUTER_API_KEY';
const GLOBAL_DAY_LIMIT = 200; // paid models; raised 5 Dec 2026 (user OK)
const PER_IP_DAY_LIMIT = 40; // several books (or a 90 s film) per family per day
const PER_IP_MIN_GAP_MS = 3000;
// Likeness: when the site sends the customer's photo (reference_image),
// the picture must be made by a model that can SEE that photo — a
// text-only model can never keep a real child's face. These models
// accept reference images on the same endpoint (input_references),
// checked against GET /api/v1/images/models on 5 Dec 2026. Tried in
// order; the text-only MODEL above is the last resort.
// Dream Job Story Book default (15 Dec 2026): photo-input/editing
// model on the SAME OPENROUTER_API_KEY balance as video generation.
// Overridable in Vercel without a code change.
// Storybook strict mode (master prompt, 16 Dec 2026; OpenAI-only
// image model, user decision 17 Dec 2026): a storybook picture is
// made ONLY by this ChatGPT/OpenAI image model via OpenRouter.
// No silent downgrade to Gemini/lite, no env override, no other
// provider jumping the queue — if it fails, the endpoint fails
// honestly and says which model was tried. Verified 17 Dec 2026
// against GET /api/v1/images/models + endpoints: image+text in,
// image out, up to 16 input references, quality/output_format
// supported. Token pricing: $30/1M output image tokens,
// $8/1M input image tokens, $5/1M text tokens; at 3:4 high
// quality with up to 4 references ≈ $0.07/image estimate.
// Direct OpenAI (user 18 Dec 2026: connect ChatGPT directly, no
// OpenRouter for storybook). Key ONLY from server env
// OPENAI_API_KEY (Vercel dashboard), never site code/chat.
// Model configurable via env; no fallback to any other provider.
// Meta Muse Image 2 PRIMARY for storybook (25 Dec 2026): when
// META_API_KEY is set in server env, storybook pictures go to the
// OpenAI-compatible Meta endpoint (POST /images/edits with the
// reference photo in the images array). Meta does NOT support
// the OpenAI `quality` field (live 400 'quality is not supported
// image edit field', 25 Dec 2026) — Meta payload omits it and
// keeps only documented fields: model/prompt/images/size/
// output_format. OpenAI payload keeps quality unchanged.
// OpenAI direct is the
// fallback ONLY when META_API_KEY is absent. No other provider.
const STORYBOOK_MODEL = process.env.OPENAI_STORYBOOK_IMAGE_MODEL || process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2.6-flare';
const STORYBOOK_QUALITY = process.env.OPENAI_STORYBOOK_IMAGE_QUALITY || 'high';
const OPENAI_EDITS_URL = 'https://api.openai.com/v1/images/edits';
const META_MODEL = process.env.META_IMAGE_MODEL || 'muse-image-2.0';
const META_EDITS_URL = 'https://api.meta.ai/v1/images/edits';
// fal bills per picture whatever its size, so ask for more pixels there.
const FAL_IMAGE_SIZES = { '9:16': [1152, 2048], '3:4': [1440, 1920], '2:3': [1024, 1536], '1:2': [1024, 2048], '1:1': [1536, 1536], '16:9': [2048, 1152] };
const FAL_IMAGE_WIDE = [1920, 1280];

// Storybook provider selection: Meta first when its key is
// configured, else OpenAI direct, else null (honest 503).
function storybookProvider(env) {
  const e = env || process.env;
  const m = muse.museAuth(e);
  if (m && m.provider === 'fal') return { provider: 'fal', url: muse.FAL_IMAGE_EDIT, key: m.key, model: 'muse-image-2' };
  if (m) {
    return { provider: 'meta', url: META_EDITS_URL, key: m.key, model: META_MODEL };
  }
  if (e.OPENAI_API_KEY) {
    return { provider: 'openai-direct', url: OPENAI_EDITS_URL, key: e.OPENAI_API_KEY, model: STORYBOOK_MODEL };
  }
  return null;
}
const REFERENCE_MODELS = [
  // Stronger face-identity model FIRST (16 Dec 2026, Thor book:
  // the lite model changed the child's face on every page).
  // ~$0.067/image at 1K; lite (~$0.034) is only a fallback.
  { model: process.env.OPENROUTER_IMAGE_MODEL || 'google/gemini-3.1-flash-image', extra: { resolution: '1K' } },
  { model: 'google/gemini-3.1-flash-lite-image', extra: { resolution: '1K' } },
  { model: 'openai/gpt-image-2.6-flare', extra: { quality: 'medium', output_format: 'jpeg' } },
];
const MAX_REFERENCE_CHARS = 1400000; // ~1 MB of base64 (site sends ~100 KB)
// ChatGPT image model (OPENAI_API_KEY), first in line when its key is set.
// Overridable in Vercel without a code change.
const OPENAI_IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2.6-flare';
const OPENAI_IMAGE_QUALITY = process.env.OPENAI_IMAGE_QUALITY || 'medium';
const NO_TEXT_SUFFIX = ', no text, no words, no letters, no title';
// Chapter comic pages (23 Dec 2026) render exact speech-bubble /
// narration text inside panels; only those three quoted texts.
const COMIC_TEXT_SUFFIX = ', render only the exact quoted narration and speech-bubble text given, large readable English, bubble tails pointing to the respective speakers, no other words or gibberish';
const MAX_JOBS = 50; // finished pictures held in memory
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;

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
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  res.status(status).json(obj);
}
function parseBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { return null; }
  }
  return body && typeof body === 'object' ? body : null;
}
function newJobId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

// Finished pictures, keyed by job id. Pruned to MAX_JOBS.
const jobs = new Map(); // id -> { image }
// Idempotency: a repeated request_id returns the SAME finished
// picture instead of paying for a second generation (double-tap /
// retry safety). Best-effort in-memory, like jobs.
const requestResults = new Map(); // request_id -> response body
function storeJob(image) {
  const id = newJobId();
  jobs.set(id, { image: image });
  while (jobs.size > MAX_JOBS) {
    const oldest = jobs.keys().next().value;
    jobs.delete(oldest);
  }
  return id;
}

// Classify an upstream failure honestly (18 Dec 2026): a content
// refusal or empty balance must never be reported as "model
// unavailable", and only transient failures are worth retrying.
function classifyUpstream(status, message) {
  const m = String(message || '').toLowerCase();
  if (/moderat|content[_ ]policy|safety|refus|flagged|prohibited|not allowed/.test(m)) return 'refusal';
  if (status === 402 || /insufficient|out of credits|balance|payment required|quota exceeded.*credit/.test(m)) return 'credits';
  if (status === 429 || /rate.?limit|too many requests/.test(m)) return 'limit';
  if (status === 401 || status === 403) return 'auth';
  if (status === 408 || status === 409 || status === 425 || status >= 500 || status === 0) return 'transient';
  // A plain 400 (bad prompt/reference/format) is NOT a refusal and
  // retrying cannot fix it — say so honestly (18 Dec 2026).
  if (status === 400 || status === 404 || status === 422) return 'bad-request';
  return 'transient';
}
async function upstreamErrorMessage(upstream) {
  try {
    if (typeof upstream.text === 'function') {
      const txt = await upstream.text();
      try { const j = JSON.parse(txt); return (j && j.error && (j.error.message || j.error)) || txt; }
      catch (e) { return txt; }
    }
    const j = await upstream.json();
    return (j && j.error && (j.error.message || j.error)) || '';
  } catch (e) { return ''; }
}

async function handleSubmit(req, res, key) {
  const body = parseBody(req);
  if (!body) return send(res, 400, { error: 'bad-request', reason: 'invalid-json' });
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  // Cap is 6000: strict-continuity storybook prompts run 2,300-3,100
  // chars (16 Dec 2026 — a 2000 cap rejected every storybook page
  // before any provider call). Storyboard grid prompts carry every
  // panel's scene/emotion/reaction: a real Thor 5-page prompt is
  // ~12,200 chars and 15 pages ~25,000 (18 Dec 2026 — the old
  // 12,000 storyboard cap rejected the Thor test before any
  // provider call, no credits spent). Cap 30,000 stays under the
  // image model's prompt limit. Per-IP/global daily limits below
  // are the abuse guard, not this length check.
  const promptCap = body.storyboard === true ? 30000 : 6000;
  if (!prompt) return send(res, 400, { error: 'bad-request', reason: 'prompt-empty' });
  if (prompt.length > promptCap) {
    console.error('image service prompt too long', prompt.length, 'cap', promptCap, 'storyboard', body.storyboard === true);
    return send(res, 400, { error: 'bad-request', reason: 'prompt-too-long', prompt_length: prompt.length, prompt_cap: promptCap });
  }
  const refRaw = typeof body.reference_image === 'string' ? body.reference_image.trim() : '';
  const reference = refRaw && refRaw.indexOf('data:image/') === 0 && refRaw.length <= MAX_REFERENCE_CHARS ? refRaw : '';
  // Optional extra references (face crop, first finished scene,
  // same-outfit page) so later pictures keep the same face and
  // outfit. At most 3, same checks.
  const extraRefs = reference && Array.isArray(body.extra_references)
    ? body.extra_references.filter(function (r) {
        return typeof r === 'string' && r.indexOf('data:image/') === 0 && r.length <= MAX_REFERENCE_CHARS;
      }).slice(0, 3)
    : [];
  const allRefs = reference ? [reference].concat(extraRefs) : [];
  const ar = typeof body.aspect_ratio === 'string' ? body.aspect_ratio : '16:9';
  const storybook = body.storybook === true;
  // Storyboard grid (17 Dec 2026 18:08 IST): IMAGE-ONLY panels,
  // contents are added natively in the PDF — so the no-text
  // suffix DOES apply to storyboard requests too.
  const storyboard = storybook && body.storyboard === true;
  const comicText = storybook && body.comic_text === true && !storyboard;
  const textSuffix = comicText ? COMIC_TEXT_SUFFIX : NO_TEXT_SUFFIX;
  const want2K = body.resolution === '2K' && !storybook;
  const requestId = typeof body.request_id === 'string' && ID_RE.test(body.request_id) ? body.request_id : '';
  if (requestId && requestResults.has(requestId)) {
    return send(res, 200, requestResults.get(requestId));
  }
  if ((storybook || body.require_reference) && !reference) return send(res, 400, { error: 'reference-required', reason: 'reference-missing-or-too-large' });

  resetIfNewDay();
  if (globalCount >= GLOBAL_DAY_LIMIT) return send(res, 429, { error: 'limit' });
  const ip = clientIp(req);
  const entry = perIp.get(ip) || { count: 0, lastAt: 0 };
  if (entry.count >= PER_IP_DAY_LIMIT) return send(res, 429, { error: 'limit' });
  if (Date.now() - entry.lastAt < PER_IP_MIN_GAP_MS) {
    return send(res, 429, { error: 'limit', retry_after_ms: PER_IP_MIN_GAP_MS - (Date.now() - entry.lastAt) });
  }
  // Count only pictures actually made: failed/retried submits must
  // not eat the daily quota (HD books retry busy panels).
  entry.lastAt = Date.now();
  perIp.set(ip, entry);

  // Image order: OpenAI (ChatGPT image model) first when its key is
  // set, then the OpenRouter model as fallback.
  // With a reference photo: reference-capable models only, so the
  // child's face is kept (OpenAI image edits, then OpenRouter models
  // that take input_references), then text-only as a last resort.
  const sbProvider = storybook ? storybookProvider() : null;
  const attempts = [];
  const size = ar === '9:16' || ar === '3:4' || ar === '2:3' || ar === '1:2' ? '1024x1536' : (ar === '1:1' ? '1024x1024' : '1536x1024');
  const orHeaders = { 'HTTP-Referer': 'https://ekiddy.com', 'X-Title': 'ekiddy' };
  if (storybook) {
    // One model only, ONE upstream attempt per call: the site
    // retries transient failures itself (4 attempts, 5s/15s/30s
    // backoff, same request_id, live status between attempts), so
    // a busy model never looks stuck and never double-charges.
    // The model name is returned to the client — never silent.
    if (sbProvider) {
      attempts.push({
        url: sbProvider.url,
        key: sbProvider.key,
        headers: sbProvider.provider === 'fal' ? Object.assign({ Authorization: 'Key ' + sbProvider.key }, muse.FAL_PRIVACY) : {},
        fal: sbProvider.provider === 'fal',
        model: sbProvider.model,
        usesReference: true,
        payload: sbProvider.provider === 'fal'
          ? {
              prompt: prompt + textSuffix,
              image_urls: allRefs,
              image_size: { width: (FAL_IMAGE_SIZES[ar] || FAL_IMAGE_WIDE)[0], height: (FAL_IMAGE_SIZES[ar] || FAL_IMAGE_WIDE)[1] },
              num_images: 1,
              output_format: 'jpeg',
              sync_mode: true,
            }
          : sbProvider.provider === 'meta'
          ? {
              model: sbProvider.model,
              prompt: prompt + textSuffix,
              images: allRefs.map(function (r) { return { image_url: r }; }),
              size: size,
              output_format: 'jpeg',
            }
          : {
              model: sbProvider.model,
              prompt: prompt + textSuffix,
              images: allRefs.map(function (r) { return { image_url: r }; }),
              size: size,
              quality: STORYBOOK_QUALITY,
              output_format: 'jpeg',
            },
      });
    } else {
      // Honest setup error: storybook never falls back to
      // OpenRouter or a weaker model (user 18 Dec 2026).
      return send(res, 503, { error: 'not-configured', reason: 'meta-and-openai-keys-missing-on-server', model_tried: META_MODEL });
    }
  } else if (reference) {
    if (process.env.OPENAI_API_KEY) {
      attempts.push({
        url: 'https://api.openai.com/v1/images/edits',
        key: process.env.OPENAI_API_KEY,
        headers: {},
        usesReference: true,
        payload: {
          model: OPENAI_IMAGE_MODEL,
          prompt: prompt + NO_TEXT_SUFFIX,
          images: allRefs.map(function (r) { return { image_url: r }; }),
          size: size,
          quality: want2K ? 'high' : OPENAI_IMAGE_QUALITY,
          output_format: 'jpeg',
        },
      });
    }
    if (key) {
      for (let r = 0; r < REFERENCE_MODELS.length; r++) {
        const m = REFERENCE_MODELS[r];
        const payload = {
          model: m.model,
          prompt: prompt + NO_TEXT_SUFFIX,
          aspect_ratio: ar,
          input_references: allRefs.map(function (r) { return { type: 'image_url', image_url: { url: r } }; }),
        };
        if (Number.isInteger(body.seed) && body.seed >= 0) payload.seed = body.seed;
        const extraNames = Object.keys(m.extra);
        for (let e = 0; e < extraNames.length; e++) payload[extraNames[e]] = m.extra[extraNames[e]];
        if (want2K && r === 0) payload.resolution = '2K';
        attempts.push({ url: PROVIDER_URL, key: key, headers: orHeaders, payload: payload, usesReference: true });
      }
    }
  } else if (process.env.OPENAI_API_KEY) {
    attempts.push({
      url: 'https://api.openai.com/v1/images/generations',
      key: process.env.OPENAI_API_KEY,
      headers: {},
      payload: { model: OPENAI_IMAGE_MODEL, prompt: prompt + NO_TEXT_SUFFIX, size: size, quality: 'low' },
    });
  }
  // Reference models sometimes fail on a busy moment (rate limit,
  // timeout, overload). Give them one more pass before falling back to
  // the text-only model, which can't keep the child's face.
  if (reference && !storybook) {
    const firstPass = attempts.slice();
    for (let r = 0; r < firstPass.length; r++) attempts.push(firstPass[r]);
  }
  // Dream Job books set require_reference: never fall back to a
  // text-only picture that loses the child's face — fail honestly.
  if (key && !body.require_reference && !storybook) attempts.push({
    url: PROVIDER_URL,
    key: key,
    headers: orHeaders,
    payload: { model: MODEL, prompt: prompt + NO_TEXT_SUFFIX },
  });

  let sawLimit = false;
  let lastKind = 'transient';
  let lastUpstreamStatus = 0;
  let lastUpstreamReason = '';
  // Status of each try, without provider names, for diagnosis.
  const tried = [];
  // Whole-request budget so a slow first model can't push the request
  // past the platform's function time limit.
  const deadline = Date.now() + 50000; // stay well inside the platform time limit
  for (let a = 0; a < attempts.length; a++) {
    const att = attempts[a];
    const remaining = deadline - Date.now();
    if (remaining < 5000) break;
    try {
      const controller = new AbortController();
      const timer = setTimeout(function () { controller.abort(); }, Math.min(55000, remaining));
      let upstream;
      try {
        const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + att.key };
        const names = Object.keys(att.headers);
        for (let i = 0; i < names.length; i++) headers[names[i]] = att.headers[names[i]];
        upstream = await fetch(att.url, {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(att.payload),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }
      if (!upstream.ok) {
        const msg = await upstreamErrorMessage(upstream);
        lastKind = classifyUpstream(att.fal ? muse.falErrorStatus(upstream.status, msg) : upstream.status, msg);
        lastUpstreamStatus = upstream.status;
        // Safe diagnostic category for the client (no secrets, no
        // photo data): truncated upstream reason, keys redacted.
        lastUpstreamReason = String(msg || '').replace(/sk-[A-Za-z0-9_-]+/g, '[redacted]').slice(0, 200);
        // Server log only (never sent to the browser): truncated
        // upstream message so the exact cause is diagnosable.
        console.error('image service upstream HTTP', upstream.status, lastKind, att.model || att.payload.model,
          String(msg || '').replace(/sk-[A-Za-z0-9_-]+/g, '[redacted]').slice(0, 300));
        tried.push(upstream.status);
        if (lastKind === 'limit') sawLimit = true;
        // Refusal / credits / auth cannot be fixed by retrying the
        // same request — stop honestly instead of wasting attempts.
        if (lastKind !== 'transient' && lastKind !== 'limit') break;
        if (a + 1 < attempts.length) await new Promise(function (r) { setTimeout(r, 1500); });
        continue;
      }
      const data = await upstream.json();
      const item = data && Array.isArray(data.data) && data.data[0];
      let b64 = item && item.b64_json;
      let falMime = '';
      if (att.fal) {
        const pic = data && Array.isArray(data.images) && data.images[0];
        const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec((pic && pic.url) || '');
        if (m) { falMime = m[1]; b64 = m[2]; }
        else if (pic && /^https:\/\//.test(pic.url || '')) {
          // fal usually returns a hosted file URL, not a data URL:
          // fetch it server-side instead of throwing a paid, finished
          // picture away as 'empty'.
          try {
            const fr = await fetch(pic.url);
            if (fr.ok) {
              const buf = Buffer.from(await fr.arrayBuffer());
              if (buf.length && buf.length <= 12000000) {
                b64 = buf.toString('base64');
                falMime = (fr.headers.get('content-type') || 'image/jpeg').split(';')[0];
              }
            }
          } catch (e) { /* fall through as empty/transient */ }
        }
      }
      if (typeof b64 !== 'string' || !b64) { tried.push('empty'); lastKind = 'transient'; continue; }
      const mime = item && typeof item.media_type === 'string' && item.media_type.indexOf('image/') === 0
        ? item.media_type : (falMime || 'image/png');
      globalCount += 1;
      entry.count += 1; perIp.set(ip, entry);
      const image = 'data:' + mime + ';base64,' + b64;
      const id = storeJob(image);
      // The finished picture goes back right away too: serverless
      // instances don't share memory, so a later status call can land
      // on an instance that never saw this job. `ref` says whether a
      // model that could see the reference photo made it.
      const responseBody = { job_id: id, image: image, ref: !!att.usesReference, tried: tried, model_used: att.model || att.payload.model || null };
      if (requestId) {
        requestResults.set(requestId, responseBody);
        while (requestResults.size > MAX_JOBS) {
          requestResults.delete(requestResults.keys().next().value);
        }
      }
      return send(res, 200, responseBody);
    } catch (e) {
      console.error('image service submit error', e && e.name ? e.name : 'unknown');
      tried.push(e && e.name === 'AbortError' ? 'timeout' : 'error');
      lastKind = 'transient';
      if (a + 1 < attempts.length) await new Promise(function (r) { setTimeout(r, 1500); });
    }
  }
  const errBody = { tried: tried, upstream_status: lastUpstreamStatus || undefined, reason: lastUpstreamReason || undefined, model_used: null, model_tried: storybook ? (sbProvider ? sbProvider.model : META_MODEL) : null };
  if (lastKind === 'refusal') return send(res, 422, Object.assign({ error: 'refusal' }, errBody));
  if (lastKind === 'bad-request') return send(res, 400, Object.assign({ error: 'bad-request' }, errBody));
  if (lastKind === 'credits') return send(res, 402, Object.assign({ error: 'credits' }, errBody));
  if (lastKind === 'auth') return send(res, 503, Object.assign({ error: 'auth' }, errBody));
  if (sawLimit) return send(res, 429, Object.assign({ error: 'limit' }, errBody));
  return send(res, 502, Object.assign({
    error: storybook ? 'model-unavailable' : 'unavailable',
  }, errBody));
}

// No-spend key verification (18 Dec 2026; Meta primary 25 Dec
// 2026): GET ?action=key-status proves the configured key(s) are
// accepted (models list is free, generates nothing) without ever
// exposing key values. provider is 'meta' when META_API_KEY is
// set, else 'openai-direct'; model follows the provider.
async function handleKeyStatus(req, res) {
  const auth = muse.museAuth();
  const metaConfigured = !!auth;
  const fal = metaConfigured && auth.provider === 'fal';
  const openaiConfigured = !!process.env.OPENAI_API_KEY;
  const out = {
    provider: metaConfigured ? auth.provider : 'openai-direct',
    metaKeyConfigured: metaConfigured,
    metaKeyValid: false,
    openaiKeyConfigured: openaiConfigured,
    openaiKeyValid: false,
    model: fal ? 'muse-image-2' : metaConfigured ? META_MODEL : STORYBOOK_MODEL,
    modelListed: false,
    openrouterKeyConfigured: !!process.env[KEY_ENV],
    // Whether the key has fal's full "id:secret" form (never the key itself).
    falKeyComplete: fal ? /^[^:\s]{8,}:[^:\s]{8,}$/.test(auth.key) : undefined,
  };
  // Free models-list checks only (generates nothing, no spend):
  // primary provider for modelListed, OpenAI too when configured
  // so openaiKeyValid keeps its old meaning. Key values never leave.
  async function checkModels(url, key, scheme) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 10000);
    try {
      const upstream = await fetch(url, {
        method: 'GET',
        headers: { Authorization: (scheme || 'Bearer ') + key },
        signal: controller.signal,
      });
      let ids = [];
      if (upstream.ok) {
        const data = await upstream.json();
        ids = data && Array.isArray(data.data) ? data.data.map(function (m) { return m && m.id; }) : [];
      }
      return { ok: upstream.ok, status: upstream.status, ids: ids };
    } catch (e) {
      return { ok: false, status: 0, ids: [] };
    } finally { clearTimeout(timer); }
  }
  if (metaConfigured) {
    const meta = await checkModels(fal ? muse.FAL_KEY_CHECK : muse.META_KEY_CHECK, auth.key, fal ? 'Key ' : 'Bearer ');
    // A fal key limited to making media may get 403 on this check; 401 is a refusal.
    out.metaKeyValid = meta.ok || (fal && meta.status === 403);
    out.upstreamStatus = meta.status;
    out.modelListed = fal ? meta.ok : meta.ids.indexOf(META_MODEL) !== -1;
  }
  if (openaiConfigured) {
    const openai = await checkModels('https://api.openai.com/v1/models', process.env.OPENAI_API_KEY);
    out.openaiKeyValid = openai.ok;
    if (!metaConfigured) {
      out.upstreamStatus = openai.status;
      out.modelListed = openai.ids.indexOf(STORYBOOK_MODEL) !== -1;
    }
  }
  return send(res, 200, out);
}

async function handleStatus(req, res) {
  const url = new URL(req.url || '', 'http://localhost');
  const id = url.searchParams.get('id') || '';
  if (!ID_RE.test(id)) return send(res, 400, { error: 'bad-request' });
  const job = jobs.get(id);
  if (!job) {
    // Unknown job (e.g. a cold start forgot it): the site keeps
    // its built-in illustration for that page.
    return send(res, 200, { status: 'failed' });
  }
  return send(res, 200, { status: 'completed', progress: 100, image: job.image });
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return send(res, 200, { ok: true });
  if (req.method === 'GET') {
    const u = new URL(req.url || '', 'http://localhost');
    if (u.searchParams.get('action') === 'key-status' || u.searchParams.get('status') === '1') {
      return handleKeyStatus(req, res);
    }
  }
  const key = process.env[KEY_ENV];
  if (!key && !process.env.OPENAI_API_KEY && !muse.museAuth()) return send(res, 503, { error: 'not-configured' });
  if (req.method === 'POST') return handleSubmit(req, res, key);
  if (req.method === 'GET') {
    const url = new URL(req.url || '', 'http://localhost');
    if (url.searchParams.get('action') === 'status') return handleStatus(req, res);
    return send(res, 400, { error: 'bad-request' });
  }
  return send(res, 405, { error: 'bad-request' });
};

module.exports.classifyUpstream = classifyUpstream;
module.exports.storybookProvider = storybookProvider;
