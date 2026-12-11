import { describe, it, expect } from 'vitest';
import { planTimeline, duckingPoints, normalizationGain, rmsDbfs, findSilences, MIN_RATE, MUSIC_DUCK_GAIN } from '../src/engines/film/timeline';
import { buildReport, detectBlackFrames, detectFreezes, histogramSimilarity, meanLuma } from '../src/engines/film/qualityChecker';
import { buildStoryText, storyTextAt } from '../src/engines/film/storyText';
import { fitLine } from '../src/engines/film/filmPipeline';

describe('timeline', () => {
  const t = planTimeline([
    { sceneIndex: 0, clipSec: 5, voiceSec: 3 },
    { sceneIndex: 1, clipSec: 5, voiceSec: 5.2 },
    { sceneIndex: 2, clipSec: 5, voiceSec: null },
  ]);
  it('overlaps scenes by a dissolve (no black gap) and keeps order', () => {
    expect(t[1].filmStart).toBeLessThan(t[0].filmEnd);
    expect(t[2].filmStart).toBeLessThan(t[1].filmEnd);
  });
  it('slows the picture (not the voice) so a long line fits, never below MIN_RATE', () => {
    expect(t[1].playbackRate).toBeLessThan(1);
    expect(t[1].playbackRate).toBeGreaterThanOrEqual(MIN_RATE);
    expect(t[1].fits).toBe(true);
  });
  it('never overlaps two voice lines', () => {
    expect(t[1].voiceStart!).toBeGreaterThan(t[0].voiceEnd!);
  });
  it('ducks music under speech', () => {
    const d = duckingPoints(t);
    expect(d.some((p) => p.gain === MUSIC_DUCK_GAIN && p.time === t[0].voiceStart)).toBe(true);
  });
});

describe('audio analysis', () => {
  const sr = 8000;
  const tone = (sec: number, amp: number) => Float32Array.from({ length: sr * sec }, (_, i) => amp * Math.sin(i / 3));
  it('normalises quiet speech up and limits peaks', () => {
    const quiet = tone(1, 0.02);
    const g = normalizationGain(quiet);
    expect(g).toBeGreaterThan(1);
    expect(rmsDbfs(quiet.map((v) => v * g))).toBeGreaterThan(rmsDbfs(quiet));
    expect(normalizationGain(tone(1, 0.99))).toBeLessThanOrEqual(0.9);
  });
  it('finds silent gaps', () => {
    const a = new Float32Array(sr * 4);
    a.set(tone(1, 0.3), 0); a.set(tone(1, 0.3), sr * 3);
    const g = findSilences(a, sr, 1.2);
    expect(g.length).toBe(1);
    expect(g[0].start).toBeCloseTo(1, 1);
  });
});

function solid(r: number, g: number, b: number, w = 16, h = 9) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i += 4) { data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255; }
  return { data, width: w, height: h };
}

describe('quality checker', () => {
  it('detects black frames and freezes from real pixels', () => {
    const samples = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5].map((t, i) => ({ t, frame: i === 0 ? solid(0, 0, 0) : solid(100, 120, 140) }));
    expect(detectBlackFrames(samples)).toEqual([0]);
    expect(detectFreezes(samples, 1).length).toBe(1);
    expect(meanLuma(solid(255, 255, 255))).toBeCloseTo(255);
  });
  it('scores colour similarity', () => {
    expect(histogramSimilarity(solid(10, 200, 30), solid(10, 200, 30))).toBeCloseTo(1);
    expect(histogramSimilarity(solid(10, 200, 30), solid(250, 10, 10))).toBeLessThan(0.1);
  });
  it('excludes skipped checks from scores and never marks them passed', () => {
    const r = buildReport([
      { id: 'a', category: 'render', label: 'x', status: 'passed', detail: '', score: 100 },
      { id: 'f', category: 'character', label: 'face', status: 'skipped', detail: 'no model' },
      { id: 'c', category: 'captions', label: 'y', status: 'failed', detail: 'bad', score: 0, sceneIndex: 2 },
    ]);
    expect(r.scores.character).toBeNull();
    expect(r.failedScenes).toEqual([2]);
    expect(r.passedForPublish).toBe(false);
    expect(r.overall).toBeLessThan(100);
  });
});

describe('story text + line fitting', () => {
  it('keeps titles short and out of each other\'s way', () => {
    const items = buildStoryText({ title: 'The Very Long Title Of A Wonderful Magical Adventure Story', scenes: [{ sceneIndex: 0, filmStart: 0, filmEnd: 8, environment: 'old village' }, { sceneIndex: 1, filmStart: 7.6, filmEnd: 13, environment: 'forest' }] });
    expect(items[0].text.split(' ').length).toBeLessThanOrEqual(8);
    expect(storyTextAt(items, 1).length).toBe(1);
  });
  it('fits a line to the clip at a sentence boundary', () => {
    const l = fitLine('We did it! Everyone is safe now and the whole city is cheering for us tonight.', 5);
    expect(l).toBe('We did it!');
  });
});
