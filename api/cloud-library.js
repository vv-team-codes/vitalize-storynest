/* ekiddy cloud library — server-side only.
 *
 * Mirrors a signed-in user's creations (uploaded photo, storybook,
 * generated film) to Vercel Blob so their library follows their
 * login to any device. The browser never sees the Blob token: every
 * call carries the user's Firebase ID token, this function verifies
 * it with Firebase (accounts:lookup) and only then reads/writes
 * under users/<uid>/projects/<projectId>/.
 *
 * Storage: BLOB_READ_WRITE_TOKEN (added automatically when a Blob
 * store is connected to this Vercel project). If it is not set, the
 * endpoint answers {ready:false} and the site keeps using local
 * browser storage only — nothing breaks.
 *
 * Film files are larger than one request allows, so the client
 * sends them in ~3 MB parts (film.part-000, film.part-001, ...) and
 * downloads them back part by part; project.json records the count.
 */
'use strict';

const BLOB_API = 'https://blob.vercel-storage.com';
// Public Firebase web API key for this project (public by design in
// client code; used here only to verify ID tokens via lookup).
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyBsjgGNMjSpuwfd8FUt2gHSs8IdKs8N4ho';

const token = () => process.env.BLOB_READ_WRITE_TOKEN || '';
const base = (uid, id) => `users/${uid}/projects/${id}`;

// Background film jobs live in a sibling module (api/_film-job.js —
// underscore-prefixed, so Vercel does not deploy it as a function of
// its own; api/_muse.js is the existing precedent) and are routed
// from here: requests whose action starts with 'film-' are delegated
// to that handler with the prefix stripped. This keeps the project
// within the Hobby plan's 12 Serverless Function limit.
const filmJobHandler = require('./_film-job.js');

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
  if (!res.ok) throw new Error(`blob put ${res.status}`);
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

async function blobDelete(urls) {
  if (!urls.length) return;
  await fetch(`${BLOB_API}/delete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ urls }),
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-ekiddy-user, x-firebase-token');
  if (req.method === 'OPTIONS') return res.status(204).end();

  // Film-job routing (GET): film-capabilities and film-status arrive
  // as query actions. Strip the prefix and delegate before this
  // module's method/readiness/auth checks — the film handler makes
  // its own (readiness for capabilities, token + owner for status).
  const queryAction = req.query?.action;
  if (req.method === 'GET' && typeof queryAction === 'string' && queryAction.startsWith('film-')) {
    req.query.action = queryAction.slice('film-'.length);
    return filmJobHandler(req, res);
  }

  if (req.method === 'GET' && req.query?.action === 'capabilities') {
    return res.status(200).json({ ready: !!token() });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};
  req.body = body;

  // Film-job routing (POST): film-create, film-list, film-step,
  // film-drive, film-complete. The film handler receives the body
  // already parsed (it tolerates a raw string too) and performs its
  // own readiness and owner checks, so delegate before this
  // module's token check and Firebase-only auth below.
  if (typeof body.action === 'string' && body.action.startsWith('film-')) {
    body.action = body.action.slice('film-'.length);
    return filmJobHandler(req, res);
  }

  if (!token()) return res.status(503).json({ error: 'not-ready' });

  const uid = await verifyUid(body.idToken);
  if (!uid) return res.status(401).json({ error: 'auth' });

  try {
    switch (body.action) {
      case 'list': {
        const blobs = await blobList(`${base(uid, '')}`);
        const ids = [...new Set(blobs.map((b) => b.pathname.split('/')[3]).filter(Boolean))];
        return res.status(200).json({ projects: ids });
      }
      case 'put-project': {
        const project = body.project;
        if (!project?.id) return res.status(400).json({ error: 'bad-request' });
        await blobPut(`${base(uid, project.id)}/project.json`, Buffer.from(JSON.stringify(project)), 'application/json');
        return res.status(200).json({ ok: true });
      }
      case 'get-project': {
        const bytes = await blobGetBytes(`${base(uid, body.projectId)}/project.json`);
        if (!bytes) return res.status(404).json({ error: 'not-found' });
        return res.status(200).json({ project: JSON.parse(bytes.toString('utf8')) });
      }
      case 'put-film-part': {
        const idx = Number(body.index);
        if (!body.projectId || !Number.isInteger(idx) || idx < 0 || idx > 500 || typeof body.data !== 'string') {
          return res.status(400).json({ error: 'bad-request' });
        }
        const name = `film.part-${String(idx).padStart(3, '0')}`;
        await blobPut(`${base(uid, body.projectId)}/${name}`, Buffer.from(body.data, 'base64'), 'application/octet-stream');
        return res.status(200).json({ ok: true });
      }
      case 'get-film-part': {
        const idx = Number(body.index);
        if (!body.projectId || !Number.isInteger(idx) || idx < 0) return res.status(400).json({ error: 'bad-request' });
        const name = `film.part-${String(idx).padStart(3, '0')}`;
        const bytes = await blobGetBytes(`${base(uid, body.projectId)}/${name}`);
        if (!bytes) return res.status(404).json({ error: 'not-found' });
        return res.status(200).json({ data: bytes.toString('base64') });
      }
      case 'delete-project': {
        if (!body.projectId) return res.status(400).json({ error: 'bad-request' });
        const blobs = await blobList(`${base(uid, body.projectId)}/`);
        await blobDelete(blobs.map((b) => b.url));
        return res.status(200).json({ ok: true });
      }
      default:
        return res.status(400).json({ error: 'bad-request' });
    }
  } catch {
    return res.status(502).json({ error: 'storage' });
  }
};
