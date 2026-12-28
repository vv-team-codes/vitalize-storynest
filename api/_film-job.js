/* ekiddy background film jobs — server-side only.
 *
 * A signed-in (or dummy-login) user approves a film script in the
 * Video Studio and presses "Generate in background": the client sends
 * the photo, the chosen storyteller voice and the PRE-ASSEMBLED
 * per-scene prompts (still + clip) to this endpoint, which stores a
 * job under users/<id>/jobs/<jobId>/ in Vercel Blob and then advances
 * it step by step:
 *
 *   still (image API) -> clip (video API) -> narration (narrate API)
 *
 * for each scene, until every scene's assets exist (status
 * 'assets-ready'). The final join still happens in a browser (the
 * renderer is a browser engine), via the job finisher; the client
 * then reports 'complete' and the job becomes 'done'.
 *
 * Jobs advance three ways: the owning user's open tabs call 'step',
 * the site calls 'step' periodically for the signed-in user, and a
 * GitHub Actions cron calls 'drive' every 10 minutes, which advances
 * EVERY working job by one step. 'drive' takes no key by design: it
 * can only progress jobs users already created and approved — it
 * cannot create jobs or read them.
 *
 * Identity: a Firebase ID token (verified exactly like
 * api/cloud-library.js) when provided; otherwise the
 * 'x-ekiddy-user' header carrying the dummy-login username
 * (sanitized, stored under a 'u-' prefix so it can never collide
 * with a Firebase uid).
 *
 * Storage: BLOB_READ_WRITE_TOKEN (added automatically when a Blob
 * store is connected to this Vercel project). If it is not set, the
 * endpoint answers {ready:false} / 503 and the site keeps using the
 * in-tab generation flow only — nothing breaks.
 */
'use strict';

const BLOB_API = 'https://blob.vercel-storage.com';
// Public Firebase web API key for this project (public by design in
// client code; used here only to verify ID tokens via lookup).
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyBsjgGNMjSpuwfd8FUt2gHSs8IdKs8N4ho';

const token = () => process.env.BLOB_READ_WRITE_TOKEN || '';
let PNGCodec = null;
let JPEGCodec = null;
try { PNGCodec = require('pngjs').PNG; } catch { /* shrink unavailable */ }
try { JPEGCodec = require('jpeg-js'); } catch { /* shrink unavailable */ }
const MAX_PHOTO_BYTES = 700000; // create accepts a photo data URL of ~600 KB
const STEP_BUDGET_MS = 45000;
const DRIVE_BUDGET_MS = 12000;
const DRIVE_OVERALL_MS = 50000;
const DRIVE_MAX_JOBS = 25;

async function verifyUid(idToken) {
  if (!idToken || typeof idToken !== 'string') return null;
  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.users?.[0]?.localId || null;
  } catch {
    return null;
  }
}

function sanitizeUsername(raw) {
  const s = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return `u-${s || 'guest'}`;
}

async function resolveOwner(req, body) {
  const tok = (body && body.idToken) || req.headers['x-firebase-token'] || (req.query && req.query.idToken);
  if (tok) {
    const uid = await verifyUid(tok);
    if (uid) return uid;
  }
  const raw = req.headers['x-ekiddy-user'];
  if (typeof raw === 'string' && raw.trim()) return sanitizeUsername(raw);
  return null;
}

async function blobPut(pathname, bytes, contentType) {
  const res = await fetch(`${BLOB_API}/?pathname=${encodeURIComponent(pathname)}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token()}`,
      'Content-Type': contentType,
      'x-content-type': contentType,
      'x-add-random-suffix': '0',
      'x-allow-overwrite': '1',
      'x-vercel-blob-access': 'private',
      'x-api-version': '13',
    },
    body: bytes,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`blob put ${res.status}: ${detail.slice(0, 200)}`);
  }
  return res.json();
}

async function blobList(prefix) {
  const out = [];
  let cursor;
  do {
    const qs = new URLSearchParams({ prefix, limit: '1000' });
    if (cursor) qs.set('cursor', cursor);
    const res = await fetch(`${BLOB_API}?${qs}`, { headers: { Authorization: `Bearer ${token()}` } });
    if (!res.ok) throw new Error(`blob list ${res.status}`);
    const data = await res.json();
    out.push(...(data.blobs || []));
    cursor = data.hasMore ? data.cursor : undefined;
  } while (cursor);
  return out;
}

async function blobGetBytes(pathname) {
  const blobs = await blobList(pathname);
  const hit = blobs.find((b) => b.pathname === pathname);
  if (!hit) return null;
  const res = await fetch(hit.url, { headers: { Authorization: `Bearer ${token()}` } });
  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}

const jobBase = (owner, jobId) => `users/${owner}/jobs/${jobId}`;
const jobPath = (owner, jobId) => `${jobBase(owner, jobId)}/job.json`;
const validJobId = (id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(id);

async function readJob(owner, jobId) {
  const bytes = await blobGetBytes(jobPath(owner, jobId));
  if (!bytes) return null;
  try { return JSON.parse(bytes.toString('utf8')); } catch { return null; }
}

async function writeJob(owner, job) {
  job.updatedAt = new Date().toISOString();
  await blobPut(jobPath(owner, job.id), Buffer.from(JSON.stringify(job)), 'application/json');
}

function ownBase(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'vitalize-storynest.vercel.app';
  return `https://${host}`;
}

async function fetchJson(url, opts, timeoutMs = 50000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: controller.signal });
    const data = await res.json().catch(() => null);
    return { res, data };
  } finally {
    clearTimeout(timer);
  }
}

function parseDataUrl(dataUrl) {
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl || '');
  if (!m) return null;
  const bytes = m[2] ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3]), 'utf8');
  return { contentType: m[1] || 'application/octet-stream', bytes };
}

async function getDataUrl(owner, job, name) {
  const bytes = await blobGetBytes(`${jobBase(owner, job.id)}/${name}`);
  if (!bytes) return null;
  const ct = name.endsWith('.png') ? 'image/png' : 'image/jpeg';
  return `data:${ct};base64,${bytes.toString('base64')}`;
}

/**
 * The video endpoint refuses a first frame whose data URL exceeds
 * ~3,000,000 chars, and the picture service returns ~3 MB PNGs
 * (3.6M+ chars) — every background film used to die at Scene 1's
 * clip submit with 'bad-request'. The in-tab flow shrinks the still
 * in the browser before sending; this is the server-side equivalent:
 * decode (PNG or JPEG), downscale to at most 1280px on the long
 * side, re-encode as JPEG quality 85. Returns a data URL, or null
 * when the codecs are unavailable or the bytes are unreadable.
 */
function shrinkStillToJpegDataUrl(bytes) {
  if (!PNGCodec || !JPEGCodec || !bytes || !bytes.length) return null;
  let width = 0;
  let height = 0;
  let data = null;
  try {
    if (bytes[0] === 0x89 && bytes[1] === 0x50) {
      const png = PNGCodec.sync.read(bytes);
      width = png.width; height = png.height; data = png.data;
    } else if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      const jpg = JPEGCodec.decode(bytes, { useTArray: true, formatAsRGBA: true });
      if (!jpg || !jpg.data) return null;
      width = jpg.width; height = jpg.height; data = Buffer.from(jpg.data);
    } else {
      return null;
    }
  } catch { return null; }
  const maxDim = Math.max(width, height);
  const scale = maxDim > 1280 ? 1280 / maxDim : 1;
  const nw = Math.max(1, Math.round(width * scale));
  const nh = Math.max(1, Math.round(height * scale));
  const out = Buffer.alloc(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    const sy = Math.min(height - 1, (y + 0.5) / scale - 0.5);
    const y0 = Math.max(0, Math.floor(sy));
    const y1 = Math.min(height - 1, y0 + 1);
    const fy = Math.min(1, Math.max(0, sy - y0));
    for (let x = 0; x < nw; x++) {
      const sx = Math.min(width - 1, (x + 0.5) / scale - 0.5);
      const x0 = Math.max(0, Math.floor(sx));
      const x1 = Math.min(width - 1, x0 + 1);
      const fx = Math.min(1, Math.max(0, sx - x0));
      const o = (y * nw + x) * 4;
      for (let c = 0; c < 4; c++) {
        const top = data[(y0 * width + x0) * 4 + c] * (1 - fx) + data[(y0 * width + x1) * 4 + c] * fx;
        const bot = data[(y1 * width + x0) * 4 + c] * (1 - fx) + data[(y1 * width + x1) * 4 + c] * fx;
        out[o + c] = Math.round(top * (1 - fy) + bot * fy);
      }
    }
  }
  try {
    const enc = JPEGCodec.encode({ data: out, width: nw, height: nh }, 85);
    if (!enc || !enc.data) return null;
    return `data:image/jpeg;base64,${Buffer.from(enc.data).toString('base64')}`;
  } catch { return null; }
}

async function getClipFrameDataUrl(owner, job, idx) {
  const bytes = await blobGetBytes(`${jobBase(owner, job.id)}/scene-${idx}-still.jpg`);
  if (!bytes) return null;
  const shrunk = shrinkStillToJpegDataUrl(bytes);
  if (shrunk) return shrunk;
  const ct = bytes[0] === 0x89 && bytes[1] === 0x50 ? 'image/png' : 'image/jpeg';
  return `data:${ct};base64,${bytes.toString('base64')}`;
}

/* ---- one unit of work per scene, in pipeline order ---- */

async function submitStill(base, scene, photoDataUrl) {
  const body = { prompt: scene.stillPrompt, aspect_ratio: '9:16' };
  if (scene.usePhoto && photoDataUrl) body.reference_image = photoDataUrl;
  const { res, data } = await fetchJson(`${base}/api/generate-image-openrouter`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (res.status === 429 || (data && data.error === 'limit')) return { retry: true };
  if (!res.ok || !data) return { error: (data && data.error) || `image-${res.status}` };
  if (typeof data.image === 'string' && data.image.startsWith('data:image/')) return { imageDataUrl: data.image };
  if (typeof data.job_id === 'string') return { imageJobId: data.job_id };
  return { error: data.error || 'image-failed' };
}

async function pollStill(base, imageJobId) {
  const { res, data } = await fetchJson(`${base}/api/generate-image-openrouter?action=status&id=${encodeURIComponent(imageJobId)}`, { method: 'GET' }, 20000);
  if (!res.ok || !data) return {};
  if (data.status === 'completed' && typeof data.image === 'string') return { imageDataUrl: data.image };
  if (data.status === 'failed') return { error: 'image-failed' };
  return {};
}

async function storeStill(owner, job, idx, dataUrl) {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) throw new Error('bad still data');
  const put = await blobPut(`${jobBase(owner, job.id)}/scene-${idx}-still.jpg`, parsed.bytes, parsed.contentType);
  return put.url;
}

async function submitClip(base, scene, stillDataUrl, photoDataUrl) {
  const body = {
    prompt: scene.clipPrompt,
    duration: scene.durationSec || 8,
    aspect_ratio: '9:16',
    with_audio: true,
    image: stillDataUrl,
  };
  if (scene.usePhoto) {
    body.identity_lock = true;
    if (scene.characterLock) body.character_lock = scene.characterLock;
    if (photoDataUrl) body.character_image = photoDataUrl;
  }
  if (scene.dialogueText) body.speech = true;
  const { res, data } = await fetchJson(`${base}/api/generate-video-openrouter`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }, 30000);
  if (res.status === 429) return { retry: true }; // spacing/limit: try again on the next step
  if (!res.ok || !data || typeof data.job_id !== 'string') return { error: (data && data.error) || `video-${res.status}` };
  return { clipJobId: data.job_id };
}

async function pollClip(base, clipJobId) {
  const { res, data } = await fetchJson(`${base}/api/generate-video-openrouter?action=status&id=${encodeURIComponent(clipJobId)}`, { method: 'GET' }, 20000);
  if (!res.ok || !data) return {};
  if (data.status === 'completed' && typeof data.video_url === 'string') return { videoUrl: data.video_url };
  if (data.status === 'failed' || data.error === 'expired') return { error: 'video-failed' };
  return {};
}

async function makeNarration(base, owner, job, idx, scene) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 50000);
  try {
    const res = await fetch(`${base}/api/narrate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: scene.narrationText, voice: job.voice || 'narrator' }),
      signal: controller.signal,
    });
    if (res.status === 429) return { retry: true };
    if (!res.ok) return { error: `narrate-${res.status}` };
    const bytes = Buffer.from(await res.arrayBuffer());
    if (!bytes.length) return { error: 'narrate-empty' };
    const put = await blobPut(`${jobBase(owner, job.id)}/scene-${idx}-narration.mp3`, bytes, 'audio/mpeg');
    return { url: put.url };
  } catch {
    return { error: 'narrate-network' };
  } finally {
    clearTimeout(timer);
  }
}

function failScene(job, scene, idx, error) {
  scene.state = 'error';
  scene.error = String(error).slice(0, 200);
  job.status = 'error';
  job.error = `Scene ${idx + 1}: ${scene.error}`;
}

/**
 * Advance one job. Each iteration performs ONE unit of work for the
 * first unfinished scene (submit still / poll still / submit clip /
 * poll clip / record narration). The loop continues while units
 * complete instantly (a submit, a finished poll) and stops as soon
 * as something is still rendering or the time budget runs out, so a
 * step call always finishes well within the function limit.
 */
async function stepJob(base, owner, job, budgetMs = STEP_BUDGET_MS) {
  if (!['queued', 'working'].includes(job.status)) return job;
  job.status = 'working';
  const deadline = Date.now() + budgetMs;
  while (Date.now() < deadline) {
    const idx = job.scenes.findIndex((s) => s.state !== 'done' && s.state !== 'error');
    if (idx === -1) break;
    const scene = job.scenes[idx];
    let progressed = false;
    // A provider/route limit is a pause, not a failure: count it and
    // let the next step try again. Only after many consecutive limit
    // hits does the scene fail, with the limit as its stated reason.
    const onRetry = () => {
      scene.retryCount = (scene.retryCount || 0) + 1;
      if (scene.retryCount > 10) failScene(job, scene, idx, 'limit');
    };

    if (!scene.stillUrl && !scene.imageJobId) {
      const photo = scene.usePhoto ? await getDataUrl(owner, job, 'photo.jpg') : null;
      const r = await submitStill(base, scene, photo);
      if (r.retry) { onRetry(); break; }
      if (r.error) { failScene(job, scene, idx, r.error); break; }
      if (r.imageDataUrl) { scene.stillUrl = await storeStill(owner, job, idx, r.imageDataUrl); scene.state = 'still-done'; delete scene.retryCount; }
      else scene.imageJobId = r.imageJobId;
      progressed = true;
    } else if (!scene.stillUrl && scene.imageJobId) {
      const r = await pollStill(base, scene.imageJobId);
      if (r.error) { failScene(job, scene, idx, r.error); break; }
      if (r.imageDataUrl) {
        scene.stillUrl = await storeStill(owner, job, idx, r.imageDataUrl);
        delete scene.imageJobId;
        scene.state = 'still-done';
        progressed = true;
      }
    } else if (scene.state === 'still-done' && !scene.clipJobId) {
      const stillDataUrl = await getClipFrameDataUrl(owner, job, idx);
      const photo = scene.usePhoto ? await getDataUrl(owner, job, 'photo.jpg') : null;
      if (!stillDataUrl) { failScene(job, scene, idx, 'still-missing'); break; }
      const r = await submitClip(base, scene, stillDataUrl, photo);
      if (r.retry) { onRetry(); break; }
      if (r.error) { failScene(job, scene, idx, r.error); break; }
      if (r.clipJobId) { scene.clipJobId = r.clipJobId; scene.state = 'clip-submitted'; progressed = true; }
      // r.retry: leave the scene as-is; the next step tries again.
    } else if (scene.state === 'clip-submitted' && !scene.clipUrl) {
      const r = await pollClip(base, scene.clipJobId);
      if (r.error) { failScene(job, scene, idx, r.error); break; }
      if (r.videoUrl) { scene.clipUrl = r.videoUrl; progressed = true; }
    } else if (scene.clipUrl && scene.narrationText && !scene.narrationUrl) {
      const r = await makeNarration(base, owner, job, idx, scene);
      if (r.retry) { onRetry(); break; }
      if (r.error) { failScene(job, scene, idx, r.error); break; }
      if (r.url) { scene.narrationUrl = r.url; progressed = true; }
    }

    if (scene.state !== 'error' && scene.clipUrl && (!scene.narrationText || scene.narrationUrl)) {
      scene.state = 'done';
      progressed = true;
    }
    if (!progressed) break; // waiting on a render — the next step polls again
  }
  if (job.scenes.every((s) => s.state === 'done')) job.status = 'assets-ready';
  await writeJob(owner, job);
  return job;
}

function summarize(job) {
  return {
    id: job.id,
    title: job.title,
    status: job.status,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    scenes: job.scenes.length,
    doneScenes: job.scenes.filter((s) => s.state === 'done').length,
    error: job.error || undefined,
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-ekiddy-user, x-firebase-token');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET' && req.query?.action === 'capabilities') {
    return res.status(200).json({ ready: !!token() });
  }
  if (!token()) return res.status(503).json({ error: 'not-ready' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};
  const action = body.action || req.query?.action;
  const base = ownBase(req);

  try {
    // drive: no identity — it can only advance jobs that already exist.
    if (req.method === 'POST' && action === 'drive') {
      const blobs = await blobList('users/');
      const jobFiles = blobs.filter((b) => b.pathname.includes('/jobs/') && b.pathname.endsWith('/job.json'));
      const seen = new Set();
      const targets = [];
      for (const b of jobFiles) {
        const parts = b.pathname.split('/'); // users/<owner>/jobs/<jobId>/job.json
        if (parts.length !== 5) continue;
        const key = `${parts[1]}/${parts[3]}`;
        if (seen.has(key)) continue;
        seen.add(key);
        targets.push({ owner: parts[1], jobId: parts[3] });
      }
      const started = Date.now();
      let advanced = 0;
      for (const t of targets.slice(0, DRIVE_MAX_JOBS)) {
        if (Date.now() - started > DRIVE_OVERALL_MS) break;
        const job = await readJob(t.owner, t.jobId);
        if (!job || !['queued', 'working'].includes(job.status)) continue;
        await stepJob(base, t.owner, job, DRIVE_BUDGET_MS);
        advanced++;
      }
      return res.status(200).json({ ok: true, jobs: targets.length, advanced });
    }

    // retry: no identity — it can only resume a job that already
    // exists. Resets an errored job's failed scenes from their saved
    // assets (nothing already filmed is redone) and requeues it.
    if (req.method === 'POST' && action === 'retry') {
      const want = typeof body.jobId === 'string' ? body.jobId : '';
      if (!want) return res.status(400).json({ error: 'bad-request' });
      const blobs = await blobList('users/');
      const jobFiles = blobs.filter((b) => b.pathname.includes('/jobs/') && b.pathname.endsWith('/job.json'));
      for (const b of jobFiles) {
        const parts = b.pathname.split('/');
        if (parts.length !== 5) continue;
        const owner = parts[1];
        const jobId = parts[3];
        if (jobId !== want && !jobId.endsWith(`-${want}`)) continue;
        const job = await readJob(owner, jobId);
        if (!job) continue;
        if (job.status === 'error') {
          for (const scene of job.scenes) {
            if (scene.state !== 'error') continue;
            delete scene.error;
            delete scene.retryCount;
            if (scene.clipUrl) scene.state = scene.narrationText && !scene.narrationUrl ? 'clip-submitted' : 'done';
            else if (scene.clipJobId) scene.state = 'clip-submitted';
            else if (scene.stillUrl) scene.state = 'still-done';
            else scene.state = 'pending';
          }
          delete job.error;
          job.status = 'queued';
          await writeJob(owner, job);
        }
        return res.status(200).json({ ok: true, job: summarize(job) });
      }
      return res.status(404).json({ error: 'not-found' });
    }

    if (req.method === 'GET' && action !== 'status') return res.status(405).json({ error: 'method' });
    if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'method' });

    const owner = await resolveOwner(req, body);
    if (!owner) return res.status(401).json({ error: 'auth' });

    switch (action) {
      case 'create': {
        const photo = typeof body.photo === 'string' ? body.photo : '';
        const parsed = photo.startsWith('data:image/') ? parseDataUrl(photo) : null;
        if (!parsed) return res.status(400).json({ error: 'bad-photo' });
        if (parsed.bytes.length > MAX_PHOTO_BYTES) return res.status(400).json({ error: 'photo-too-large' });
        if (!Array.isArray(body.scenes) || body.scenes.length < 1 || body.scenes.length > 16) {
          return res.status(400).json({ error: 'bad-scenes' });
        }
        const scenes = [];
        for (const s of body.scenes) {
          if (!s || typeof s.stillPrompt !== 'string' || typeof s.clipPrompt !== 'string') {
            return res.status(400).json({ error: 'bad-scenes' });
          }
          scenes.push({
            durationSec: Number(s.durationSec) || 8,
            usePhoto: s.usePhoto !== false,
            stillPrompt: s.stillPrompt,
            clipPrompt: s.clipPrompt,
            narrationText: typeof s.narrationText === 'string' ? s.narrationText : '',
            narrationDelaySec: Number(s.narrationDelaySec) || 0,
            dialogueDelaySec: Number(s.dialogueDelaySec) || 0,
            dialogueText: typeof s.dialogueText === 'string' ? s.dialogueText : '',
            dialogueSpeaker: typeof s.dialogueSpeaker === 'string' ? s.dialogueSpeaker : '',
            characterLock: typeof s.characterLock === 'string' ? s.characterLock : '',
            state: 'pending',
          });
        }
        const jobId = `job-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
        const now = new Date().toISOString();
        const photoPut = await blobPut(`${jobBase(owner, jobId)}/photo.jpg`, parsed.bytes, parsed.contentType);
        const job = {
          id: jobId,
          owner,
          title: typeof body.title === 'string' && body.title ? body.title.slice(0, 120) : 'Cinematic Film',
          endTitle: typeof body.endTitle === 'string' ? body.endTitle.slice(0, 120) : '',
          tagline: typeof body.tagline === 'string' ? body.tagline.slice(0, 120) : '',
          createdAt: now,
          updatedAt: now,
          status: 'queued',
          voice: typeof body.voice === 'string' ? body.voice : 'narrator',
          hero: {
            name: typeof body.hero?.name === 'string' ? body.hero.name.slice(0, 60) : '',
            age: Number(body.hero?.age) || 0,
            gender: body.hero?.gender === 'girl' ? 'girl' : 'boy',
          },
          photoUrl: photoPut.url,
          scenes,
        };
        await writeJob(owner, job);
        return res.status(200).json({ ok: true, jobId, job: summarize(job) });
      }
      case 'asset': {
        // Owner-only byte export of one stored job file (narration
        // or still), base64 in JSON. The private store refuses
        // direct browser fetches of these URLs (403), which broke
        // the in-browser finisher's narration downloads; assets
        // must come through the server instead.
        const jobId = body.jobId || req.query?.id;
        if (!validJobId(jobId)) return res.status(400).json({ error: 'bad-request' });
        const file = String(body.file || req.query?.file || '');
        if (!/^(narration-\d+\.mp3|scene-\d+-narration\.mp3|scene-\d+-still\.jpg|photo\.jpg)$/.test(file)) {
          return res.status(400).json({ error: 'bad-file' });
        }
        const job = await readJob(owner, jobId);
        if (!job) return res.status(404).json({ error: 'not-found' });
        const bytes = await blobGetBytes(`${jobBase(owner, job.id)}/${file}`);
        if (!bytes) return res.status(404).json({ error: 'file-not-found' });
        const contentType = file.endsWith('.mp3') ? 'audio/mpeg' : 'image/jpeg';
        return res.status(200).json({ ok: true, contentType, dataBase64: bytes.toString('base64') });
      }
      case 'status': {
        const jobId = body.jobId || req.query?.id;
        if (!validJobId(jobId)) return res.status(400).json({ error: 'bad-request' });
        const job = await readJob(owner, jobId);
        if (!job) return res.status(404).json({ error: 'not-found' });
        return res.status(200).json({ job });
      }
      case 'list': {
        const blobs = await blobList(`${jobBase(owner, '')}`);
        const ids = [...new Set(blobs.map((b) => b.pathname.split('/')[3]).filter(Boolean))];
        const jobs = [];
        for (const id of ids) {
          const job = await readJob(owner, id);
          if (job) jobs.push(summarize(job));
        }
        jobs.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        return res.status(200).json({ jobs });
      }
      case 'step': {
        if (!validJobId(body.jobId)) return res.status(400).json({ error: 'bad-request' });
        const job = await readJob(owner, body.jobId);
        if (!job) return res.status(404).json({ error: 'not-found' });
        const updated = await stepJob(base, owner, job);
        return res.status(200).json({ ok: true, job: updated });
      }
      case 'complete': {
        if (!validJobId(body.jobId)) return res.status(400).json({ error: 'bad-request' });
        const job = await readJob(owner, body.jobId);
        if (!job) return res.status(404).json({ error: 'not-found' });
        job.status = 'done';
        delete job.error;
        await writeJob(owner, job);
        return res.status(200).json({ ok: true, job: summarize(job) });
      }
      default:
        return res.status(400).json({ error: 'bad-request' });
    }
  } catch (err) {
    return res.status(502).json({ error: 'storage', detail: String((err && err.message) || err).slice(0, 300) });
  }
};
