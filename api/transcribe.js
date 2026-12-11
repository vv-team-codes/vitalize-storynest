/* StoryNest caption verification — server-side only.
 *
 * Runs speech recognition on a GENERATED narration line so captions
 * can be checked against what was actually spoken:
 *   POST /api/transcribe { audio_base64, mime?, language? }
 *   -> { text, language, words: [{ text, start, end }] }
 * The site compares this with the approved script (word error rate)
 * and, when the speech service returned no alignment, uses these word
 * timestamps for caption timing. Captions always show the SCRIPT text,
 * never the raw recognition text.
 *
 * Provider: ElevenLabs Speech-to-Text (model scribe_v1), using the same
 * ELEVENLABS_API_KEY as /api/narrate. Key is server-side only.
 * Limits (env-configurable): TRANSCRIBE_DAY_LIMIT requests/day global,
 * TRANSCRIBE_PER_IP_DAY_LIMIT per IP. In-memory, best effort.
 */
'use strict';

const PROVIDER_URL = 'https://api.elevenlabs.io/v1/speech-to-text';
const MODEL_ID = process.env.TRANSCRIBE_MODEL_ID || 'scribe_v1';
const KEY_ENV = 'ELEVENLABS_API_KEY';
const MAX_AUDIO_B64 = 2000000; // ~1.5 MB of audio — one dialogue line
const DAY_LIMIT = Number(process.env.TRANSCRIBE_DAY_LIMIT) || 200;
const PER_IP_DAY_LIMIT = Number(process.env.TRANSCRIBE_PER_IP_DAY_LIMIT) || 40;
const LANGS = { en: 'eng', english: 'eng', ta: 'tam', tamil: 'tam' };

let day = new Date().toISOString().slice(0, 10);
let count = 0;
const perIp = new Map();

function send(res, status, obj) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  res.status(status).json(obj);
}

function clientIp(req) {
  const fwd = req.headers && req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function normaliseWords(data) {
  const words = Array.isArray(data && data.words) ? data.words : [];
  return words
    .filter(function (w) { return w && w.type !== 'spacing' && w.type !== 'audio_event' && typeof w.text === 'string' && w.text.trim(); })
    .map(function (w) { return { text: w.text.trim(), start: Number(w.start) || 0, end: Number(w.end) || Number(w.start) || 0 }; });
}

async function handler(req, res) {
  if (req.method === 'OPTIONS') return send(res, 200, { ok: true });
  if (req.method !== 'POST') return send(res, 405, { error: 'bad-request' });
  const key = process.env[KEY_ENV];
  if (!key) return send(res, 503, { error: 'not-configured' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { return send(res, 400, { error: 'bad-request' }); }
  }
  const b64 = body && typeof body.audio_base64 === 'string' ? body.audio_base64 : '';
  if (!b64 || b64.length > MAX_AUDIO_B64 || !/^[A-Za-z0-9+/=]+$/.test(b64)) return send(res, 400, { error: 'bad-request' });
  const mime = body && typeof body.mime === 'string' && /^audio\/[a-z0-9.+-]+$/.test(body.mime) ? body.mime : 'audio/mpeg';
  const lang = LANGS[(body && typeof body.language === 'string' ? body.language : '').toLowerCase()] || '';

  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; count = 0; perIp.clear(); }
  const ip = clientIp(req);
  const n = perIp.get(ip) || 0;
  if (count >= DAY_LIMIT || n >= PER_IP_DAY_LIMIT) return send(res, 429, { error: 'limit' });
  perIp.set(ip, n + 1);

  const form = new FormData();
  form.append('model_id', MODEL_ID);
  form.append('timestamps_granularity', 'word');
  form.append('tag_audio_events', 'false');
  if (lang) form.append('language_code', lang);
  form.append('file', new Blob([Buffer.from(b64, 'base64')], { type: mime }), 'line.mp3');

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 45000);
    try {
      const upstream = await fetch(PROVIDER_URL, { method: 'POST', headers: { 'xi-api-key': key }, body: form, signal: controller.signal });
      if (upstream.ok) {
        const data = await upstream.json();
        count += 1;
        return send(res, 200, { text: typeof data.text === 'string' ? data.text : '', language: data.language_code || lang || '', words: normaliseWords(data) });
      }
      console.error('transcribe upstream HTTP', upstream.status);
      if (upstream.status === 402) return send(res, 402, { error: 'paid_plan_required' });
      if (upstream.status < 500 && upstream.status !== 429) return send(res, 502, { error: 'unavailable' });
    } catch (e) {
      console.error('transcribe error', e && e.name ? e.name : 'unknown');
    } finally {
      clearTimeout(timer);
    }
    if (attempt === 0) await new Promise(function (r) { setTimeout(r, 1500); });
  }
  return send(res, 502, { error: 'unavailable' });
}

module.exports = handler;
module.exports._internals = { normaliseWords: normaliseWords };
