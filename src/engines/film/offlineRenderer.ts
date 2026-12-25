// Builds the finished film frame by frame with WebCodecs instead of
// recording it in real time. Every output frame is decoded, drawn and
// encoded in turn, so the picture is a steady 24 fps even when the
// window is covered, the tab is in the background or the computer is
// slow. Returns null when this browser cannot do it (the caller then
// records in real time with renderFilm).
import { ALL_FORMATS, AudioBufferSource, BlobSource, BufferTarget, CanvasSource, Input, Mp4OutputFormat, Output, VideoSampleSink, canEncodeAudio, canEncodeVideo, type VideoSample } from 'mediabunny';
import { drawOverlays, type RenderInput } from './filmRenderer';
import { MUSIC_BED_GAIN, duckingPoints, filmDuration, normalizationGain } from './timeline';

const RATE = 48000;
const VIDEO_BITRATE = 4_000_000; // a 90 s film is about 45 MB
const AUDIO_BITRATE = 160_000;

/** The whole soundtrack: clip sound (ducked under the narrator) plus the narrator. */
async function mixAudio(input: RenderInput, clips: Map<number, Blob>, total: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(total * RATE), RATE);
  const musicBus = ctx.createGain();
  musicBus.connect(ctx.destination);
  const voiceBus = ctx.createDynamicsCompressor();
  voiceBus.threshold.value = -18;
  voiceBus.ratio.value = 3;
  voiceBus.attack.value = 0.005;
  voiceBus.release.value = 0.15;
  voiceBus.connect(ctx.destination);
  for (const p of duckingPoints(input.timings)) musicBus.gain.linearRampToValueAtTime(input.clipGain ? (p.gain === MUSIC_BED_GAIN ? input.clipGain.bed : input.clipGain.duck) : p.gain, p.time);
  for (const tm of input.timings) {
    const clip = clips.get(tm.sceneIndex);
    if (input.clipAudio && clip) {
      const buf = await ctx.decodeAudioData(await clip.arrayBuffer()).catch(() => null); // a clip may have no sound
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = tm.playbackRate;
        const g = ctx.createGain();
        const end = Math.min(tm.filmEnd, tm.filmStart + buf.duration / tm.playbackRate);
        g.gain.setValueAtTime(0, tm.filmStart);
        g.gain.linearRampToValueAtTime(1, tm.filmStart + 0.08);
        g.gain.setValueAtTime(1, Math.max(tm.filmStart + 0.08, end - 0.15));
        g.gain.linearRampToValueAtTime(0, end);
        src.connect(g);
        g.connect(musicBus);
        src.start(tm.filmStart);
        src.stop(end);
      }
    }
    const voice = input.voices.find((v) => v.sceneIndex === tm.sceneIndex);
    if (voice && tm.voiceStart !== null) {
      const buf = await ctx.decodeAudioData(await voice.blob.arrayBuffer());
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = normalizationGain(buf.getChannelData(0));
      src.connect(g);
      g.connect(voiceBus);
      src.start(tm.voiceStart);
    }
  }
  return ctx.startRendering();
}

function drawSample(ctx: CanvasRenderingContext2D, s: VideoSample, w: number, h: number) {
  const k = Math.max(w / s.displayWidth, h / s.displayHeight);
  const dw = s.displayWidth * k;
  const dh = s.displayHeight * k;
  s.draw(ctx, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

export async function renderFilmOffline(input: RenderInput): Promise<{ blob: Blob; extension: 'mp4' } | { error: string } | null> {
  const { width: w, height: h, timings } = input;
  const fps = input.fps || 24;
  const last = timings[timings.length - 1];
  if (!last || typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const inputs: Input[] = [];
  const streams = new Map<number, AsyncGenerator<VideoSample | null, void, unknown>>();
  const held = new Map<number, VideoSample>();
  let output: Output | null = null;
  try {
    if (!(await canEncodeVideo('avc', { width: w, height: h, bitrate: VIDEO_BITRATE })) || !(await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: RATE, bitrate: AUDIO_BITRATE }))) return null;
    await document.fonts?.ready;
    const filmSec = filmDuration(timings);
    const total = filmSec + (input.cards?.endSec || 0);
    const frames = Math.round(total * fps);

    const clips = new Map<number, Blob>();
    for (const c of input.clips) {
      if (input.isCancelled()) return { error: 'cancelled' };
      clips.set(c.sceneIndex, await (await fetch(c.url)).blob());
    }
    const sound = await mixAudio(input, clips, total);

    for (const tm of timings) {
      const clip = clips.get(tm.sceneIndex);
      if (!clip) return null;
      const src = new Input({ source: new BlobSource(clip), formats: ALL_FORMATS });
      inputs.push(src);
      const track = await src.getPrimaryVideoTrack();
      if (!track || !(await track.canDecode())) return null;
      const times: number[] = [];
      for (let n = 0; n < frames; n++) {
        const t = n / fps;
        if (t >= tm.filmStart && t < tm.filmEnd) times.push((t - tm.filmStart) * tm.playbackRate);
      }
      streams.set(tm.sceneIndex, new VideoSampleSink(track).samplesAtTimestamps(times));
    }

    const target = new BufferTarget();
    output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const video = new CanvasSource(canvas, { codec: 'avc', bitrate: VIDEO_BITRATE });
    const audio = new AudioBufferSource({ codec: 'aac', bitrate: AUDIO_BITRATE });
    output.addVideoTrack(video, { frameRate: fps });
    output.addAudioTrack(audio);
    await output.start();
    await audio.add(sound);
    audio.close();

    const endStill = document.createElement('canvas');
    for (let n = 0; n < frames; n++) {
      if (input.isCancelled()) { await output.cancel(); return { error: 'cancelled' }; }
      const t = n / fps;
      const active = timings.filter((tm) => t >= tm.filmStart && t < tm.filmEnd);
      for (const tm of active) {
        const next = await streams.get(tm.sceneIndex)!.next();
        if (next.value) { held.get(tm.sceneIndex)?.close(); held.set(tm.sceneIndex, next.value); }
      }
      const list = active.length ? active : [last];
      list.forEach((tm, k) => {
        const s = held.get(tm.sceneIndex);
        if (!s) return;
        ctx.globalAlpha = k === 0 ? 1 : Math.min(1, Math.max(0, (t - tm.filmStart) / Math.max(0.01, list[0].filmEnd - tm.filmStart)));
        drawSample(ctx, s, w, h);
        ctx.globalAlpha = 1;
      });
      for (const [i, s] of held) if (i !== last.sceneIndex && !list.some((tm) => tm.sceneIndex === i)) { s.close(); held.delete(i); }
      drawOverlays(ctx, canvas, endStill, input, t);
      await video.add(t, 1 / fps);
      if (n % 12 === 0) input.onProgress(Math.min(99, Math.round((100 * n) / frames)));
    }
    video.close();
    await output.finalize();
    if (!target.buffer) return null;
    input.onProgress(100);
    return { blob: new Blob([target.buffer], { type: 'video/mp4' }), extension: 'mp4' };
  } catch (e) {
    console.warn('Frame-by-frame film failed, recording instead:', e);
    await output?.cancel().catch(() => undefined);
    return null;
  } finally {
    for (const g of streams.values()) void g.return().catch(() => undefined);
    for (const s of held.values()) s.close();
    for (const i of inputs) i.dispose();
  }
}
