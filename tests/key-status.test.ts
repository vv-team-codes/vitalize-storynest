import { describe, it, expect, vi, beforeEach } from 'vitest';

function mockRes() {
  const res: any = { statusCode: 0, body: null, headers: {} };
  res.setHeader = (k: string, v: string) => { res.headers[k] = v; };
  res.status = (c: number) => { res.statusCode = c; return res; };
  res.json = (o: any) => { res.body = o; return res; };
  return res;
}

describe('no-spend OpenAI key status check', () => {
  beforeEach(() => { vi.resetModules(); });

  it('reports configured+valid+modelListed without exposing key, no generation call', async () => {
    process.env.OPENAI_API_KEY = 'test-secret-value';
    delete process.env.OPENROUTER_API_KEY;
    const urls: string[] = [];
    (globalThis as any).fetch = vi.fn(async (u: string) => {
      urls.push(u);
      return { ok: true, status: 200, json: async () => ({ data: [{ id: 'gpt-image-2.6-flare' }] }) };
    });
    const handler = require('../api/generate-image-openrouter.js');
    const res = mockRes();
    await handler({ method: 'GET', headers: {}, url: '/api/generate-image-openrouter?action=key-status' }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.provider).toBe('openai-direct');
    expect(res.body.openaiKeyConfigured).toBe(true);
    expect(res.body.openaiKeyValid).toBe(true);
    expect(res.body.modelListed).toBe(true);
    expect(res.body.openrouterKeyConfigured).toBe(false);
    expect(JSON.stringify(res.body)).not.toContain('test-secret-value');
    expect(urls).toEqual(['https://api.openai.com/v1/models']);
  });

  it('missing key: configured false, no upstream call', async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    let calls = 0;
    (globalThis as any).fetch = vi.fn(async () => { calls++; throw new Error('should not call'); });
    const handler = require('../api/generate-image-openrouter.js');
    const res = mockRes();
    await handler({ method: 'GET', headers: {}, url: '/api/generate-image-openrouter?status=1' }, res);
    expect(res.body.openaiKeyConfigured).toBe(false);
    expect(res.body.openaiKeyValid).toBe(false);
    expect(calls).toBe(0);
  });
});
