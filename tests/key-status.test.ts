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
    delete process.env.META_API_KEY;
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
    expect(res.body.metaKeyConfigured).toBe(false);
    expect(res.body.model).toBe('gpt-image-2.6-flare');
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
    delete process.env.META_API_KEY;
    let calls = 0;
    (globalThis as any).fetch = vi.fn(async () => { calls++; throw new Error('should not call'); });
    const handler = require('../api/generate-image-openrouter.js');
    const res = mockRes();
    await handler({ method: 'GET', headers: {}, url: '/api/generate-image-openrouter?status=1' }, res);
    expect(res.body.openaiKeyConfigured).toBe(false);
    expect(res.body.openaiKeyValid).toBe(false);
    expect(calls).toBe(0);
  });

  it('Meta primary when META_API_KEY set: provider meta, model muse-image-2.0, OpenAI validity still reported', async () => {
    process.env.META_API_KEY = 'LLM_meta-test-secret';
    process.env.OPENAI_API_KEY = 'test-secret-value';
    delete process.env.OPENROUTER_API_KEY;
    const urls: string[] = [];
    (globalThis as any).fetch = vi.fn(async (u: string) => {
      urls.push(u);
      return { ok: true, status: 200, json: async () => ({ data: [{ id: 'muse-image-2.0' }, { id: 'gpt-image-2.6-flare' }] }) };
    });
    const handler = require('../api/generate-image-openrouter.js');
    const res = mockRes();
    await handler({ method: 'GET', headers: {}, url: '/api/generate-image-openrouter?action=key-status' }, res);
    expect(res.body.provider).toBe('meta');
    expect(res.body.metaKeyConfigured).toBe(true);
    expect(res.body.metaKeyValid).toBe(true);
    expect(res.body.openaiKeyConfigured).toBe(true);
    expect(res.body.openaiKeyValid).toBe(true);
    expect(res.body.model).toBe('muse-image-2.0');
    expect(res.body.modelListed).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain('LLM_meta-test-secret');
    expect(JSON.stringify(res.body)).not.toContain('test-secret-value');
    expect(urls).toEqual(['https://api.meta.ai/v1/models', 'https://api.openai.com/v1/models']);
    delete process.env.META_API_KEY;
  });

  it('provider selection: Meta > OpenAI > none', () => {
    const { storybookProvider } = require('../api/generate-image-openrouter.js');
    expect(storybookProvider({ META_API_KEY: 'LLM_m', OPENAI_API_KEY: 'o' }))
      .toMatchObject({ provider: 'meta', url: 'https://api.meta.ai/v1/images/edits', model: 'muse-image-2.0' });
    expect(storybookProvider({ OPENAI_API_KEY: 'o' }))
      .toMatchObject({ provider: 'openai-direct', url: 'https://api.openai.com/v1/images/edits' });
    expect(storybookProvider({})).toBeNull();
  });

  it('storybook submit routes to Meta edits with reference photo when META_API_KEY set (mocked, no spend)', async () => {
    process.env.META_API_KEY = 'LLM_meta-test-secret';
    process.env.OPENAI_API_KEY = 'test-secret-value';
    delete process.env.OPENROUTER_API_KEY;
    const calls: any[] = [];
    (globalThis as any).fetch = vi.fn(async (u: string, init: any) => {
      calls.push({ u, init });
      return { ok: true, status: 200, json: async () => ({ data: [{ b64_json: 'AAAA' }] }) };
    });
    const handler = require('../api/generate-image-openrouter.js');
    const res = mockRes();
    await handler({
      method: 'POST', headers: { 'x-forwarded-for': '9.9.9.1' }, url: '/',
      body: { prompt: 'comic page', storybook: true, comic_text: true, aspect_ratio: '3:4',
        reference_image: 'data:image/jpeg;base64,AAAA', request_id: 'meta-route-1' },
    }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.model_used).toBe('muse-image-2.0');
    expect(calls).toHaveLength(1);
    expect(calls[0].u).toBe('https://api.meta.ai/v1/images/edits');
    expect(calls[0].init.headers.Authorization).toBe('Bearer LLM_meta-test-secret');
    const payload = JSON.parse(calls[0].init.body);
    expect(payload.model).toBe('muse-image-2.0');
    expect(payload.images).toEqual([{ image_url: 'data:image/jpeg;base64,AAAA' }]);
    expect(payload.prompt).toContain('exact quoted narration');
    // Meta rejects OpenAI-only fields (live 400 on quality).
    expect(payload).not.toHaveProperty('quality');
    expect(payload.size).toBe('1024x1536');
    expect(payload.output_format).toBe('jpeg');
    delete process.env.META_API_KEY;
  });
});
