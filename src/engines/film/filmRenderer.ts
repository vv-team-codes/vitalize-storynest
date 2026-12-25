// Final film renderer (in the browser).
//
// ROOT CAUSES this replaces (old joinVideoClips):
//  - hard cuts only; clip N+1 started from an unrelated frame
//  - voice lines cut at clip end; no ducking; no normalisation
//  - no caption layer and no title layer at all
//  - timing driven by requestAnimationFrame + element clocks, which
//    drift apart (audio/video desync) and stop in background tabs
// Now: one master clock (the AudioContext clock) drives everything.
// Voice lines are decoded AudioBuffers scheduled at exact timeline
// positions; clips start at their timeline position with their planned
// playback rate; consecutive clips overlap by a short dissolve (no
// black frames); captions and story text are drawn as two independent
// layers; output is a constant 24 fps.
//
// Honest limits: rendering is real-time and needs this tab in the
// foreground; MP4 output depends on the browser's MediaRecorder
// (Chrome/Edge/Safari produce MP4, Firefox produces WebM).

import { cueAt, type CaptionCue } from './captions';
import { fadeAlpha, storyTextAt, type StoryTextItem, type StoryTextStyle, DEFAULT_STORY_TEXT_STYLE } from './storyText';
import { MUSIC_BED_GAIN, duckingPoints, filmDuration, normalizationGain, type SceneTiming } from './timeline';
import type { TitleLine } from '../storyMovie';
import type { FrameLike, SampledFrame } from './qualityChecker';

export interface RenderClip {
  sceneIndex: number;
  url: string;
}

export interface RenderVoice {
  sceneIndex: number;
  blob: Blob;
}

export interface CaptionStyle {
  enabled: boolean;
  showSpeaker: boolean;
}

export interface RenderInput {
  width: number;
  height: number;
  clips: RenderClip[];
  timings: SceneTiming[];
  voices: RenderVoice[];
  cues: CaptionCue[];
  storyText: StoryTextItem[];
  captionStyle: CaptionStyle;
  storyTextStyle?: StoryTextStyle;
  clipAudio: boolean; // the clips carry their own sound (music/ambience)
  /** Clip loudness normally / under the narrator (clips that hold the characters' speech need a high bed). */
  clipGain?: { bed: number; duck: number };
  /** Painted storybook title over the opening and a closing "The End" card. */
  cards?: { title: TitleLine[]; titleUntil: number; endSec: number };
  fps?: number;
  /** Stop with the error 'covered' when the browser slows this page down, instead of recording a choppy film. */
  stopIfCovered?: boolean;
  onProgress: (pct: number) => void;
  isCancelled: () => boolean;
}

export interface RenderOutput {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mimeType: string;
  durationSec: number;
  samples: SampledFrame[]; // small output frames every 0.25 s (QC)
  edges: { sceneIndex: number; first?: FrameLike; last?: FrameLike }[]; // per-clip edge frames (QC continuity)
  voiceSamples: { sceneIndex: number; start: number; samples: Float32Array; sampleRate: number }[];
}

const SAMPLE_W = 64;
const CAPTION_FONT = '"Noto Sans", "Noto Sans Tamil", Inter, Arial, sans-serif';

function loadVideo(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.crossOrigin = 'anonymous';
    v.preload = 'auto';
    v.playsInline = true;
    v.muted = false;
    v.src = url;
    let done = false;
    const ok = () => { if (!done) { done = true; resolve(v); } };
    v.oncanplaythrough = ok;
    v.onloadeddata = () => window.setTimeout(ok, 1500);
    v.onerror = () => { if (!done) { done = true; reject(new Error('clip failed to load')); } };
    window.setTimeout(ok, 20000);
  });
}

function pickMime(): { mimeType: string; extension: 'mp4' | 'webm' } {
  const cands: [string, 'mp4' | 'webm'][] = [
    ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'mp4'],
    ['video/mp4;codecs=avc1,mp4a', 'mp4'],
    ['video/mp4', 'mp4'],
    ['video/webm;codecs=vp9,opus', 'webm'],
    ['video/webm;codecs=vp8,opus', 'webm'],
    ['video/webm', 'webm'],
  ];
  for (const [m, e] of cands) if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return { mimeType: m, extension: e };
  return { mimeType: 'video/webm', extension: 'webm' };
}

function drawCover(ctx: CanvasRenderingContext2D, v: HTMLVideoElement, w: number, h: number) {
  const vw = v.videoWidth || w;
  const vh = v.videoHeight || h;
  const s = Math.max(w / vw, h / vh); // cover: consistent aspect, no letterbox bars
  const dw = vw * s;
  const dh = vh * s;
  ctx.drawImage(v, (w - dw) / 2, (h - dh) / 2, dw, dh);
}


export function drawCaption(ctx: CanvasRenderingContext2D, cue: CaptionCue, w: number, h: number, style: CaptionStyle) {
  const vertical = h > w;
  const size = Math.round(vertical ? w * 0.052 : h * 0.046);
  ctx.save();
  ctx.font = `800 ${size}px ${CAPTION_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const lines = style.showSpeaker && cue.speaker ? [`${cue.speaker}: ${cue.lines[0]}`, ...cue.lines.slice(1)] : cue.lines;
  const lh = size * 1.32;
  const padY = size * 0.35;
  const boxH = lines.length * lh + padY * 2;
  const bottomSafe = h * (vertical ? 0.14 : 0.07); // title-safe / UI-safe area
  const y0 = h - bottomSafe - boxH;
  // Reference style: white bold captions with thick black outline, no box.
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = Math.max(3, size * 0.16);
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = size * 0.08;
  lines.forEach((l, i) => { const y = y0 + padY + lh * (i + 0.78); ctx.strokeText(l, w / 2, y, w * 0.94); ctx.fillText(l, w / 2, y, w * 0.94); });
  ctx.restore();
}

export function drawStoryText(ctx: CanvasRenderingContext2D, item: StoryTextItem, t: number, w: number, h: number, style: StoryTextStyle) {
  const a = fadeAlpha(item, t);
  if (a <= 0) return;
  const k = Math.min(1, (t - item.start) / 0.8);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = h * 0.02;
  const base = Math.min(w, h * 16 / 9);
  if (item.kind === 'title' || item.kind === 'end' || item.kind === 'chapter') {
    const size = Math.round(base * (item.kind === 'chapter' ? 0.04 : 0.062));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = style.color;
    ctx.font = `700 ${size}px ${style.font}`;
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${Math.round(size * 0.12 * (1.4 - 0.4 * k))}px`;
    const y = h * 0.42 + (1 - k) * h * 0.015;
    ctx.fillText(item.text.toUpperCase(), w / 2, y, w * 0.88);
    ctx.fillStyle = style.accent;
    ctx.fillRect(w / 2 - w * 0.06 * k, y + size * 0.75, w * 0.12 * k, Math.max(2, size * 0.04));
    if (item.sub) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = `italic 400 ${Math.round(size * 0.42)}px ${style.font}`;
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '1px';
      ctx.fillText(item.sub, w / 2, y + size * 1.35, w * 0.86);
    }
  } else {
    // location / highlight: upper-left third, never in the caption area
    const size = Math.round(base * 0.028);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const x = w * 0.06 + (1 - k) * -w * 0.01;
    const y = h * 0.08;
    ctx.fillStyle = style.accent;
    ctx.fillRect(x, y, Math.max(2, size * 0.12), size * 1.3);
    ctx.fillStyle = style.color;
    ctx.font = `600 ${size}px ${style.font}`;
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${Math.round(size * 0.18)}px`;
    ctx.fillText(item.text.toUpperCase(), x + size * 0.6, y + size * 0.12, w * 0.6);
  }
  ctx.restore();
}

/** Storybook title in the sample's style: heavy rounded letters, colour gradient, dark outline. */
export function drawPaintedTitle(ctx: CanvasRenderingContext2D, lines: TitleLine[], w: number, top: number, alpha: number) {
  const TONES = { gold: ['#FFF3A6', '#F5A81C'], white: ['#FFFFFF', '#F3E8CF'], mint: ['#E4FFE9', '#5CC79B'] } as const;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  let y = top;
  for (const l of lines) {
    let size = w * 0.17 * l.size;
    const font = () => `900 ${Math.round(size)}px Nunito, "Baloo 2", "Trebuchet MS", sans-serif`;
    ctx.font = font();
    // Shrink a little, then wrap to two lines when still too wide.
    const max = w * 0.9;
    let rows = [l.text];
    const width = ctx.measureText(l.text).width;
    if (width > max * 1.25 && l.text.includes(' ')) {
      const ws = l.text.split(' ');
      let best = 1;
      for (let k = 1; k < ws.length; k++) if (Math.abs(ws.slice(0, k).join(' ').length - l.text.length / 2) < Math.abs(ws.slice(0, best).join(' ').length - l.text.length / 2)) best = k;
      rows = [ws.slice(0, best).join(' '), ws.slice(best).join(' ')];
    }
    const widest = Math.max(...rows.map((r) => ctx.measureText(r).width));
    if (widest > max) { size *= max / widest; ctx.font = font(); }
    for (const row of rows) {
      y += size * 1.04;
      const g = ctx.createLinearGradient(0, y - size * 0.8, 0, y + size * 0.1);
      g.addColorStop(0, TONES[l.tone][0]);
      g.addColorStop(1, TONES[l.tone][1]);
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = size * 0.18;
      ctx.shadowOffsetY = size * 0.05;
      ctx.strokeStyle = '#2A1A3A';
      ctx.lineWidth = size * 0.16;
      ctx.strokeText(row, w / 2, y);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = g;
      ctx.fillText(row, w / 2, y);
    }
  }
  ctx.restore();
}

function grab(src: CanvasImageSource, w: number, h: number): FrameLike {
  const sw = SAMPLE_W;
  const sh = Math.max(1, Math.round((SAMPLE_W * h) / w));
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(src, 0, 0, sw, sh);
  const d = x.getImageData(0, 0, sw, sh);
  return { data: d.data, width: sw, height: sh };
}

export async function renderFilm(input: RenderInput): Promise<RenderOutput | { error: string }> {
  const { width: w, height: h } = input;
  const fps = input.fps || 24;
  const style = input.storyTextStyle || DEFAULT_STORY_TEXT_STYLE;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { error: 'Canvas 2D context unavailable' };
  try { await (document as Document & { fonts?: FontFaceSet }).fonts?.ready; } catch { /* ignore */ }

  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:10px;overflow:hidden;';
  document.body.appendChild(holder);
  const AC = window.AudioContext;
  if (!AC) return { error: 'This browser has no Web Audio support.' };
  const actx = new AC();
  const dest = actx.createMediaStreamDestination();
  const filmSec = filmDuration(input.timings);
  const total = filmSec + (input.cards?.endSec || 0);
  const endStill = document.createElement('canvas');

  try {
    // 1. Preload every clip + decode every voice line BEFORE recording.
    const videos = new Map<number, HTMLVideoElement>();
    for (const c of input.clips) {
      if (input.isCancelled()) return { error: 'cancelled' };
      const v = await loadVideo(c.url);
      v.muted = !input.clipAudio;
      holder.appendChild(v);
      videos.set(c.sceneIndex, v);
    }
    const voiceBufs = new Map<number, AudioBuffer>();
    const voiceSamples: RenderOutput['voiceSamples'] = [];
    for (const vo of input.voices) {
      try {
        const buf = await actx.decodeAudioData(await vo.blob.arrayBuffer());
        voiceBufs.set(vo.sceneIndex, buf);
      } catch { /* a line that cannot decode is reported by QC as missing */ }
    }
    const first = videos.get(input.timings[0]?.sceneIndex);
    if (!first) return { error: 'No clips to render.' };
    try { drawCover(ctx, first, w, h); ctx.getImageData(0, 0, 1, 1); } catch {
      return { error: 'The clip host blocks reading video frames in this browser (CORS) — the clips can still be played one by one.' };
    }

    // 2. Audio graph: music/clip bus (ducked) + voice bus (normalised).
    const musicBus = actx.createGain();
    musicBus.connect(dest);
    const voiceBus = actx.createDynamicsCompressor(); // gentle glue, catches peaks
    voiceBus.threshold.value = -18;
    voiceBus.ratio.value = 3;
    voiceBus.attack.value = 0.005;
    voiceBus.release.value = 0.15;
    voiceBus.connect(dest);
    if (input.clipAudio) {
      for (const v of videos.values()) {
        try { actx.createMediaElementSource(v).connect(musicBus); } catch { /* ignore */ }
      }
    }

    const stream = canvas.captureStream(0);
    const track = stream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame?: () => void };
    const { mimeType, extension } = pickMime();
    const recorder = new MediaRecorder(new MediaStream([track, ...dest.stream.getAudioTracks()]), {
      mimeType,
      videoBitsPerSecond: Math.round(Math.min(8000000, Math.max(1500000, w * h * fps * 0.12))),
      audioBitsPerSecond: 160000,
    });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<Blob>((res) => { recorder.onstop = () => res(new Blob(chunks, { type: mimeType })); });

    if (actx.state === 'suspended') await actx.resume().catch(() => undefined);
    const t0 = actx.currentTime + 0.25; // master clock origin

    // Schedule voices + ducking on the audio clock (sample-accurate).
    for (const tm of input.timings) {
      const buf = voiceBufs.get(tm.sceneIndex);
      if (!buf || tm.voiceStart === null) continue;
      const src = actx.createBufferSource();
      src.buffer = buf;
      const g = actx.createGain();
      const ch = buf.getChannelData(0);
      g.gain.value = normalizationGain(ch);
      src.connect(g);
      g.connect(voiceBus);
      src.start(t0 + tm.voiceStart);
      voiceSamples.push({ sceneIndex: tm.sceneIndex, start: tm.voiceStart, samples: ch, sampleRate: buf.sampleRate });
    }
    for (const p of duckingPoints(input.timings)) musicBus.gain.linearRampToValueAtTime(input.clipGain ? (p.gain === MUSIC_BED_GAIN ? input.clipGain.bed : input.clipGain.duck) : p.gain, t0 + p.time);

    recorder.start(500);
    const samples: SampledFrame[] = [];
    const edges = new Map<number, { sceneIndex: number; first?: FrameLike; last?: FrameLike }>();
    const started = new Set<number>();
    let nextSampleAt = 0;
    let frameNo = 0;
    let covered = false;
    let lastTick = 0;

    await new Promise<void>((resolve) => {
      const tick = () => {
        if (input.isCancelled()) { resolve(); return; }
        const t = actx.currentTime - t0;
        if (t < 0) { window.setTimeout(tick, 5); return; }
        // A hidden or covered window gets about one frame a second.
        if (input.stopIfCovered && (document.hidden || t - lastTick > 0.7)) { covered = true; resolve(); return; }
        lastTick = t;
        // Start / stop clips on the master clock.
        for (const tm of input.timings) {
          const v = videos.get(tm.sceneIndex);
          if (!v) continue;
          if (!started.has(tm.sceneIndex) && t >= tm.filmStart - 0.04) {
            started.add(tm.sceneIndex);
            v.playbackRate = tm.playbackRate;
            try { v.currentTime = 0; } catch { /* ignore */ }
            void v.play().catch(() => undefined);
          }
          if (started.has(tm.sceneIndex) && t > tm.filmEnd + 0.1 && !v.paused) v.pause();
        }
        // Draw: base clip, then the next clip dissolving in.
        const active = input.timings.filter((tm) => t >= tm.filmStart && t < tm.filmEnd);
        const drawList = active.length ? active : [input.timings[input.timings.length - 1]];
        drawList.forEach((tm, k) => {
          const v = videos.get(tm.sceneIndex);
          if (!v) return;
          ctx.globalAlpha = k === 0 ? 1 : Math.min(1, Math.max(0, (t - tm.filmStart) / Math.max(0.01, (drawList[0].filmEnd - tm.filmStart))));
          drawCover(ctx, v, w, h);
          ctx.globalAlpha = 1;
          const e = edges.get(tm.sceneIndex) || { sceneIndex: tm.sceneIndex };
          if (!e.first && t >= tm.filmStart + 0.05) e.first = grab(v, w, h);
          if (t >= tm.filmEnd - 0.12) e.last = grab(v, w, h);
          edges.set(tm.sceneIndex, e);
        });
        if (input.cards) {
          if (t < input.cards.titleUntil + 0.4) drawPaintedTitle(ctx, input.cards.title, w, h * 0.03, Math.min(1, (t - 0.2) / 0.6, (input.cards.titleUntil + 0.4 - t) / 0.4));
          if (t >= filmSec) {
            if (!endStill.width || !endStill.dataset.ready) {
              // Tiny copy scaled back up = a soft blur in every browser.
              endStill.width = 36; endStill.height = Math.round((36 * h) / w);
              endStill.getContext('2d')!.drawImage(canvas, 0, 0, endStill.width, endStill.height);
              endStill.dataset.ready = '1';
            }
            const k = Math.min(1, (t - filmSec) / 0.6);
            ctx.save();
            ctx.globalAlpha = k; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(endStill, 0, 0, w, h);
            ctx.globalAlpha = 0.18 * k; ctx.fillStyle = '#1A1030'; ctx.fillRect(0, 0, w, h);
            ctx.restore();
            drawPaintedTitle(ctx, [{ text: 'The End', tone: 'gold', size: 0.95 }], w, h * 0.3, k);
            drawPaintedTitle(ctx, input.cards.title.map((l) => ({ ...l, size: l.size * 0.55 })), w, h * 0.44, k);
          }
        }
        if (style.enabled) for (const it of storyTextAt(input.storyText, t)) drawStoryText(ctx, it, t, w, h, style);
        if (input.captionStyle.enabled) {
          const cue = cueAt(input.cues, t);
          if (cue) drawCaption(ctx, cue, w, h, input.captionStyle);
        }
        try { track.requestFrame?.(); } catch { /* ignore */ }
        if (t >= nextSampleAt) { samples.push({ t, frame: grab(canvas, w, h) }); nextSampleAt += 0.25; }
        input.onProgress(Math.min(99, Math.round((t / total) * 100)));
        frameNo++;
        if (t >= total) { resolve(); return; }
        const nextAt = t0 + frameNo / fps;
        window.setTimeout(tick, Math.max(0, (nextAt - actx.currentTime) * 1000));
      };
      tick();
    });
    for (const v of videos.values()) v.pause();
    recorder.stop();
    const blob = await stopped;
    if (input.isCancelled()) return { error: 'cancelled' };
    if (covered) return { error: 'covered' };
    input.onProgress(100);
    return { blob, extension, mimeType, durationSec: total, samples, edges: [...edges.values()], voiceSamples };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Render failed' };
  } finally {
    holder.remove();
    void actx.close().catch(() => undefined);
  }
}

/** Last frame of a clip as a JPEG data URL (continuity hand-off). */
export async function extractEndFrame(url: string, maxWidth = 1280): Promise<string | null> {
  try {
    const v = await loadVideo(url);
    v.muted = true;
    const dur = Number.isFinite(v.duration) ? v.duration : 5;
    await new Promise<void>((res) => { v.onseeked = () => res(); v.currentTime = Math.max(0, dur - 0.08); window.setTimeout(res, 4000); });
    const s = Math.min(1, maxWidth / (v.videoWidth || maxWidth));
    const c = document.createElement('canvas');
    c.width = Math.round((v.videoWidth || 1280) * s);
    c.height = Math.round((v.videoHeight || 720) * s);
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.9);
  } catch {
    return null; // CORS-blocked host: caller records that continuity was not linked
  }
}

export function dimensionsFor(ratio: '16:9' | '9:16' | '1:1', quality: '720p' | '1080p'): { width: number; height: number } {
  const base = quality === '1080p' ? 1080 : 720;
  if (ratio === '16:9') return { width: Math.round((base * 16) / 9 / 2) * 2, height: base };
  if (ratio === '9:16') return { width: Math.round((base * 9) / 16 / 2) * 2, height: base };
  return { width: base, height: base };
}
