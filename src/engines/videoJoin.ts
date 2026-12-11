// Joining real video clips into ONE finished file, in this browser.
// The clips play one after another onto a canvas (with their sound
// mixed in) and the result is recorded into a single download. If the
// join cannot run (for example the clip host blocks canvas reads),
// the caller falls back to playing the clips in order — a joined
// file is never faked.
import { getCanvasDimensions } from './mediaEngine';
import type { AspectRatio, VideoQuality } from '../types/ekiddy';

// NOTE (user rule, 10 Dec 2026): rasterizeSceneFrame (the canvas
// scene-card used as a clip first frame) was removed. A clip's first
// frame is now only a real image: the sent photo / a real generated
// still, or the previous clip's last frame. Never a scene card.

export async function extractLastFrame(
  videoUrl: string,
  ratio: AspectRatio,
  maxWidth = 1024
): Promise<string | null> {
  try {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'auto';
    video.src = videoUrl;
    await new Promise<void>((resolve, reject) => {
      const to = window.setTimeout(() => reject(new Error('timeout')), 30000);
      video.onloadedmetadata = () => {
        window.clearTimeout(to);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(to);
        reject(new Error('load failed'));
      };
    });
    const { width, height } = getCanvasDimensions(ratio, '720p');
    const scale = Math.min(1, maxWidth / width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    video.currentTime = Math.max(0, (video.duration || 8) - 0.15);
    await new Promise<void>((resolve) => {
      const done = () => resolve();
      video.onseeked = done;
      window.setTimeout(done, 4000);
    });
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return null;
  }
}

// requestAnimationFrame stops in a background tab, which froze the
// join; fall back to a timer there so the film still finishes.
// (Some embedded or background views stop animation frames without
// reporting the page as hidden, so a timer always races the frame.)
function nextFrame(fn: () => void): number {
  let ran = false;
  const run = () => {
    if (ran) return;
    ran = true;
    fn();
  };
  requestAnimationFrame(run);
  return window.setTimeout(run, 40) as unknown as number;
}

// Closing title card: the last frame darkens and the hero's name fades
// in, movie-poster style, for a few seconds of the recording.
function drawEndTitle(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: { title: string; subtitle?: string; tagline?: string },
  ms: number,
  pushFrame?: () => void
): Promise<void> {
  const base = document.createElement('canvas');
  base.width = w;
  base.height = h;
  base.getContext('2d')?.drawImage(ctx.canvas, 0, 0);
  const started = performance.now();
  return new Promise((resolve) => {
    const frame = () => {
      const k = Math.min(1, (performance.now() - started) / 1200);
      ctx.drawImage(base, 0, 0);
      ctx.fillStyle = `rgba(5, 8, 30, ${0.65 * k})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = k;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = h * 0.02;
      ctx.fillStyle = '#FFD45C';
      ctx.font = `900 ${Math.round(h * 0.13)}px Nunito, Inter, Arial, sans-serif`;
      ctx.fillText(t.title, w / 2, h * (t.subtitle ? 0.4 : 0.47));
      if (t.subtitle) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 ${Math.round(h * 0.06)}px Nunito, Inter, Arial, sans-serif`;
        ctx.fillText(t.subtitle, w / 2, h * 0.55);
      }
      if (t.tagline) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = `600 ${Math.round(h * 0.035)}px Inter, Arial, sans-serif`;
        ctx.fillText(t.tagline, w / 2, h * (t.subtitle ? 0.67 : 0.6));
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      pushFrame?.();
      if (performance.now() - started >= ms) resolve();
      else nextFrame(frame);
    };
    nextFrame(frame);
  });
}

function loadClipVideo(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.preload = 'auto';
    video.playsInline = true;
    video.src = url;
    let settled = false;
    const ok = () => { if (!settled) { settled = true; resolve(video); } };
    // Wait until enough is buffered to play through without stalling;
    // a stall mid-recording is baked into the file as lag/freeze.
    video.oncanplaythrough = ok;
    video.onloadeddata = () => window.setTimeout(ok, 1500);
    video.onerror = () => { if (!settled) { settled = true; reject(new Error('clip failed to load')); } };
    window.setTimeout(ok, 20000);
  });
}

export async function joinVideoClips(
  clipUrls: string[],
  opts: {
    ratio: AspectRatio;
    quality: VideoQuality;
    preferredFormat: 'webm' | 'mp4';
    onProgress: (pct: number) => void;
    isCancelled: () => boolean;
    narrationUrls?: (string | null)[];
    clipVolume?: number;
    endTitle?: { title: string; subtitle?: string; tagline?: string };
    maxClipSec?: number;
  }
): Promise<{ blob: Blob; extension: string } | { error: string }> {
  const { width, height } = getCanvasDimensions(opts.ratio, opts.quality);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { error: 'Canvas 2D context unavailable' };

  // LAG FIX (user complaint 10 Dec 20:46). Root causes of the old join:
  //  1. Clips loaded one-by-one WHILE recording -> every load gap was
  //     recorded as a freeze between clips.
  //  2. Source clips are 16 fps but canvas.captureStream(30) + rAF
  //     drawing duplicated frames unevenly -> judder/lag look.
  //  3. No bitrate set + VP9 software encode -> encoder drops frames
  //     on phones, baked into the file.
  // Fixes: preload EVERYTHING before recording; manual frame push
  // (captureStream(0) + requestFrame) only when the clip presents a
  // NEW frame, so output fps = source fps with zero duplicates;
  // prefer hardware H.264 MP4, else VP8 (much lighter than VP9);
  // explicit sane bitrate (~2.6 Mbps at 720p) + 128 kbps audio.
  const mp4Mime = 'video/mp4;codecs=avc1.640028,mp4a.40.2';
  const webmMime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
    ? 'video/webm;codecs=vp8,opus'
    : 'video/webm';
  const useMp4 = MediaRecorder.isTypeSupported(mp4Mime) || MediaRecorder.isTypeSupported('video/mp4');
  const mimeType = useMp4 ? (MediaRecorder.isTypeSupported(mp4Mime) ? mp4Mime : 'video/mp4') : webmMime;
  const extension = useMp4 ? 'mp4' : 'webm';
  const videoBitsPerSecond = Math.round(Math.min(5000000, Math.max(1200000, width * height * 2.8)));

  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:10px;overflow:hidden;';
  document.body.appendChild(holder);

  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  try {
    const AC = window.AudioContext;
    if (AC) { audioCtx = new AC(); audioDest = audioCtx.createMediaStreamDestination(); }
  } catch { audioCtx = null; audioDest = null; }

  try {
    // Preload all clips + narration BEFORE the recorder starts.
    const videos: HTMLVideoElement[] = [];
    for (const u of clipUrls) {
      if (opts.isCancelled()) return { error: 'cancelled' };
      const v = await loadClipVideo(u);
      holder.appendChild(v);
      videos.push(v);
    }
    const voices: (HTMLAudioElement | null)[] = (opts.narrationUrls || []).map((u) => {
      if (!u) return null;
      const a = new Audio(u); a.preload = 'auto'; return a;
    });
    // Draw clip 1 frame 1 so the file starts on the real scene.
    try { ctx.drawImage(videos[0], 0, 0, width, height); } catch { return { error: 'The clips could not be joined in this browser — they can still play one by one.' }; }

    const canvasStream = canvas.captureStream(0);
    const vTrack = canvasStream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame?: () => void };
    const pushFrame = () => { try { vTrack.requestFrame?.(); } catch { /* noop */ } };
    const tracks = [vTrack];
    if (audioDest) tracks.push(...audioDest.stream.getAudioTracks());
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(new MediaStream(tracks), {
        mimeType, videoBitsPerSecond, audioBitsPerSecond: 128000,
      });
    } catch {
      return { error: 'This browser cannot record the joined video.' };
    }
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    });

    if (audioCtx && audioCtx.state === 'suspended') void audioCtx.resume().catch(() => undefined);
    recorder.start(500);
    pushFrame();

    for (let i = 0; i < videos.length; i++) {
      if (opts.isCancelled()) { recorder.stop(); await donePromise; return { error: 'cancelled' }; }
      const video = videos[i];
      let source: MediaElementAudioSourceNode | null = null;
      try {
        if (audioCtx && audioDest) {
          source = audioCtx.createMediaElementSource(video);
          if (typeof opts.clipVolume === 'number') {
            const gain = audioCtx.createGain();
            gain.gain.value = Math.max(0, Math.min(1, opts.clipVolume));
            source.connect(gain); gain.connect(audioDest);
          } else source.connect(audioDest);
        }
      } catch { source = null; }
      const voice = voices[i] || null;
      let voiceSource: MediaElementAudioSourceNode | null = null;
      let voiceEnded = !voice;
      if (voice && audioCtx && audioDest) {
        try {
          voiceSource = audioCtx.createMediaElementSource(voice);
          voiceSource.connect(audioDest);
          voice.onended = () => { voiceEnded = true; };
        } catch { voiceEnded = true; }
      }
      const clipSeconds = opts.maxClipSec || (video.duration && Number.isFinite(video.duration) ? video.duration : 8);
      try { video.currentTime = 0; } catch { /* noop */ }
      await video.play().catch(() => undefined);
      if (voice) voice.play().catch(() => { voiceEnded = true; });
      const started = performance.now();
      await new Promise<void>((resolve) => {
        let lastT = -1;
        let raf = 0;
        const vfc = (video as unknown as { requestVideoFrameCallback?: (cb: () => void) => number }).requestVideoFrameCallback;
        const draw = () => {
          // Only push a frame when the clip actually presents a new one:
          // no duplicated frames, output stays at the source fps.
          if (video.currentTime !== lastT) {
            lastT = video.currentTime;
            try { ctx.drawImage(video, 0, 0, width, height); pushFrame(); }
            catch { cancelAnimationFrame(raf); window.clearTimeout(raf); video.pause(); resolve(); return; }
          }
          opts.onProgress(Math.min(99, Math.round(((i + Math.min(1, video.currentTime / clipSeconds)) / videos.length) * 100)));
          const elapsed = performance.now() - started;
          const clipDone = video.ended || video.currentTime >= clipSeconds - 0.05;
          if ((clipDone && (voiceEnded || elapsed > clipSeconds * 1000)) || elapsed >= clipSeconds * 1000 + 400) {
            cancelAnimationFrame(raf); window.clearTimeout(raf); resolve(); return;
          }
          if (vfc) { vfc.call(video, draw); raf = window.setTimeout(draw, 120) as unknown as number; }
          else raf = nextFrame(draw);
        };
        draw();
      });
      try { source?.disconnect(); voiceSource?.disconnect(); } catch { /* noop */ }
      if (voice) { voice.pause(); voice.removeAttribute('src'); }
      video.pause();
    }
    if (opts.endTitle && opts.endTitle.title) {
      await drawEndTitle(ctx, width, height, opts.endTitle, 4500, pushFrame);
    }
    recorder.stop();
    const blob = await donePromise;
    opts.onProgress(100);
    return { blob, extension };
  } catch {
    return { error: 'The clips could not be joined in this browser — they can still play one by one.' };
  } finally {
    holder.remove();
    if (audioCtx) audioCtx.close().catch(() => undefined);
  }
}
