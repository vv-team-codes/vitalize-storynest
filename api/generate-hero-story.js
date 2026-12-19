/* ekiddy hero story writer — server-side only (18 Dec 2026).
 *
 * Writes ONE cinematic superhero storybook (max 12 pages, 2 pictures
 * per page) for a chosen theme, as structured JSON the site turns
 * into pictures and a print PDF (src/engines/heroThemeBook.ts).
 * Original characters only: inspired by the kinds of rescues in
 * superhero films, never their names, characters, costumes or plots.
 *
 * POST { theme: {label, heroTitle, powerLine, setting, beats[]}, keyMoments?: [{page,title,stage,scene,camera,lighting}] (19 Dec 2026),
 *        gender, age, pages (<=12) }
 *   -> { story: {title, subtitle, villain, cast[], cover, back, pages[]}, model }
 * The child's name is NEVER sent: the story uses the {name} placeholder,
 * filled in by the site.
 * GET ?action=models -> which candidate chat models the key can use
 * (no key value is ever returned).
 *
 * Key: OPENAI_API_KEY from the Vercel environment only.
 * Limits (best-effort, in-memory): 8/IP/day, 80/day global, 3 s gap.
 */
'use strict';

const URL_CHAT = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_MODELS = ['gpt-6.1-sol', 'gpt-6', 'gpt-5.2', 'gpt-5.1', 'gpt-5', 'gpt-4.1', 'gpt-4o', 'gpt-4o-mini'];
const MODELS = (process.env.OPENAI_HERO_STORY_MODELS || '').split(',').map((s) => s.trim()).filter(Boolean);
const GLOBAL_DAY_LIMIT = 80;
const PER_IP_DAY_LIMIT = 8;
const GAP_MS = 3000;

let day = new Date().toISOString().slice(0, 10);
let globalCount = 0;
const perIp = new Map();
let workingModel = null; // first model that answered well (per instance)

function send(res, status, obj) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  res.status(status).json(obj);
}
function clientIp(req) {
  const fwd = req.headers && req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}
const str = (v, max) => (typeof v === 'string'
  ? v.replace(/[\u2014\u2013]/g, ' - ').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E]/g, '').replace(/ {2,}/g, ' ').trim().slice(0, max)
  : '');

const SYSTEM = [
  'You are an award-winning children\'s author and film storyboard artist. You write cinematic, realistic superhero picture books for readers aged 5 to 15.',
  'The hero is a real child from an uploaded photo, written as {name} (keep the literal placeholder {name} everywhere; never invent a name for the hero).',
  'Write 100% ORIGINAL stories: inspired by the kinds of earth-saving rescues in superhero films, but NEVER use or hint at any existing superhero, villain, team, city, costume, catchphrase or plot (no Marvel, DC, Avengers, Justice League or similar).',
  'Action, danger and a villain are welcome (big disasters, a misguided villain, a runaway machine), but nobody is ever badly hurt, no blood, no killing, no guns or knives; the hero wins with courage, cleverness and kindness, and villains may change their ways.',
  'Story shape: ordinary life and kindness -> the power arrives -> transformation into the suit -> the problem grows -> the hero helps people -> a setback or doubt -> a clever comeback -> an epic climax -> rescue and celebration -> a quiet heartfelt ending.',
  'Every page: a narration of 95 to 130 words (vivid, emotional, varied sentence lengths, real story not a summary), one spoken line, and TWO pictures: "wide" = a big cinematic action frame, "close" = an emotional close-up of the hero\'s face.',
  'For each picture give: scene (who, where, what happens; always name {name} if the hero is visible), acting (precise facial expression and body language that fits THIS moment; vary emotions across the book: wonder, fear, determination, effort, tenderness, sadness, joy, pride), camera (shot size, angle), light (light and colour), outfit ("everyday", "transforming" or "suit"). The hero wears everyday clothes until the transformation page, then the suit.',
  'Reply with JSON only.',
].join(' ');

function userPrompt(b) {
  return [
    `Theme: ${b.label}. Hero title: ${b.heroTitle}. Power: {name} ${b.powerLine}. Setting: ${b.setting}.`,
    `The hero is a ${b.age}-year-old ${b.gender}; use ${b.gender === 'girl' ? 'she/her' : 'he/him'}.`,
    `Outline to expand (you may add scenes): ${b.beats.map((x, i) => `${i + 1}. ${x}`).join(' ')}`,
    ...(b.keyMoments.length ? [
      'KEY CINEMATIC MOMENTS (from the book designer; the story MUST build to them and stage them on these exact pages, with the page\'s "wide" picture showing that moment and its camera and light copied from here, and the narration telling what happens in it):',
      ...b.keyMoments.map((k) => `Page ${k.page} - "${k.title}" (${k.stage}): ${k.scene} Camera: ${k.camera} Light: ${k.lighting}`),
      'Use the moment titles (or close to them) as those pages\' headings. Keep the hero a real child of the stated age in these moments: brave and strong, but with a child\'s body and feelings.',
    ] : []),
    ...(b.writerNote ? [`PICTURE RULES FOR THIS THEME (every page, every picture): ${b.writerNote}`] : []),
    `Write exactly ${b.pages} pages.`,
    'JSON shape: {"title": string with {name}, "subtitle": string, "villain": string or "" (one-line visual description of an original villain or runaway machine, repeated for consistency), "cast": [one-line visual descriptions of recurring characters, including the villain], "cover": picture, "back": picture plus "blurb" (2-3 sentences), "pages": [{"heading": string, "narration": string, "dialogue": string in double quotes, "wide": picture, "close": picture}]}',
    'picture = {"scene": string, "acting": string, "camera": string, "light": string, "outfit": "everyday"|"transforming"|"suit"}.',
  ].join('\n');
}

const OUTFITS = ['everyday', 'transforming', 'suit'];
function cleanPicture(p, fallbackOutfit) {
  if (!p || typeof p !== 'object') return null;
  const scene = str(p.scene, 700);
  const acting = str(p.acting, 400);
  if (!scene || !acting) return null;
  return {
    scene, acting,
    camera: str(p.camera, 200) || 'cinematic medium shot',
    light: str(p.light, 200) || 'cinematic film lighting',
    outfit: OUTFITS.indexOf(p.outfit) >= 0 ? p.outfit : fallbackOutfit,
  };
}
function validate(data, pages) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.pages)) return null;
  const out = [];
  let suitSeen = false;
  for (const pg of data.pages.slice(0, pages)) {
    if (!pg || typeof pg !== 'object') return null;
    const wide = cleanPicture(pg.wide, suitSeen ? 'suit' : 'everyday');
    const close = cleanPicture(pg.close, suitSeen ? 'suit' : 'everyday');
    const narration = str(pg.narration, 1200);
    if (!wide || !close || narration.split(/\s+/).length < 50) return null;
    if (wide.outfit !== 'everyday' || close.outfit !== 'everyday') suitSeen = true;
    out.push({ heading: str(pg.heading, 60).replace(/^(chapter\s*)?\d+[.:)\s-]*/i, '') || 'Chapter', narration, dialogue: str(pg.dialogue, 200), wide, close });
  }
  if (out.length < Math.min(8, pages)) return null;
  const cover = cleanPicture(data.cover, 'suit');
  const back = cleanPicture(data.back, 'suit');
  if (!cover || !back) return null;
  const title = str(data.title, 90);
  return {
    title: /\{name\}/.test(title) ? title : `{name}: ${title || 'A Hero Is Born'}`,
    subtitle: str(data.subtitle, 90),
    villain: str(data.villain, 400),
    cast: Array.isArray(data.cast) ? data.cast.map((c) => str(c, 300)).filter(Boolean).slice(0, 4) : [],
    cover: Object.assign(cover, { outfit: 'suit' }),
    back: Object.assign(back, { outfit: 'suit', blurb: str(data.back && data.back.blurb, 500) }),
    pages: out,
  };
}

async function callModel(key, model, body) {
  const modern = /^(gpt-5|gpt-6|o\d)/.test(model);
  const payload = {
    model,
    messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: userPrompt(body) }],
    response_format: { type: 'json_object' },
    max_completion_tokens: modern ? 16000 : 9000,
  };
  if (modern) payload.reasoning_effort = 'low'; else payload.temperature = 0.9;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 240000);
  try {
    const r = await fetch(URL_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!r.ok) {
      const t = await r.text().catch(() => '');
      return { status: r.status, reason: t.replace(/sk-[A-Za-z0-9_-]+/g, '[redacted]').slice(0, 200) };
    }
    const j = await r.json();
    const text = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    let data = null;
    try { data = JSON.parse(text); } catch (e) {
      const s = String(text || ''); const a = s.indexOf('{'); const z = s.lastIndexOf('}');
      try { data = JSON.parse(s.slice(a, z + 1)); } catch (e2) { data = null; }
    }
    const story = validate(data, body.pages);
    return story ? { story } : { status: 422, reason: 'story-invalid' };
  } catch (e) {
    return { status: 0, reason: e && e.name === 'AbortError' ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timer);
  }
}

async function listModels(key) {
  const r = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer ' + key } });
  if (!r.ok) return { status: r.status };
  const j = await r.json();
  const ids = (j.data || []).map((m) => m.id);
  return {
    candidates: (MODELS.length ? MODELS : DEFAULT_MODELS).map((m) => ({ model: m, available: ids.indexOf(m) >= 0 })),
    chatModels: ids.filter((id) => /^(gpt|o\d)/.test(id) && !/image|audio|realtime|tts|transcribe|search|embedding/.test(id)).sort(),
  };
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return send(res, 200, { ok: true });
  const key = process.env.OPENAI_API_KEY;
  if (!key) return send(res, 503, { error: 'not-configured' });
  if (req.method === 'GET') {
    const u = new URL(req.url || '', 'http://localhost');
    if (u.searchParams.get('action') === 'models') {
      try { return send(res, 200, await listModels(key)); } catch (e) { return send(res, 502, { error: 'unavailable' }); }
    }
    return send(res, 400, { error: 'bad-request' });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'bad-request' });
  let raw = req.body;
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch (e) { raw = null; } }
  const t = raw && raw.theme;
  if (!t || typeof t !== 'object') return send(res, 400, { error: 'bad-request' });
  const body = {
    label: str(t.label, 60), heroTitle: str(t.heroTitle, 60), powerLine: str(t.powerLine, 200), setting: str(t.setting, 200),
    beats: Array.isArray(t.beats) ? t.beats.map((b) => str(b, 300)).filter(Boolean).slice(0, 14) : [],
    gender: raw.gender === 'girl' ? 'girl' : 'boy',
    age: Math.min(15, Math.max(2, parseInt(raw.age, 10) || 7)),
    pages: Math.min(12, Math.max(6, parseInt(raw.pages, 10) || 12)),
    keyMoments: Array.isArray(raw.keyMoments) ? raw.keyMoments.slice(0, 3).map((k) => ({
      page: Math.min(12, Math.max(1, parseInt(k && k.page, 10) || 1)),
      title: str(k && k.title, 80), stage: str(k && k.stage, 60), scene: str(k && k.scene, 900),
      camera: str(k && k.camera, 400), lighting: str(k && k.lighting, 400),
    })).filter((k) => k.title && k.scene) : [],
    writerNote: str(raw.writerNote, 600),
  };
  if (!body.label || !body.beats.length) return send(res, 400, { error: 'bad-request' });

  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; globalCount = 0; perIp.clear(); }
  if (globalCount >= GLOBAL_DAY_LIMIT) return send(res, 429, { error: 'limit' });
  const ip = clientIp(req);
  const e = perIp.get(ip) || { count: 0, lastAt: 0 };
  if (e.count >= PER_IP_DAY_LIMIT || Date.now() - e.lastAt < GAP_MS) return send(res, 429, { error: 'limit' });
  e.lastAt = Date.now(); perIp.set(ip, e);

  const order = workingModel ? [workingModel] : (MODELS.length ? MODELS : DEFAULT_MODELS);
  const tried = [];
  const started = Date.now();
  for (const model of order) {
    if (Date.now() - started > 200000) break;
    const r = await callModel(key, model, body);
    if (r.story) {
      workingModel = model;
      globalCount += 1; e.count += 1; perIp.set(ip, e);
      return send(res, 200, { story: r.story, model, tried });
    }
    tried.push({ model, status: r.status, reason: r.reason });
    // Unknown / unsupported model: try the next one. Anything else: one more model at most.
    if (!(r.status === 404 || r.status === 400 || r.status === 422) && tried.length >= 2) break;
  }
  return send(res, 502, { error: 'unavailable', tried });
};
