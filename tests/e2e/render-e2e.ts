// End-to-end check of the edit + render + caption + QC engine in a real
// browser, with synthetic fixture clips and voice lines (no provider
// keys needed). Run: npm run test:e2e
import { planTimeline } from '../../src/engines/film/timeline';
import { cuesFromWords, wordsFromAlignment, validateCaptions, toSrt, LANGS } from '../../src/engines/film/captions';
import { buildStoryText } from '../../src/engines/film/storyText';
import { renderFilm, dimensionsFor, extractEndFrame } from '../../src/engines/film/filmRenderer';
import { buildReport, detectBlackFrames, detectFreezes, histogramSimilarity, type QualityCheck } from '../../src/engines/film/qualityChecker';

const log = (s: string) => { (document.getElementById('log') as HTMLElement).textContent += `\n${s}`; };

async function main() {
  const al = await (await fetch('./fixtures/alignment.json')).json();
  const voices = await Promise.all([1, 2, 3].map(async (i) => (await fetch(`./fixtures/voice${i}.wav`)).blob()));
  const ac = new AudioContext();
  const durs = await Promise.all(voices.map(async (b) => (await ac.decodeAudioData(await b.arrayBuffer())).duration));
  const lang = (new URLSearchParams(location.search).get('lang') || 'en') as 'en' | 'ta';
  const tamil: Record<number, string> = { 1: 'இங்கிருந்து கதவு தெரிகிறது.', 2: 'இன்னும் சில அடிகள் தான்!', 3: 'வணக்கம்? உள்ளே யாராவது இருக்கிறீர்களா?' };
  const timings = planTimeline([0, 1, 2].map((i) => ({ sceneIndex: i, clipSec: 5, voiceSec: durs[i] })));
  const cues = [];
  const lines = [];
  for (const t of timings) {
    const i = t.sceneIndex + 1;
    let words = wordsFromAlignment(al[i].alignment);
    let text = al[i].text as string;
    if (lang === 'ta') {
      // Same timing, Tamil script words (checks Tamil rendering/validation).
      const tw = tamil[i].split(' ');
      words = tw.map((w, k) => ({ text: w, start: words[Math.floor((k * words.length) / tw.length)].start, end: words[Math.min(words.length - 1, Math.floor(((k + 1) * words.length) / tw.length) - 1)].end }));
      text = tamil[i];
    }
    cues.push(...cuesFromWords(words, { offset: t.voiceStart!, sceneIndex: t.sceneIndex, speaker: 'Ravi', source: 'tts-alignment', lang: LANGS[lang] }));
    lines.push({ sceneIndex: t.sceneIndex, text, audioStart: t.voiceStart!, audioEnd: t.voiceEnd! });
  }
  const cap = validateCaptions(cues, lines, LANGS[lang]);
  log(`timings ${JSON.stringify(timings)}`);
  log(`captions valid=${cap.ok} issues=${JSON.stringify(cap.issues)}`);
  const end1 = await extractEndFrame('./fixtures/clip1.mp4');
  log(`endFrame extracted: ${!!end1}`);
  const storyText = buildStoryText({ title: 'The Red Door', tagline: 'Starring Ravi', scenes: timings.map((t, k) => ({ ...t, environment: ['old village', 'old village', 'the hidden room'][k] })) });
  const { width, height } = dimensionsFor((new URLSearchParams(location.search).get('ratio') as '16:9') || '16:9', '720p');
  const out = await renderFilm({
    width, height,
    clips: [0, 1, 2].map((i) => ({ sceneIndex: i, url: `./fixtures/clip${i + 1}.mp4` })),
    timings, voices: voices.map((b, i) => ({ sceneIndex: i, blob: b })), cues, storyText,
    captionStyle: { enabled: true, showSpeaker: false }, clipAudio: false,
    onProgress: () => undefined, isCancelled: () => false,
  });
  if ('error' in out) { log(`RENDER ERROR ${out.error}`); (window as any).__done = { error: out.error }; return; }
  const checks: QualityCheck[] = [];
  const blacks = detectBlackFrames(out.samples);
  checks.push({ id: 'black', category: 'render', label: 'Black frames', status: blacks.length ? 'failed' : 'passed', detail: `${blacks.length}`, score: blacks.length ? 0 : 100 });
  const fr = detectFreezes(out.samples, 1.25);
  checks.push({ id: 'freeze', category: 'render', label: 'Freezes', status: fr.length ? 'warning' : 'passed', detail: JSON.stringify(fr), score: fr.length ? 60 : 100 });
  for (let k = 1; k < 3; k++) {
    const a = out.edges.find((e) => e.sceneIndex === k - 1)?.last;
    const b = out.edges.find((e) => e.sceneIndex === k)?.first;
    const s = a && b ? Math.round(histogramSimilarity(a, b) * 100) : -1;
    checks.push({ id: `cut${k}`, category: 'continuity', label: `cut ${k}`, status: s >= 62 ? 'passed' : 'warning', detail: `${s}%`, score: s });
  }
  const rep = buildReport(checks);
  const buf = new Uint8Array(await out.blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  (window as any).__done = { b64: btoa(bin), ext: out.extension, mime: out.mimeType, dur: out.durationSec, samples: out.samples.length, report: rep, srt: toSrt(cues), cap };
  log(`done ${out.extension} ${buf.length} bytes, report ${JSON.stringify(rep.scores)}`);
}
main().catch((e) => { log(`FAIL ${e}`); (window as any).__done = { error: String(e) }; });
