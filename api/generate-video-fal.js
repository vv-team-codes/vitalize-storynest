/* ekiddy video service for the Superhero animated movie (prepared 19 Dec 2026).
 *
 * Server-side only (Vercel). Same contract as generate-video-openrouter.js,
 * so the site never sees a provider, a model or a key:
 *   POST /api/generate-video-fal  {prompt, image, duration, aspect_ratio,
 *        with_audio, negative_prompt?, seed?}          -> {job_id}
 *   GET  /api/generate-video-fal?action=status&id=<job_id>
 *        -> {status: pending|generating|completed|failed, video_url?, error?}
 *   GET  /api/generate-video-fal?action=capabilities
 *        -> {has_audio, durations, aspects, max_prompt, model}
 *
 * Providers (picked by which key is set; Kling direct wins if both are set):
 *
 * A) Kling direct (klingai.com developer API):
 *   KLING_API_KEY                  an API key (sent as a Bearer token), OR
 *   KLING_ACCESS_KEY + KLING_SECRET_KEY   the older key pair (signed into a short JWT here)
 *   KLING_MODEL      default kling-v2-1 (check the model list in your Kling console)
 *   KLING_MODE       std (default) or pro
 *   KLING_API_BASE   default https://api-singapore.klingai.com
 *   Kling clips are 5 or 10 seconds; the movie uses 5.
 *
 * B) fal.ai queue API (one key, many video models). The model is
 * switched with an environment variable, no code change:
 *   FAL_KEY            the fal.ai API key (Vercel > Settings > Environment Variables)
 *   FAL_VIDEO_MODEL    one of the keys in MODELS below (default kling-v3-turbo-std)
 *   FAL_VIDEO_PER_IP_DAY_LIMIT   clips per IP per day (default 30, about 2 movies)
 *   FAL_VIDEO_GLOBAL_DAY_LIMIT   clips per day for the whole site (default 140, about 10 movies)
 * Without FAL_KEY this endpoint answers 503 and the movie button says the
 * movie maker is not ready.
 *
 * Model inputs were checked against fal's published OpenAPI schemas on
 * 19 Dec 2026 (https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=...).
 * Prices are fal's listed rates on that day; check fal.ai/pricing.
 */
'use strict';

const QUEUE = 'https://queue.fal.run/';
const crypto = require('crypto');

// ---- Kling direct ----------------------------------------------------
const KLING_BASE = (process.env.KLING_API_BASE || 'https://api-singapore.klingai.com').replace(/\/$/, '');
const KLING_MODEL = process.env.KLING_MODEL || 'kling-v2-1';
const KLING_MODE = process.env.KLING_MODE === 'pro' ? 'pro' : 'std';
const KLING_DURATIONS = [5, 10];
const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
function klingAuth() {
  if (process.env.KLING_API_KEY) return 'Bearer ' + process.env.KLING_API_KEY;
  const ak = process.env.KLING_ACCESS_KEY; const sk = process.env.KLING_SECRET_KEY;
  if (!ak || !sk) return '';
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: ak, exp: now + 1800, nbf: now - 5 }));
  const sig = b64url(crypto.createHmac('sha256', sk).update(head + '.' + body).digest());
  return 'Bearer ' + head + '.' + body + '.' + sig;
}
function klingInput(b) {
  const input = {
    model_name: KLING_MODEL,
    mode: KLING_MODE,
    image: String(b.image).replace(/^data:image\/[a-z]+;base64,/, ''),
    prompt: b.prompt.slice(0, 2500),
    duration: String(KLING_DURATIONS.reduce((x, d) => (Math.abs(d - (Number(b.duration) || 5)) < Math.abs(x - (Number(b.duration) || 5)) ? d : x), 5)),
  };
  if (b.negative_prompt) input.negative_prompt = String(b.negative_prompt).slice(0, 2500);
  return input;
}
const kling = {
  async submit(b) {
    const up = await fetch(KLING_BASE + '/v1/videos/image2video', {
      method: 'POST', headers: { Authorization: klingAuth(), 'Content-Type': 'application/json' }, body: JSON.stringify(klingInput(b)),
    });
    const d = await up.json().catch(() => null);
    if (!up.ok || !d || d.code !== 0 || !d.data || !d.data.task_id) return { error: up.ok ? 502 : up.status, code: d && d.code };
    return { id: 'kling~' + d.data.task_id };
  },
  async status(taskId) {
    const up = await fetch(KLING_BASE + '/v1/videos/image2video/' + encodeURIComponent(taskId), { headers: { Authorization: klingAuth() } });
    const d = await up.json().catch(() => null);
    if (!up.ok || !d || !d.data) return { error: up.ok ? 502 : up.status };
    const st = d.data.task_status;
    if (st === 'submitted') return { status: 'pending' };
    if (st === 'processing') return { status: 'generating' };
    if (st === 'succeed') {
      const v = d.data.task_result && d.data.task_result.videos && d.data.task_result.videos[0];
      return v && v.url ? { status: 'completed', url: v.url } : { status: 'failed' };
    }
    return { status: 'failed' };
  },
};
const provider = () => (klingAuth() ? 'kling' : process.env.FAL_KEY ? 'fal' : '');

const MODELS = {
  // Kling 3 Turbo Standard: 720p, 3-15 s, native sound. About $0.112 per second.
  'kling-v3-turbo-std': {
    id: 'fal-ai/kling-video/v3/turbo/standard/image-to-video',
    durations: [3, 4, 5, 6, 7, 8, 9, 10], durationFormat: 'number-string', hasAudio: true,
    audioToggle: false, negative: false, aspect: false, seed: false,
  },
  // Kling 3 Turbo Pro: 1080p, 3-15 s. About $0.14 per second.
  'kling-v3-turbo-pro': {
    id: 'fal-ai/kling-video/v3/turbo/pro/image-to-video',
    durations: [3, 4, 5, 6, 7, 8, 9, 10], durationFormat: 'number-string', hasAudio: true,
    audioToggle: false, negative: false, aspect: false, seed: false,
  },
  // Google Veo 3.1 Fast: 720p/1080p, 4/6/8 s, sound on or off.
  // About $0.15 per second with sound, $0.10 without.
  'veo31-fast': {
    id: 'fal-ai/veo3.1/fast/image-to-video',
    durations: [4, 6, 8], durationFormat: 'seconds-s', hasAudio: true,
    audioToggle: true, negative: true, aspect: true, seed: true,
  },
  // Google Veo 3.1 Lite: cheaper Veo, 720p/1080p, 4/6/8 s.
  'veo31-lite': {
    id: 'fal-ai/veo3.1/lite/image-to-video',
    durations: [4, 6, 8], durationFormat: 'seconds-s', hasAudio: true,
    audioToggle: true, negative: true, aspect: true, seed: true,
  },
};

const MODEL_KEY = MODELS[process.env.FAL_VIDEO_MODEL] ? process.env.FAL_VIDEO_MODEL : 'kling-v3-turbo-std';
const PER_IP_DAY_LIMIT = Number(process.env.FAL_VIDEO_PER_IP_DAY_LIMIT) || 30;
const GLOBAL_DAY_LIMIT = Number(process.env.FAL_VIDEO_GLOBAL_DAY_LIMIT) || 140;
const RESOLUTION = process.env.FAL_VIDEO_RESOLUTION || '720p';
const MAX_PROMPT = 1500;
const MAX_IMAGE_CHARS = 4000000;
const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const JOB_RE = /^([a-z0-9-]{2,40})~([A-Za-z0-9_-]{4,80})$/;
const NO_TEXT = ' No on-screen text, subtitles, letters or logos.';
const DEFAULT_NEGATIVE = 'morphing face, changing face, extra fingers, distorted hands, flicker, warping, text, subtitles, watermark, logo, blood, injury, weapons, scary, horror';

// In-memory counters (best effort on serverless; a cold start resets them).
let day = new Date().toISOString().slice(0, 10);
let globalCount = 0;
const perIp = new Map();
function countAllowed(ip) {
  const t = new Date().toISOString().slice(0, 10);
  if (t !== day) { day = t; globalCount = 0; perIp.clear(); }
  const n = perIp.get(ip) || 0;
  if (globalCount >= GLOBAL_DAY_LIMIT || n >= PER_IP_DAY_LIMIT) return false;
  globalCount++; perIp.set(ip, n + 1);
  return true;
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
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { return null; } }
  return b && typeof b === 'object' ? b : null;
}
const clean = (s, max) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
// Status/result URLs use the app id (first two path parts), not the sub-path.
const appBase = (modelId) => modelId.split('/').slice(0, 2).join('/');
const nearest = (want, list) => list.reduce((b, d) => (Math.abs(d - want) < Math.abs(b - want) ? d : b), list[0]);
function upstreamError(status) {
  if (status === 402 || status === 403) return [402, 'paid_plan_required'];
  if (status === 429) return [429, 'limit'];
  if (status === 422) return [422, 'refusal'];
  return [502, 'unavailable'];
}

/** Request body for one model, from the site's neutral request. */
function buildInput(m, b) {
  const duration = nearest(Number(b.duration) || 6, m.durations);
  const input = {
    prompt: b.prompt,
    image_url: b.image,
    duration: m.durationFormat === 'seconds-s' ? duration + 's' : String(duration),
  };
  if (m.audioToggle) input.generate_audio = b.with_audio !== false;
  if (m.aspect) input.aspect_ratio = b.aspect_ratio === '9:16' ? '9:16' : '16:9';
  if (m.audioToggle) input.resolution = RESOLUTION;
  if (m.negative) input.negative_prompt = b.negative_prompt || DEFAULT_NEGATIVE;
  if (m.seed && Number.isInteger(b.seed)) input.seed = b.seed;
  return input;
}

async function handleSubmit(req, res, key) {
  const b = parseBody(req);
  if (!b) return send(res, 400, { error: 'bad-request' });
  let prompt = clean(b.prompt, MAX_PROMPT);
  const image = typeof b.image === 'string' ? b.image : '';
  if (!prompt || !image || image.length > MAX_IMAGE_CHARS || !IMAGE_RE.test(image)) return send(res, 400, { error: 'bad-request' });
  if (!/no on-screen text/i.test(prompt) && prompt.length + NO_TEXT.length <= MAX_PROMPT) prompt += NO_TEXT;
  if (!countAllowed(clientIp(req))) return send(res, 429, { error: 'limit' });
  if (provider() === 'kling') {
    try {
      const out = await kling.submit({ ...b, prompt, image, negative_prompt: clean(b.negative_prompt, 600) || DEFAULT_NEGATIVE });
      if (out.error) { console.error('kling submit', out.error, out.code); const [st, name] = upstreamError(out.error); return send(res, st, { error: name }); }
      return send(res, 200, { job_id: out.id });
    } catch (e) { console.error('kling submit error', e && e.name); return send(res, 502, { error: 'unavailable' }); }
  }
  const m = MODELS[MODEL_KEY];
  const input = buildInput(m, { ...b, prompt, image, negative_prompt: clean(b.negative_prompt, 600) });
  try {
    const up = await fetch(QUEUE + m.id, {
      method: 'POST',
      headers: { Authorization: 'Key ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!up.ok) {
      console.error('fal submit HTTP', up.status);
      const [st, name] = upstreamError(up.status);
      return send(res, st, { error: name });
    }
    const d = await up.json();
    if (!d || typeof d.request_id !== 'string') return send(res, 502, { error: 'unavailable' });
    return send(res, 200, { job_id: MODEL_KEY + '~' + d.request_id });
  } catch (e) {
    console.error('fal submit error', e && e.name);
    return send(res, 502, { error: 'unavailable' });
  }
}

async function handleStatus(req, res, key, id) {
  const mm = JOB_RE.exec(id || '');
  if (mm && mm[1] === 'kling') {
    try {
      const out = await kling.status(mm[2]);
      if (out.error) { const [st, name] = upstreamError(out.error); return send(res, st, { error: name }); }
      return send(res, 200, out.status === 'completed' ? { status: 'completed', progress: 100, video_url: out.url } : { status: out.status });
    } catch (e) { return send(res, 502, { error: 'unavailable' }); }
  }
  if (!mm || !MODELS[mm[1]]) return send(res, 400, { error: 'bad-request' });
  const base = QUEUE + appBase(MODELS[mm[1]].id) + '/requests/' + encodeURIComponent(mm[2]);
  const auth = { Authorization: 'Key ' + key };
  try {
    const st = await fetch(base + '/status', { headers: auth });
    if (!st.ok) { const [code, name] = upstreamError(st.status); return send(res, code, { error: name }); }
    const s = await st.json();
    if (s.status === 'IN_QUEUE') return send(res, 200, { status: 'pending' });
    if (s.status === 'IN_PROGRESS') return send(res, 200, { status: 'generating' });
    if (s.status !== 'COMPLETED') return send(res, 200, { status: 'failed' });
    const r = await fetch(base, { headers: auth });
    if (!r.ok) {
      // A safety refusal shows up here (422) once the job has run.
      return send(res, 200, { status: 'failed', error: r.status === 422 ? 'refusal' : 'failed' });
    }
    const out = await r.json();
    const url = out && out.video && typeof out.video.url === 'string' ? out.video.url : '';
    if (!url) return send(res, 200, { status: 'failed' });
    return send(res, 200, { status: 'completed', progress: 100, video_url: url });
  } catch (e) {
    console.error('fal status error', e && e.name);
    return send(res, 502, { error: 'unavailable' });
  }
}

const handler = async function (req, res) {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url, 'http://x');
  const action = url.searchParams.get('action');
  const m = MODELS[MODEL_KEY];
  const which = provider();
  if (req.method === 'GET' && action === 'capabilities') {
    if (which === 'kling') return send(res, 200, { has_audio: false, durations: KLING_DURATIONS, aspects: ['16:9'], max_prompt: MAX_PROMPT, model: 'kling:' + KLING_MODEL, ready: true });
    return send(res, 200, { has_audio: m.hasAudio, durations: m.durations, aspects: ['16:9', '9:16'], max_prompt: MAX_PROMPT, model: MODEL_KEY, ready: which === 'fal' });
  }
  if (!which) return send(res, 503, { error: 'not-configured' });
  const key = process.env.FAL_KEY || '';
  if (req.method === 'GET' && action === 'status') return handleStatus(req, res, key, url.searchParams.get('id'));
  if (req.method === 'POST') return handleSubmit(req, res, key);
  return send(res, 405, { error: 'method' });
};

module.exports = handler;
module.exports.MODELS = MODELS;
module.exports.buildInput = buildInput;
module.exports.klingInput = klingInput;
module.exports.klingAuth = klingAuth;
