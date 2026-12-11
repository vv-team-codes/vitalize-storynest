import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

function mockRes() {
  const r: any = { headers: {}, statusCode: 0, body: undefined };
  r.setHeader = (k: string, v: string) => { r.headers[k] = v; };
  r.status = (c: number) => { r.statusCode = c; return r; };
  r.json = (b: unknown) => { r.body = b; return r; };
  r.send = (b: unknown) => { r.body = b; return r; };
  return r;
}

describe('video API', () => {
  beforeEach(() => { vi.resetModules(); process.env.OPENROUTER_API_KEY = 'k'; });
  it('appends a gender-neutral identity lock (or the client lock) and a no-text rule', async () => {
    const calls: any[] = [];
    (globalThis as any).fetch = vi.fn(async (_u: string, init: any) => { calls.push(JSON.parse(init.body)); return { ok: true, status: 200, json: async () => ({ id: 'job1' }) }; });
    const handler = require('../api/generate-video-openrouter.js');
    const res = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '1.1.1.1' }, url: '/', body: { prompt: 'A girl flies over the park.', identity_lock: true, duration: 5 } }, res);
    expect(res.statusCode).toBe(200);
    expect(calls[0].prompt).toMatch(/same person/);
    expect(calls[0].prompt).not.toMatch(/same boy/);
    expect(calls[0].prompt).toMatch(/No on-screen text/);
    const res2 = mockRes();
    await new Promise((r) => setTimeout(r, 5));
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '2.2.2.2' }, url: '/', body: { prompt: 'Scene', identity_lock: true, character_lock: 'IDENTITY LOCK — Mia (girl) <script>' } }, res2);
    expect(calls[1].prompt).toMatch(/Mia \(girl\)/);
    expect(calls[1].prompt).not.toMatch(/<script>/);
  });
  it('retries once on a 5xx and exposes capabilities', async () => {
    let n = 0;
    (globalThis as any).fetch = vi.fn(async () => { n++; return n === 1 ? { ok: false, status: 503 } : { ok: true, status: 200, json: async () => ({ id: 'job2' }) }; });
    const handler = require('../api/generate-video-openrouter.js');
    const res = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '3.3.3.3' }, url: '/', body: { prompt: 'x' } }, res);
    expect(n).toBe(2);
    expect(res.body).toEqual({ job_id: 'job2' });
    const caps = mockRes();
    await handler({ method: 'GET', headers: {}, url: '/api?action=capabilities' }, caps);
    expect(caps.body.frame_types).toEqual(['first_frame']);
    expect(caps.body.has_audio).toBe(false);
    expect(JSON.stringify(caps.body)).not.toMatch(/mischief|openrouter/i);
  });
  it('rejects bad input', async () => {
    const handler = require('../api/generate-video-openrouter.js');
    const res = mockRes();
    await handler({ method: 'POST', headers: {}, url: '/', body: { prompt: '' } }, res);
    expect(res.statusCode).toBe(400);
  });
});

describe('narrate API', () => {
  beforeEach(() => { vi.resetModules(); process.env.ELEVENLABS_API_KEY = 'k'; });
  it('returns audio + alignment with timestamps, sends language for Tamil', async () => {
    let sent: any; let url = '';
    (globalThis as any).fetch = vi.fn(async (u: string, init: any) => { url = u; sent = JSON.parse(init.body); return { ok: true, status: 200, json: async () => ({ audio_base64: 'AAAA', alignment: { characters: ['h', 'i'], character_start_times_seconds: [0, 0.1], character_end_times_seconds: [0.1, 0.2] } }) }; });
    const handler = require('../api/narrate.js');
    const res = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '9.9.9.9' }, body: { text: 'வணக்கம்', voice: 'ta_female', language: 'tamil', with_timestamps: true } }, res);
    expect(res.statusCode).toBe(200);
    expect(url).toMatch(/with-timestamps/);
    expect(sent.language_code).toBe('ta');
    expect(res.body.alignment.characters).toEqual(['h', 'i']);
    expect(handler._internals.VOICES.ta_female).toBeTruthy();
  });
});

describe('transcribe API', () => {
  it('drops spacing tokens from recognised words', () => {
    const t = require('../api/transcribe.js');
    expect(t._internals.normaliseWords({ words: [{ text: 'Hi', start: 0, end: 0.2, type: 'word' }, { text: ' ', type: 'spacing' }] })).toEqual([{ text: 'Hi', start: 0, end: 0.2 }]);
  });
});
