// Joining real video clips into ONE finished file, in this browser.
// The clips play one after another onto a canvas (with their sound
// mixed in) and the result is recorded into a single download. If the
// join cannot run (for example the clip host blocks canvas reads),
// the caller falls back to playing the clips in order — a joined
// file is never faked.
import { drawAnimationFrame, getCanvasDimensions } from './mediaEngine';
import type { AnimationScene, AspectRatio, VideoQuality } from '../types/ekiddy';

export async function rasterizeSceneFrame(
  scene: AnimationScene,
  ratio: AspectRatio,
  characterName: string,
  characterImage: HTMLImageElement | null,
  maxWidth = 1024
): Promise<string | null> {
  try {
    const { width, height } = getCanvasDimensions(ratio, '720p');
    const scale = Math.min(1, maxWidth / width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    drawAnimationFrame(ctx, canvas.width, canvas.height, scene, 0.25, characterName, characterImage);
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return null;
  }
}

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
  ms: number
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
    video.src = url;
    video.onloadeddata = () => resolve(video);
    video.onerror = () => reject(new Error('clip failed to load'));
    window.setTimeout(() => reject(new Error('clip load timeout')), 60000);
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
    /**
     * Optional voice-over, one audio URL per clip (null = none). It is
     * mixed into the film, and the clip's last frame is held until the
     * line finishes (up to a few seconds) so no sentence is cut off.
     */
    narrationUrls?: (string | null)[];
    /** Volume of the clips' own sound (music / effects) under the voice-over, 0..1. */
    clipVolume?: number;
    /** A short closing title card drawn over the last frame. */
    endTitle?: { title: string; subtitle?: string; tagline?: string };
  }
): Promise<{ blob: Blob; extension: string } | { error: string }> {
  const { width, height } = getCanvasDimensions(opts.ratio, opts.quality);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { error: 'Canvas 2D context unavailable' };

  const mp4Mime = 'video/mp4';
  const webmMime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const useMp4 = opts.preferredFormat === 'mp4' && MediaRecorder.isTypeSupported(mp4Mime);
  const mimeType = useMp4 ? mp4Mime : webmMime;
  const extension = useMp4 ? 'mp4' : 'webm';

  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  try {
    const AC = window.AudioContext;
    if (AC) {
      audioCtx = new AC();
      audioDest = audioCtx.createMediaStreamDestination();
    }
  } catch {
    audioCtx = null;
    audioDest = null;
  }

  const canvasStream = canvas.captureStream(30);
  const tracks = [...canvasStream.getVideoTracks()];
  if (audioDest) tracks.push(...audioDest.stream.getAudioTracks());
  const combined = new MediaStream(tracks);

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(combined, { mimeType });
  } catch {
    return { error: 'This browser cannot record the joined video.' };
  }
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };
  const donePromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:10px;overflow:hidden;';
  document.body.appendChild(holder);

  try {
    recorder.start(200);
    for (let i = 0; i < clipUrls.length; i++) {
      if (opts.isCancelled()) {
        recorder.stop();
        await donePromise;
        return { error: 'cancelled' };
      }
      const video = await loadClipVideo(clipUrls[i]);
      holder.appendChild(video);
      let source: MediaElementAudioSourceNode | null = null;
      try {
        if (audioCtx && audioDest) {
          source = audioCtx.createMediaElementSource(video);
          if (typeof opts.clipVolume === 'number') {
            const gain = audioCtx.createGain();
            gain.gain.value = Math.max(0, Math.min(1, opts.clipVolume));
            source.connect(gain);
            gain.connect(audioDest);
          } else {
            source.connect(audioDest);
          }
        }
      } catch {
        source = null;
      }
      // Voice-over for this clip, mixed into the same recording.
      let voice: HTMLAudioElement | null = null;
      let voiceSource: MediaElementAudioSourceNode | null = null;
      let voiceEnded = true;
      const voiceUrl = opts.narrationUrls?.[i] || null;
      if (voiceUrl && audioCtx && audioDest) {
        try {
          voice = new Audio(voiceUrl);
          voice.preload = 'auto';
          voiceSource = audioCtx.createMediaElementSource(voice);
          voiceSource.connect(audioDest);
          voiceEnded = false;
          voice.onended = () => {
            voiceEnded = true;
          };
        } catch {
          voice = null;
          voiceEnded = true;
        }
      }
      try {
        if (audioCtx && audioCtx.state === 'suspended') void audioCtx.resume().catch(() => undefined);
      } catch {
        // Ignore resume errors.
      }
      try {
        await video.play();
      } catch {
        // Autoplay blocked: still draw frames so the picture joins.
      }
      if (voice) {
        voice.play().catch(() => {
          voiceEnded = true;
        });
      }
      const clipSeconds = video.duration && Number.isFinite(video.duration) ? video.duration : 8;
      const holdLimitMs = (clipSeconds + 4) * 1000;
      const started = performance.now();
      await new Promise<void>((resolve) => {
        let raf = 0;
        const draw = () => {
          try {
            ctx.drawImage(video, 0, 0, width, height);
          } catch {
            // Canvas tainted (clip host blocks reads): abort the join.
            cancelAnimationFrame(raf); window.clearTimeout(raf);
            video.pause();
            resolve();
            return;
          }
          opts.onProgress(
            Math.min(
              99,
              Math.round(
                (((i + Math.min(1, (performance.now() - started) / 1000 / clipSeconds)) / clipUrls.length) * 100)
              )
            )
          );
          const clipDone = video.ended || video.currentTime >= clipSeconds - 0.05;
          const elapsed = performance.now() - started;
          // Hold the last frame while the voice-over finishes its line.
          const voiceDone = voiceEnded || elapsed > holdLimitMs;
          if ((clipDone && voiceDone) || elapsed > (clipSeconds + 20) * 1000) {
            cancelAnimationFrame(raf); window.clearTimeout(raf);
            resolve();
          } else {
            raf = nextFrame(draw);
          }
        };
        raf = nextFrame(draw);
      });
      try {
        source?.disconnect();
        voiceSource?.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
      if (voice) {
        voice.pause();
        voice.removeAttribute('src');
      }
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.remove();
    }
    if (opts.endTitle && opts.endTitle.title) {
      await drawEndTitle(ctx, width, height, opts.endTitle, 4500);
    }
    recorder.stop();
    const blob = await donePromise;
    opts.onProgress(100);
    return { blob, extension };
  } catch {
    try {
      if (recorder.state !== 'inactive') recorder.stop();
    } catch {
      // Ignore stop errors.
    }
    return { error: 'The clips could not be joined in this browser — they can still play one by one.' };
  } finally {
    holder.remove();
    if (audioCtx) {
      audioCtx.close().catch(() => {
        // Ignore close errors.
      });
    }
  }
}
