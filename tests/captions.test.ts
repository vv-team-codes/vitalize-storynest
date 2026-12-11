import { describe, it, expect } from 'vitest';
import {
  wordsFromAlignment, cuesFromWords, validateCaptions, alignScriptToAsr, estimateWordTimes,
  wordErrorRate, breakLines, glen, toSrt, toVtt, cueAt, LANGS, SILENCE_BREAK_SEC,
} from '../src/engines/film/captions';

function alignmentFor(text: string, wordDur = 0.3, gapAfter: Record<number, number> = {}) {
  const characters: string[] = []; const s: number[] = []; const e: number[] = [];
  let t = 0.1; let w = 0;
  for (const ch of Array.from(text)) {
    characters.push(ch);
    if (ch === ' ') { s.push(t); e.push(t); t += gapAfter[w] || 0; w++; continue; }
    s.push(t); t += wordDur / 5; e.push(t);
  }
  return { characters, character_start_times_seconds: s, character_end_times_seconds: e };
}

describe('captions from TTS alignment', () => {
  const script = 'Hello Mia, are you ready to fly? Then hold my hand.';
  const words = wordsFromAlignment(alignmentFor(script));
  it('keeps exact script words', () => {
    expect(words.map((w) => w.text).join(' ')).toBe(script);
  });
  it('builds cues offset onto the film timeline and matching the script', () => {
    const cues = cuesFromWords(words, { offset: 10, sceneIndex: 0, source: 'tts-alignment' });
    expect(cues[0].start).toBeGreaterThanOrEqual(10);
    const v = validateCaptions(cues, [{ sceneIndex: 0, text: script, audioStart: 10, audioEnd: 20 }]);
    expect(v.spellingMatchesScript).toBe(true);
    expect(v.overlaps).toBe(0);
    expect(v.needsReview).toBe(false);
  });
  it('ends a cue at a silence so captions disappear during pauses', () => {
    const w = wordsFromAlignment(alignmentFor('One two three four five six', 0.3, { 2: SILENCE_BREAK_SEC + 0.5 }));
    const cues = cuesFromWords(w, { offset: 0, sceneIndex: 0, source: 'tts-alignment' });
    expect(cues.length).toBe(2);
    const gapMid = (w[2].end + w[3].start) / 2;
    expect(cueAt(cues, gapMid)).toBeNull();
  });
  it('flags text that differs from the script (spelling)', () => {
    const cues = cuesFromWords(words, { offset: 0, sceneIndex: 0, source: 'tts-alignment' });
    cues[0].lines[0] = cues[0].lines[0].replace('Hello', 'Helo');
    expect(validateCaptions(cues, [{ sceneIndex: 0, text: script, audioStart: 0, audioEnd: 9 }]).spellingMatchesScript).toBe(false);
  });
});

describe('ASR alignment + WER', () => {
  it('maps recognised timings onto script words, keeping script spelling', () => {
    const asr = [
      { text: 'hello', start: 0, end: 0.4 }, { text: 'mya', start: 0.5, end: 0.8 },
      { text: 'lets', start: 0.9, end: 1.1 }, { text: 'go', start: 1.2, end: 1.4 },
    ];
    const r = alignScriptToAsr("Hello Mia, let's go!", asr);
    expect(r.words.map((w) => w.text)).toEqual(['Hello', 'Mia,', "let's", 'go!']);
    expect(r.words[1].start).toBe(0.5);
    expect(r.confidence).toBeGreaterThan(0.4);
  });
  it('interpolates unmatched script words', () => {
    const r = alignScriptToAsr('a b c d', [{ text: 'a', start: 0, end: 1 }, { text: 'd', start: 3, end: 4 }]);
    expect(r.words[1].start).toBeGreaterThanOrEqual(1);
    expect(r.words[2].end).toBeLessThanOrEqual(3.0001);
  });
  it('computes word error rate', () => {
    expect(wordErrorRate('the cat sat', 'the cat sat')).toBe(0);
    expect(wordErrorRate('the cat sat', 'the bat sat')).toBeCloseTo(1 / 3);
  });
  it('marks estimated timing for review', () => {
    const w = estimateWordTimes('one two three', 1.5);
    const cues = cuesFromWords(w, { offset: 0, sceneIndex: 0, source: 'estimated' });
    expect(validateCaptions(cues, [{ sceneIndex: 0, text: 'one two three', audioStart: 0, audioEnd: 1.5 }]).needsReview).toBe(true);
  });
});

describe('Tamil + layout', () => {
  it('counts Tamil graphemes, not code points', () => {
    expect(glen('தமிழ்')).toBe(3); // த மி ழ்
  });
  it('breaks long lines into two balanced lines within the limit', () => {
    const lines = breakLines('This is a fairly long caption line that should be split nicely in two', LANGS.en.maxLineChars);
    expect(lines.length).toBe(2);
    lines.forEach((l) => expect(glen(l)).toBeLessThanOrEqual(LANGS.en.maxLineChars));
  });
  it('renders Tamil captions unchanged (NFC)', () => {
    const script = 'வணக்கம் மியா, பறக்க தயாரா?';
    const cues = cuesFromWords(wordsFromAlignment(alignmentFor(script)), { offset: 0, sceneIndex: 0, source: 'tts-alignment', lang: LANGS.ta });
    expect(cues.map((c) => c.lines.join(' ')).join(' ')).toBe(script.normalize('NFC'));
  });
  it('exports SRT and VTT', () => {
    const cues = cuesFromWords(wordsFromAlignment(alignmentFor('Hi there')), { offset: 61.5, sceneIndex: 0, source: 'tts-alignment', speaker: 'Mia' });
    expect(toSrt(cues)).toMatch(/^1\n00:01:01,\d{3} --> 00:01:0\d,\d{3}\nHi there/);
    expect(toVtt(cues)).toMatch(/^WEBVTT/);
    expect(toVtt(cues)).toContain('<v Mia>');
  });
});
