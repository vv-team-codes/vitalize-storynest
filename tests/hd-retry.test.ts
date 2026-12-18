// HD model-unavailable fix (18 Dec 2026): transient retry with
// backoff, pacing, continue-on-failure, honest error kinds.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HD_PACING_MS, HD_PANEL_ATTEMPTS, hdFailureSummary, hdRetryDelayMs, isTransientHdError } from '../src/engines/hdRetry';

const require = createRequire(import.meta.url);
const mockRes = () => {
  const r: any = { statusCode: 0, body: null, setHeader() {}, status(c: number) { r.statusCode = c; return r; }, json(b: any) { r.body = b; return r; } };
  return r;
};
const body = (id: string) => ({
  prompt: 'short prompt', storybook: true, require_reference: true,
  request_id: id, reference_image: 'data:image/jpeg;base64,PHOTO',
});

describe('hd retry policy', () => {
  it('transient kinds retry; refusal/credits/auth do not', () => {
    for (const e of ['model-unavailable', 'unavailable', 'limit', 'network', 'failed'] as const)
      expect(isTransientHdError(e)).toBe(true);
    for (const e of ['refusal', 'credits', 'auth', 'not-configured'] as const)
      expect(isTransientHdError(e)).toBe(false);
    expect(HD_PANEL_ATTEMPTS).toBe(4);
    expect(HD_PACING_MS).toBeGreaterThanOrEqual(3000);
    expect(hdRetryDelayMs(1, 0)).toBe(5000);
    expect(hdRetryDelayMs(2, 0)).toBe(15000);
    expect(hdRetryDelayMs(3, 0)).toBe(30000);
    expect(hdRetryDelayMs(3, 0.99)).toBeLessThan(32000);
  });

  it('failure summary names pictures + honest reason + resume-only', () => {
    const s = hdFailureSummary([{ index: 1, error: 'model-unavailable' }, { index: 4, error: 'model-unavailable' }], 5, 7);
    expect(s).toContain('Pictures 2, 5 of 7');
    expect(s).toContain('Resume retries only the remaining');
    expect(s).toContain('never re-charges finished');
    expect(hdFailureSummary([{ index: 0, error: 'refusal' }], 6, 7)).toContain('refused that scene');
    expect(hdFailureSummary([{ index: 0, error: 'credits' }], 6, 7)).toContain('credits/balance ran out');
  });

  it('ultraHd loop: retry, pacing, continue-on-failure, same request id', () => {
    const src = readFileSync('src/engines/ultraHd.ts', 'utf8');
    expect(src).toContain('HD_PANEL_ATTEMPTS');
    expect(src).toContain('hdRetryDelayMs(attempt - 1)');
    expect(src).toContain('sleepCancellable(HD_PACING_MS)');
    expect(src).toContain('model busy, retrying (attempt');
    expect(src).toContain('failures.push({ index, error: lastError })');
    expect(src).toContain('hdFailureSummary(failures, done(), total)');
    expect(src).toContain('requestId: ultraHdRequestId(args.projectId, key, index)');
    // No early whole-book return on a single panel failure.
    expect(src).not.toContain('was not made. Finished pictures');
  });
});

describe('backend error classification', () => {
  beforeEach(() => { vi.resetModules(); process.env.OPENROUTER_API_KEY = 'k'; process.env.OPENAI_API_KEY = 'test-openai'; delete process.env.OPENAI_STORYBOOK_IMAGE_MODEL; delete process.env.OPENAI_IMAGE_MODEL; });

  it('classifyUpstream distinguishes refusal/credits/limit/auth/transient', () => {
    const handler = require('../api/generate-image-openrouter.js');
    const c = handler.classifyUpstream;
    expect(c(400, 'content policy violation')).toBe('refusal');
    expect(c(403, 'moderation flagged')).toBe('refusal');
    expect(c(402, '')).toBe('credits');
    expect(c(400, 'insufficient credits')).toBe('credits');
    expect(c(429, '')).toBe('limit');
    expect(c(401, 'invalid key')).toBe('auth');
    expect(c(503, '')).toBe('transient');
    expect(c(408, '')).toBe('transient');
  });

  it('refusal: 422, one upstream call only, not model-unavailable', async () => {
    let calls = 0;
    (globalThis as any).fetch = vi.fn(async () => {
      calls++;
      return { ok: false, status: 400, text: async () => JSON.stringify({ error: { message: 'content policy' } }) };
    });
    const handler = require('../api/generate-image-openrouter.js');
    const res = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '7.7.7.1' }, url: '/', body: body('hd-refusal-1') }, res);
    expect(res.statusCode).toBe(422);
    expect(res.body.error).toBe('refusal');
    expect(calls).toBe(1);
  });

  it('credits: 402 distinct from unavailable', async () => {
    (globalThis as any).fetch = vi.fn(async () => ({
      ok: false, status: 402, text: async () => JSON.stringify({ error: { message: 'insufficient credits' } }),
    }));
    const handler = require('../api/generate-image-openrouter.js');
    const res = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '7.7.7.2' }, url: '/', body: body('hd-credits-1') }, res);
    expect(res.statusCode).toBe(402);
    expect(res.body.error).toBe('credits');
  });

  it('transient 503: one upstream attempt per call, honest 502 + upstream_status (site retries 4x)', async () => {
    let calls = 0; const models: string[] = [];
    (globalThis as any).fetch = vi.fn(async (_u: string, init: any) => {
      calls++; models.push(JSON.parse(init.body).model);
      return { ok: false, status: 503, text: async () => JSON.stringify({ error: { message: 'model overloaded' } }) };
    });
    const handler = require('../api/generate-image-openrouter.js');
    const res = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '7.7.7.3' }, url: '/', body: body('hd-transient-1') }, res);
    expect(res.statusCode).toBe(502);
    expect(res.body.error).toBe('model-unavailable');
    expect(res.body.upstream_status).toBe(503);
    expect(calls).toBe(1);
    expect(models).toEqual(['gpt-image-2.6-flare']);
  });

  it('plain upstream 400 is bad-request, not refusal/unavailable', async () => {
    (globalThis as any).fetch = vi.fn(async () => ({
      ok: false, status: 400, text: async () => JSON.stringify({ error: { message: 'invalid image size' } }),
    }));
    const handler = require('../api/generate-image-openrouter.js');
    expect(handler.classifyUpstream(400, 'invalid image size')).toBe('bad-request');
    const res = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '7.7.7.4' }, url: '/', body: body('hd-badreq-1') }, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('bad-request');
    expect(res.body.upstream_status).toBe(400);
  });
});
