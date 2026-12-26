/* ekiddy video service — server-side only.
 *
 * What this is: the ONLY place in this project that talks to a video
 * provider. It runs as a serverless function (Vercel), never in a
 * browser. The public site calls ONLY this endpoint and gets back a
 * finished clip — the browser never sees a provider name, a model
 * name, or any key.
 *
 * Video generation is ASYNC (a clip takes 30s to a few minutes), so
 * this endpoint never holds a connection while a video renders:
 *   POST /api/generate-video-openrouter -> {job_id} immediately (200)
 *   GET  /api/generate-video-openrouter?action=status&id=<job_id>
 *       -> {status, progress, video_url, expires_at, cost}
 * When a job is completed, video_url is a signed download URL that
 * works without a key until expires_at — the browser downloads the
 * MP4 straight from it, so no video bytes ever pass through this
 * function. The key is never exposed to the browser.
 *
 * The first frame: POST accepts an optional `image` (a picture data
 * URL, JPG/PNG/WebP). When present it is sent as the clip's first
 * frame, so a photo can be animated into a clip — that is how the
 * sample video from an uploaded photo works.
 *
 * Credentials: the provider key is read ONLY from the environment
 * variable OPENROUTER_API_KEY, set in the Vercel dashboard
 * (Settings > Environment Variables). It is NEVER in this file,
 * NEVER in the repo, NEVER in client code. If the variable is not
 * set, this endpoint answers 503 and the site falls back to its
 * built-in renderer.
 *
 * Plan note: video generation on this provider is PAID per second
 * of output (no free video tier). The model used here costs about
 * $0.05 per second with audio at 720p, so one 8-second clip costs
 * about $0.40, billed to the provider account balance. A 402 from
 * upstream (out of credits) is passed through as 402 with a clean
 * {error:'paid_plan_required'} — no provider details — and the site
 * falls back to its built-in renderer. The caps below allow one
 * full film per IP per day plus a little spare:
 *  - global: 40 clips/day (about one 1-minute film is 8 clips)
 *  - per IP: 10 clips/day + 10s between submissions
 * When a limit is hit the endpoint answers 429 with a clean
 * {error:'limit'} and the site falls back to its built-in renderer.
 * Counters are in-memory (best-effort on serverless: a cold start
 * resets them). For strict accounting, add a small KV/Redis store.
 *
 * NOTE: this file lives in the public repo (Vercel deploys it from
 * here), so anyone browsing the repo can read that the service calls
 * a video provider. The SITE itself — its client code, UI, and
 * browser-visible network traffic — reveals nothing. If even the
 * repo must not name the provider, move this file to a separate
 * private repo and deploy the function from there.
 */
'use strict';
const { Readable } = require('stream');
const muse = require('./_muse.js');

const PROVIDER_URL = 'https://openrouter.ai/api/v1/videos';
// Testing phase (user, 5 Dec 2026): cheapest workable model. Mischief-1 is
// $0.01/s at 720p, 3 or 5 s clips, first frame only, no sound (the site
// adds the narrator). For quality later: 'google/veo-3.1-fast' (1080p,
// with sound, 4/6/8 s) — set MODEL_HAS_AUDIO and DURATIONS to match.
// Model + its REAL capabilities are env-configurable so a better model
// can be switched on without code changes. Verify the values against
// GET https://openrouter.ai/api/v1/videos/models before changing them —
// never claim a capability the model does not have.
const MODEL_ID = process.env.VIDEO_MODEL_ID || 'tbc/mischief-1';
const MODEL_HAS_AUDIO = process.env.VIDEO_MODEL_HAS_AUDIO === 'true';
const KEY_ENV = 'OPENROUTER_API_KEY';
const GLOBAL_DAY_LIMIT = Number(process.env.VIDEO_GLOBAL_DAY_LIMIT) || 80;
const PER_IP_DAY_LIMIT = Number(process.env.VIDEO_PER_IP_DAY_LIMIT) || 24;
const PER_IP_MIN_GAP_MS = 10000;
const RESOLUTION = process.env.VIDEO_RESOLUTION || '720p';
const DURATIONS = (process.env.VIDEO_DURATIONS || '3,5').split(',').map(Number).filter(function (n) { return n > 0; });
// Frame types the model accepts (mischief-1: first_frame only).
const FRAME_TYPES = (process.env.VIDEO_FRAME_TYPES || 'first_frame').split(',').map(function (s) { return s.trim(); });
const MAX_LOCK_CHARS = 520;
const NO_TEXT_SUFFIX = ' No on-screen text, subtitles, letters or logos.';
const ASPECTS = ['16:9', '9:16'];
const MAX_IMAGE_CHARS = 3000000; // ~2.2 MB of image bytes as a data URL
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/;
// Meta Muse Video 2 PRIMARY when META_API_KEY set (25 Dec 2026,
// replaces OpenRouter/Veo — that key was deleted). POST
// https://api.meta.ai/v1/videos JSON {model,prompt,duration
// 4-30,ratio,resolution:'720p',reference_images:[{image_url}]},
// poll GET /v1/videos/{id}, MP4 via GET /v1/videos/{id}/content
// (auth required, so this endpoint proxies it as ?action=content).
// Cost $0.08/sec output (4s=$0.32, 8s=$0.64, 10s=$0.80, 30s=$2.40),
// audio + reference images included. OpenRouter path remains
// only as fallback when META_API_KEY is absent.
const META_VIDEO_URL = 'https://api.meta.ai/v1/videos';
const META_VIDEO_MODEL = process.env.META_VIDEO_MODEL || 'muse-video-2.0';
const META_DURATIONS = [4, 5, 6, 8]; // caps list; submit clamps 4-30
// Prompt room: Muse needs the scene, camera, sound AND the locks.
// The old 1200 cap forced the scene text out of the prompt.
const META_MAX_PROMPT = 3600;
const OPENROUTER_MAX_PROMPT = 1200;
function maxPrompt() { return metaVideo() ? META_MAX_PROMPT : OPENROUTER_MAX_PROMPT; }
// Asks Muse for its best finish. Meta has no quality setting (720p,
// 24 fps is the only output), so quality is asked for in words.
const META_QUALITY_SUFFIX = ' Highest-quality finish: crisp detail, fluid natural motion, stable faces and hands, consistent light.';
// Muse adds talking on its own unless told not to; the site adds the voice.
const NO_SPEECH_SUFFIX = ' No speech, mouths stay closed or react silently.';
// "Meta" in this file means Muse, bought from Meta or from fal.ai (see _muse.js).
function metaVideo() { return !!muse.museAuth(); }
function falVideo() { const m = muse.museAuth(); return !!m && m.provider === 'fal'; }
const FAL_JOB_PREFIX = 'fal.';
const IMAGE_URL_RE = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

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
function upstreamErrorStatus(status) {
  if (status === 401 || status === 403) return 503; // key refused
  // Clean error only, never the upstream body (it can name
  // providers/models). 402 = the account is out of credits.
  if (status === 402) return 402;
  if (status === 429) return 429;
  return 502;
}
function upstreamErrorName(status) {
  if (status === 401 || status === 403) return 'not-configured';
  if (status === 402) return 'paid_plan_required';
  if (status === 429) return 'limit';
  return 'unavailable';
}

async function handleSubmit(req, res, key) {
  const body = parseBody(req);
  if (!body) return send(res, 400, { error: 'bad-request' });
  let prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt || prompt.length > META_MAX_PROMPT) return send(res, 400, { error: 'bad-request' });
  const cap = maxPrompt();
  prompt = prompt.slice(0, cap);
  // Identity lock: appended server-side so no caller can forget it.
  // Audit fix: the old lock said "the same boy" for EVERY film (wrong
  // for girls / adults). It is now gender-neutral, and the client may
  // send a structured per-character lock (character_lock) built from
  // the Character Identity Profile; it is length-limited and stripped
  // of anything but plain text.
  if (body.identity_lock === true) {
    const custom = typeof body.character_lock === 'string'
      ? body.character_lock.replace(/[\u0000-\u001f<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_LOCK_CHARS)
      : '';
    const lock = custom
      ? ' ' + custom
      : ' IDENTITY LOCK: exactly the same person as in the first frame for the whole clip — same face, hair, skin tone and age,' +
        ' face fully uncovered (no mask, no helmet), wearing the exact same outfit in the same colours; no new outfit, no new accessories; other people never look like copies of the hero. Continue seamlessly from the first frame with no cut and no new character.';
    if (prompt.indexOf(lock.trim().slice(0, 60)) < 0) prompt = prompt.slice(0, cap - lock.length) + lock;
  }
  if (prompt.length + NO_TEXT_SUFFIX.length <= cap && !/no on-screen text/i.test(prompt)) prompt += NO_TEXT_SUFFIX;
  const duration = metaVideo()
    ? Math.min(30, Math.max(4, Math.round(Number(body.duration) || 8)))
    : (DURATIONS.indexOf(body.duration) >= 0 ? body.duration : DURATIONS[DURATIONS.length - 1]);
  const aspect = ASPECTS.indexOf(body.aspect_ratio) >= 0 ? body.aspect_ratio : '16:9';
  const withAudio = body.with_audio !== false;
  let image = null;
  if (body.image != null) {
    if (typeof body.image !== 'string' || body.image.length > MAX_IMAGE_CHARS) {
      return send(res, 400, { error: 'bad-request' });
    }
    const m = IMAGE_URL_RE.exec(body.image);
    if (!m) return send(res, 400, { error: 'bad-request' });
    image = body.image;
  }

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

  let payload;
  if (metaVideo()) {
    const refs = [];
    let lead = '';
    if (image) {
      refs.push({ image_url: image });
      lead = 'Open directly on @Image1 as the first frame. Keep the same child, face, outfit, colours and art style as @Image1 throughout. ';
    }
    // Optional clear picture of the hero, so the face holds in wide shots.
    if (typeof body.character_image === 'string' && IMAGE_URL_RE.test(body.character_image) && body.character_image.length <= MAX_IMAGE_CHARS) {
      refs.push({ image_url: body.character_image });
      lead += '@Image' + refs.length + ' is only a character reference for the same hero\'s face and outfit; never show it as a shot. ';
    }
    if (typeof body.last_image === 'string' && IMAGE_URL_RE.test(body.last_image) && body.last_image.length <= MAX_IMAGE_CHARS) {
      refs.push({ image_url: body.last_image });
      lead += 'End on @Image' + refs.length + '. ';
    }
    const promptSuffix = (body.speech === true || /no speech/i.test(prompt) ? '' : NO_SPEECH_SUFFIX) + (withAudio ? '' : ' No music.') + META_QUALITY_SUFFIX;
    // Final budget check AFTER lead/locks/suffixes are known: trim the
    // scene text, never the identity lead or the suffix rules, so the
    // assembled prompt can never exceed Muse's working limit and get
    // its locks cut off upstream.
    const sceneBudget = Math.max(0, META_MAX_PROMPT - lead.length - promptSuffix.length);
    const scenePrompt = prompt.length > sceneBudget ? prompt.slice(0, sceneBudget) : prompt;
    payload = {
      model: META_VIDEO_MODEL,
      prompt: lead + scenePrompt + promptSuffix,
      duration: duration,
      ratio: aspect,
      resolution: '720p',
    };
    if (refs.length) payload.reference_images = refs;
    if (falVideo()) {
      payload = {
        prompt: payload.prompt, duration: duration, resolution: '720p', aspect_ratio: aspect,
        reference_image_urls: refs.map(function (r) { return r.image_url; }),
      };
    }
  } else {
    payload = {
      model: MODEL_ID,
      prompt: prompt,
      duration: duration,
      resolution: RESOLUTION,
      aspect_ratio: aspect,
    };
    if (MODEL_HAS_AUDIO) payload.generate_audio = withAudio;
    if (Number.isInteger(body.seed) && body.seed >= 0 && body.seed <= 2147483647) payload.seed = body.seed;
    if (image) {
      payload.frame_images = [{ type: 'image_url', image_url: { url: image }, frame_type: 'first_frame' }];
    }
    if (typeof body.last_image === 'string' && FRAME_TYPES.indexOf('last_frame') >= 0 && IMAGE_URL_RE.test(body.last_image) && body.last_image.length <= MAX_IMAGE_CHARS) {
      payload.frame_images = (payload.frame_images || []).concat([{ type: 'image_url', image_url: { url: body.last_image }, frame_type: 'last_frame' }]);
    }
  }
  try {
    let upstream;
    for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 60000);
    try {
      upstream = await fetch(falVideo() ? muse.FAL_VIDEO_SUBMIT : metaVideo() ? META_VIDEO_URL : PROVIDER_URL, {
        method: 'POST',
        headers: metaVideo()
          ? Object.assign({ 'Content-Type': 'application/json', Authorization: muse.authHeader(muse.museAuth()) }, falVideo() ? muse.FAL_PRIVACY : {})
          : {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + key,
              'HTTP-Referer': 'https://ekiddy.com',
              'X-Title': 'ekiddy',
            },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } catch (err) {
      if (attempt === 1) throw err;
      upstream = null;
    } finally {
      clearTimeout(timer);
    }
    // Never resubmit after ANY upstream response: a 5xx can mean the
    // job was created but its reply was lost, and a second POST would
    // charge the same clip twice. Retry only when no response arrived
    // at all (network error / timeout before the request was sent).
    if (upstream) break;
    if (attempt === 0) await new Promise(function (r) { setTimeout(r, 1500); });
    }
    if (!upstream || !upstream.ok) {
      const st = upstream ? upstream.status : 502;
      let reason = '';
      if (upstream) { try { reason = (await upstream.text()).slice(0, 300); } catch (e) { /* ignore */ } }
      console.error('video service submit HTTP', st, reason.replace(/LLM_[A-Za-z0-9_-]+/g, '[redacted]'));
      // A failed submit made no clip: give the caller's daily slot back.
      entry.count = Math.max(0, entry.count - 1);
      perIp.set(ip, entry);
      if (!upstream) return send(res, 502, { error: 'unavailable' });
      const real = falVideo() ? muse.falErrorStatus(st, reason) : st;
      return send(res, upstreamErrorStatus(real), { error: upstreamErrorName(real) });
    }
    const data = await upstream.json();
    if (falVideo() && data && typeof data.request_id === 'string') data.id = FAL_JOB_PREFIX + data.request_id;
    if (!data || typeof data.id !== 'string' || !ID_RE.test(data.id)) {
      return send(res, 502, { error: 'unavailable' });
    }
    globalCount += 1;
    return send(res, 200, { job_id: data.id });
  } catch (e) {
    console.error('video service submit error', e && e.name ? e.name : 'unknown');
    return send(res, 502, { error: 'unavailable' });
  }
}

// fal: status first, then the result, which holds a public link to the clip.
async function handleFalStatus(res, requestId) {
  const base = 'https://queue.fal.run/' + muse.FAL_VIDEO_APP + '/requests/' + encodeURIComponent(requestId);
  const get = async function (url) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 25000);
    try { return await fetch(url, { headers: { Authorization: muse.authHeader(muse.museAuth()) }, signal: controller.signal }); }
    finally { clearTimeout(timer); }
  };
  const failed = function (text) {
    console.error('video job failed', String(text || 'unknown').slice(0, 200));
    return send(res, 200, { status: 'failed', reason: /content_policy|moderation|safety/i.test(String(text)) ? 'refused' : 'failed' });
  };
  try {
    const st = await get(base + '/status');
    if (!st.ok) {
      console.error('video service status HTTP', st.status);
      return send(res, upstreamErrorStatus(st.status), { error: upstreamErrorName(st.status) });
    }
    const s = await st.json();
    if (s.status === 'IN_QUEUE') return send(res, 200, { status: 'pending' });
    if (s.status === 'IN_PROGRESS') return send(res, 200, { status: 'generating' });
    if (s.status !== 'COMPLETED') return send(res, 502, { error: 'unavailable' });
    const r = await get(base);
    if (!r.ok) {
      const text = await r.text();
      // A refused or invalid request is final; anything else is worth another look.
      if (r.status === 400 || r.status === 422 || s.error) return failed(text || s.error);
      return send(res, upstreamErrorStatus(r.status), { error: upstreamErrorName(r.status) });
    }
    const out = await r.json();
    const link = out && out.video && typeof out.video.url === 'string' ? out.video.url : '';
    if (!/^https:\/\//.test(link)) return failed(s.error || 'no clip in the result');
    return send(res, 200, { status: 'completed', progress: 100, video_url: link });
  } catch (e) {
    console.error('video service status error', e && e.name ? e.name : 'unknown');
    return send(res, 502, { error: 'unavailable' });
  }
}

async function handleStatus(req, res, key) {
  const url = new URL(req.url || '', 'http://localhost');
  const id = url.searchParams.get('id') || '';
  if (!ID_RE.test(id)) return send(res, 400, { error: 'bad-request' });
  if (falVideo()) {
    if (id.indexOf(FAL_JOB_PREFIX) !== 0) return send(res, 400, { error: 'bad-request' });
    return handleFalStatus(res, id.slice(FAL_JOB_PREFIX.length));
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 30000);
    let upstream;
    try {
      upstream = await fetch((metaVideo() ? META_VIDEO_URL : PROVIDER_URL) + '/' + encodeURIComponent(id), {
        method: 'GET',
        headers: metaVideo()
          ? { Authorization: muse.authHeader(muse.museAuth()) }
          : {
              Authorization: 'Bearer ' + key,
              'HTTP-Referer': 'https://ekiddy.com',
              'X-Title': 'ekiddy',
            },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
    if (!upstream.ok) {
      console.error('video service status HTTP', upstream.status);
      const mapped = upstreamErrorStatus(upstream.status);
      return send(res, mapped, { error: upstreamErrorName(upstream.status) });
    }
    const data = await upstream.json();
    const status = data && typeof data.status === 'string' ? data.status : '';
    if (status === 'completed') {
      const out = { status: 'completed', progress: 100 };
      const urls = Array.isArray(data.urls) ? data.urls : [];
      // Meta content needs the key, so hand the browser our own
      // proxy URL (absolute, same host that served this status).
      const host = req.headers && req.headers.host;
      const videoUrl = metaVideo()
        ? (host ? (req.headers['x-forwarded-proto'] === 'http' ? 'http://' : 'https://') + host : '') + '/api/generate-video-openrouter?action=content&id=' + encodeURIComponent(id)
        : (typeof urls[0] === 'string' ? urls[0] : '');
      if (videoUrl) {
        out.video_url = videoUrl;
      } else {
        // Seen live (5 Dec 2026): a job can report "completed" a moment
        // before its download link is attached. Tell the site to keep
        // polling instead of failing the whole film; the site's own
        // timeout still ends a clip that never gets a link.
        return send(res, 200, { status: 'generating', progress: 99 });
      }
      if (data.usage && typeof data.usage.cost === 'number') out.cost = data.usage.cost;
      return send(res, 200, out);
    }
    if (status === 'failed' || status === 'cancelled') {
      const err = data.error && typeof data.error === 'object' ? data.error : {};
      console.error('video job failed', String(err.code || 'unknown').slice(0, 80));
      return send(res, 200, { status: 'failed', reason: err.code === 'content_policy_violation' ? 'refused' : 'failed' });
    }
    if (status === 'expired') {
      return send(res, 200, { status: 'failed', error: 'expired' });
    }
    if (status === 'pending' || status === 'in_progress' || status === 'queued') {
      return send(res, 200, { status: status === 'in_progress' ? 'generating' : 'pending' });
    }
    return send(res, 502, { error: 'unavailable' });
  } catch (e) {
    console.error('video service status error', e && e.name ? e.name : 'unknown');
    return send(res, 502, { error: 'unavailable' });
  }
}

async function handleContent(req, res) {
  const url = new URL(req.url || '', 'http://localhost');
  const id = url.searchParams.get('id') || '';
  if (!ID_RE.test(id) || !metaVideo() || falVideo()) return send(res, 400, { error: 'bad-request' });
  try {
    const upstream = await fetch(META_VIDEO_URL + '/' + encodeURIComponent(id) + '/content', {
      method: 'GET',
      headers: { Authorization: muse.authHeader(muse.museAuth()) },
    });
    if (!upstream.ok) return send(res, 502, { error: 'unavailable' });
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'video/mp4');
    const size = upstream.headers && upstream.headers.get('content-length');
    if (size) res.setHeader('Content-Length', size);
    // Streamed, not buffered: the host refuses buffered replies over
    // 4.5 MB, which a 720p clip can exceed.
    res.status(200);
    await new Promise(function (resolve, reject) {
      const body = Readable.fromWeb(upstream.body);
      body.on('error', reject);
      res.on('error', reject);
      res.on('finish', resolve);
      res.on('close', resolve);
      body.pipe(res);
    });
  } catch (e) {
    console.error('video content proxy error', e && e.name ? e.name : 'unknown');
    if (res.headersSent) return res.destroy(e);
    return send(res, 502, { error: 'unavailable' });
  }
}

// Free check (lists models, makes nothing): is the Muse key accepted?
// Only a clear refusal counts as "not ready"; a hiccup does not.
let keyCheck = { at: 0, ok: true };
async function metaKeyAccepted() {
  if (Date.now() - keyCheck.at < 60000) return keyCheck.ok;
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, 8000);
  try {
    const auth = muse.museAuth();
    const fal = auth.provider === 'fal';
    const r = await fetch(fal ? muse.FAL_KEY_CHECK : muse.META_KEY_CHECK, { headers: { Authorization: muse.authHeader(auth) }, signal: controller.signal });
    // A fal key may be limited to making media, so only 401 means refused there.
    keyCheck = { at: Date.now(), ok: r.status !== 401 && (fal || r.status !== 403) };
  } catch (e) { return keyCheck.ok; } finally { clearTimeout(timer); }
  return keyCheck.ok;
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return send(res, 200, { ok: true });
  const key = process.env[KEY_ENV];
  if (!key && !metaVideo()) return send(res, 503, { error: 'not-configured' });
  if (req.method === 'POST') return handleSubmit(req, res, key);
  if (req.method === 'GET') {
    const url = new URL(req.url || '', 'http://localhost');
    if (url.searchParams.get('action') === 'status') return handleStatus(req, res, key);
    if (url.searchParams.get('action') === 'content') return handleContent(req, res);
    if (url.searchParams.get('action') === 'capabilities') {
      if (metaVideo()) {
        return send(res, 200, { has_audio: true, durations: META_DURATIONS, duration_range: [4, 30], aspects: ASPECTS, frame_types: ['first_frame', 'last_frame'], max_prompt: META_MAX_PROMPT, ready: await metaKeyAccepted() });
      }
      return send(res, 200, { has_audio: MODEL_HAS_AUDIO, durations: DURATIONS, aspects: ASPECTS, frame_types: FRAME_TYPES, max_prompt: 1200 });
    }
    return send(res, 400, { error: 'bad-request' });
  }
  return send(res, 405, { error: 'bad-request' });
};
module.exports.metaVideo = metaVideo;
