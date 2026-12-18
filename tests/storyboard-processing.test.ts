// Storyboard retry + processing indicator (user, 18 Dec 2026):
// generate click must show live processing, never look stuck;
// busy model retries 4x with backoff, same request_id.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  STORYBOARD_ATTEMPTS, formatElapsed, generationStageNote,
  storyboardAttemptStatus, storyboardRetryWaitStatus,
} from '../src/engines/generationStatus';
import { generateStoryboardWithRetry } from '../src/engines/storyboardGenerate';
import { realImageErrorText } from '../src/engines/realImage';

const req = { prompt: 'p', requestId: 'sb-1', storybook: true, storyboard: true };
const noSleep = async () => {};

describe('processing status text', () => {
  it('elapsed counts m:ss and stage note changes over time', () => {
    expect(formatElapsed(0)).toBe('0:00');
    expect(formatElapsed(7000)).toBe('0:07');
    expect(formatElapsed(83000)).toBe('1:23');
    const notes = [0, 15000, 45000, 90000, 180000].map(generationStageNote);
    expect(new Set(notes).size).toBe(5);
    expect(notes[3]).toContain('not stuck');
  });
  it('attempt status names retry attempts', () => {
    expect(STORYBOARD_ATTEMPTS).toBe(4);
    expect(storyboardAttemptStatus(1)).toContain('Creating your storyboard');
    expect(storyboardAttemptStatus(2)).toContain('attempt 2 of 4');
    expect(storyboardRetryWaitStatus(3, 15)).toContain('retrying in 15 seconds');
  });
  it('both pages show GenerationProgress with Stop for storyboard + HD', () => {
    for (const f of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src).toContain('<GenerationProgress');
      expect(src).toContain('generateStoryboardWithRetry');
      expect(src).toContain("setProcStatus('Preparing your story…')");
      expect(src).toContain("setProcStatus('Making HD pictures for your PDF…')");
      expect(src).toContain("setProcStatus('Stopping…')");
    }
    const comp = readFileSync('src/components/common/GenerationProgress.tsx', 'utf8');
    expect(comp).toContain('ekiddy-spin');
    expect(comp).toContain('formatElapsed(elapsed)');
    expect(comp).toContain('role="progressbar"');
    expect(comp).toContain('Stop');
  });
});

describe('storyboard retry loop', () => {
  it('transient failures retry with same request_id, then succeed', async () => {
    const ids: string[] = []; const statuses: string[] = [];
    let calls = 0;
    const result = await generateStoryboardWithRetry(req as any,
      { isCancelled: () => false, onStatus: (t) => statuses.push(t) },
      {
        submit: vi.fn(async (r: any) => {
          ids.push(r.requestId); calls++;
          return calls < 3 ? { error: 'model-unavailable' as const, upstreamStatus: 503 } : { jobId: 'j1' };
        }) as any,
        wait: vi.fn(async () => ({ image: 'data:image/jpeg;base64,X', modelUsed: 'openai/gpt-image-2.6-sunburst' })) as any,
        sleep: noSleep,
      });
    expect('image' in result && result.image).toContain('base64');
    expect(ids).toEqual(['sb-1', 'sb-1', 'sb-1']);
    expect(statuses.join(' ')).toContain('attempt 2 of 4');
    expect(statuses.join(' ')).toContain('attempt 3 of 4');
  });

  it('refusal/credits/bad-request do not retry', async () => {
    for (const error of ['refusal', 'credits', 'bad-request'] as const) {
      const submit = vi.fn(async () => ({ error, upstreamStatus: 400 }));
      const result = await generateStoryboardWithRetry(req as any,
        { isCancelled: () => false, onStatus: () => {} },
        { submit: submit as any, wait: vi.fn() as any, sleep: noSleep });
      expect(submit).toHaveBeenCalledTimes(1);
      expect('error' in result && result.error).toBe(error);
    }
  });

  it('gives up after 4 transient attempts with upstream status', async () => {
    const submit = vi.fn(async () => ({ error: 'limit' as const, upstreamStatus: 429 }));
    const result = await generateStoryboardWithRetry(req as any,
      { isCancelled: () => false, onStatus: () => {} },
      { submit: submit as any, wait: vi.fn() as any, sleep: noSleep });
    expect(submit).toHaveBeenCalledTimes(4);
    expect(result).toEqual({ error: 'limit', upstreamStatus: 429 });
  });

  it('honest error text carries upstream status', () => {
    expect(realImageErrorText('limit', 429)).toContain('(429)');
    expect(realImageErrorText('model-unavailable', 503)).toContain('(503)');
    expect(realImageErrorText('bad-request', 400)).toContain('rejected as invalid (400)');
    expect(realImageErrorText('credits')).toContain('credits/balance ran out');
  });
});
