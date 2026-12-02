import type { AnimationScene, AspectRatio, VideoQuality } from '../types/ekiddy';

// 1. Web Speech Read-Aloud Controller
export function stopSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakTexts(
  texts: string[],
  onIndexChange?: (idx: number) => void,
  onDone?: () => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone?.();
    return;
  }
  window.speechSynthesis.cancel();
  let idx = 0;

  const speakNext = () => {
    if (idx >= texts.length) {
      onIndexChange?.(-1);
      onDone?.();
      return;
    }
    onIndexChange?.(idx);
    const utt = new SpeechSynthesisUtterance(texts[idx]);
    utt.rate = 0.94;
    utt.pitch = 1.08;
    utt.onend = () => {
      idx += 1;
      speakNext();
    };
    utt.onerror = () => {
      onIndexChange?.(-1);
      onDone?.();
    };
    window.speechSynthesis.speak(utt);
  };

  speakNext();
}

// 2. Web Audio Built-in Gentle Melody Synthesizer
export function playGentleMelody(genre = 'Cheerful pop', durationMs = 4500): () => void {
  if (typeof window === 'undefined') return () => {};
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return () => {};

  const ctx = new AudioCtx();
  let stopped = false;

  const scales: Record<string, number[]> = {
    'Cheerful pop': [523.25, 587.33, 659.25, 783.99, 659.25, 880, 783.99, 659.25],
    'Gentle lullaby': [392.0, 493.88, 587.33, 523.25, 440.0, 392.0, 329.63, 392.0],
    'Playful folk': [440, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88, 440],
    'Upbeat dance': [523.25, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 783.99],
  };

  const notes = scales[genre] || scales['Cheerful pop'];
  const stepMs = genre === 'Gentle lullaby' ? 520 : 340;
  const startTime = ctx.currentTime;
  const totalSteps = Math.floor(durationMs / stepMs);

  for (let i = 0; i < totalSteps; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = genre === 'Gentle lullaby' ? 'sine' : 'triangle';
    osc.frequency.value = notes[i % notes.length];

    const t = startTime + (i * stepMs) / 1000;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.08, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + stepMs / 1000 - 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + stepMs / 1000);
  }

  const timer = window.setTimeout(() => {
    if (!stopped) ctx.close().catch(() => {});
  }, durationMs + 200);

  return () => {
    stopped = true;
    window.clearTimeout(timer);
    ctx.close().catch(() => {});
  };
}

// 3. File Download Helpers
export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function downloadSvgAsPng(svgDataUrl: string, filename: string, width = 1200, height = 800): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
          }
          resolve();
        }, 'image/png');
      } else {
        resolve();
      }
    };
    img.onerror = () => resolve();
    img.src = svgDataUrl;
  });
}

// 4. Canvas Frame Drawing & Real MediaRecorder Video Export
export function getCanvasDimensions(ratio: AspectRatio, quality: VideoQuality): { width: number; height: number } {
  const base = quality === '1080p' ? 1080 : 720;
  if (ratio === '16:9') return { width: Math.round((base * 16) / 9), height: base };
  if (ratio === '9:16') return { width: Math.round((base * 9) / 16), height: base };
  return { width: base, height: base };
}

export function drawAnimationFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: AnimationScene,
  progressInScene: number,
  characterName: string,
  uploadedCharImg?: HTMLImageElement | null
): void {
  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  const palettes = [
    ['#27225C', '#6558E8', '#FF806B'],
    ['#1D3557', '#457B9D', '#FFD66B'],
    ['#3B2667', '#8B63F6', '#F8A488'],
  ];
  const pal = palettes[scene.index % palettes.length];
  grad.addColorStop(0, pal[0]);
  grad.addColorStop(0.65, pal[1]);
  grad.addColorStop(1, pal[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Twinkling stars
  for (let i = 0; i < 16; i++) {
    const sx = ((scene.seed * 29 + i * 71) % (width - 40)) + 20;
    const sy = ((scene.seed * 17 + i * 37) % (height * 0.45)) + 20;
    const pulse = 0.5 + 0.5 * Math.sin(progressInScene * Math.PI * 4 + i);
    ctx.fillStyle = `rgba(255, 214, 107, ${0.35 + pulse * 0.6})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 2 + pulse * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hills
  ctx.fillStyle = '#39B385';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.72);
  ctx.quadraticCurveTo(width * 0.3, height * 0.6, width * 0.65, height * 0.7);
  ctx.quadraticCurveTo(width * 0.85, height * 0.76, width, height * 0.68);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Motion calculation
  const t = progressInScene * Math.PI * 2;
  let offsetX = 0;
  let offsetY = 0;
  let scale = 1;
  if (scene.motion === 'Walk') offsetX = Math.sin(t) * (width * 0.08);
  else if (scene.motion === 'Run') offsetX = Math.sin(t * 2) * (width * 0.12);
  else if (scene.motion === 'Jump for joy') offsetY = -Math.abs(Math.sin(t * 2)) * (height * 0.07);
  else if (scene.motion === 'Dance') {
    offsetX = Math.sin(t * 2) * 18;
    offsetY = -Math.abs(Math.cos(t * 2)) * 12;
  } else {
    scale = 1 + Math.sin(t) * 0.03;
  }

  const cx = width / 2 + offsetX;
  const cy = height * 0.57 + offsetY;
  const unit = Math.min(width, height) * 0.16 * scale;

  ctx.save();
  ctx.translate(cx, cy);
  if (uploadedCharImg) {
    ctx.beginPath();
    ctx.arc(0, 0, unit * 1.1, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(uploadedCharImg, -unit * 1.1, -unit * 1.1, unit * 2.2, unit * 2.2);
  } else {
    // Stylized mascot hero
    ctx.fillStyle = '#6558E8';
    ctx.beginPath();
    ctx.roundRect(-unit * 0.6, 0, unit * 1.2, unit * 0.95, unit * 0.25);
    ctx.fill();

    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.arc(0, -unit * 0.35, unit * 0.58, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#24243A';
    ctx.beginPath();
    ctx.arc(-unit * 0.2, -unit * 0.4, unit * 0.08, 0, Math.PI * 2);
    ctx.arc(unit * 0.2, -unit * 0.4, unit * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Animated talking mouth
    const mouthOpen = scene.motion === 'Talk & smile' ? Math.abs(Math.sin(t * 4)) * unit * 0.14 : unit * 0.06;
    ctx.fillStyle = '#FF806B';
    ctx.beginPath();
    ctx.ellipse(0, -unit * 0.16, unit * 0.16, Math.max(3, mouthOpen), 0, 0, Math.PI * 2);
    ctx.fill();

    // Star badge
    ctx.fillStyle = '#FFD66B';
    ctx.beginPath();
    ctx.arc(0, unit * 0.42, unit * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Top scene badge
  ctx.fillStyle = 'rgba(36, 36, 58, 0.65)';
  ctx.beginPath();
  ctx.roundRect(18, 18, Math.min(width - 36, 290), 34, 17);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.max(12, Math.round(height * 0.024))}px Nunito, sans-serif`;
  ctx.fillText(`Scene ${scene.index}: ${scene.title} · ${characterName}`, 32, 40);

  // Caption bar at bottom
  const boxH = Math.max(66, Math.round(height * 0.16));
  ctx.fillStyle = 'rgba(20, 20, 34, 0.78)';
  ctx.beginPath();
  ctx.roundRect(18, height - boxH - 18, width - 36, boxH, 16);
  ctx.fill();
  ctx.fillStyle = '#FFD66B';
  ctx.font = `700 ${Math.max(13, Math.round(height * 0.026))}px Nunito, sans-serif`;
  ctx.fillText(`"${scene.dialogue}"`, 34, height - boxH + 10);
  ctx.fillStyle = '#E5E7EB';
  ctx.font = `500 ${Math.max(11, Math.round(height * 0.02))}px Inter, sans-serif`;
  ctx.fillText(scene.narration.slice(0, 74), 34, height - boxH + 36);
}

export async function renderAnimationVideoBlob(params: {
  scenes: AnimationScene[];
  ratio: AspectRatio;
  quality: VideoQuality;
  characterName: string;
  characterImageUrl?: string;
  preferredFormat: 'webm' | 'mp4';
  onProgress: (pct: number) => void;
}): Promise<{ blob: Blob; extension: string }> {
  const { width, height } = getCanvasDimensions(params.ratio, params.quality);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  let charImg: HTMLImageElement | null = null;
  if (params.characterImageUrl) {
    charImg = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = params.characterImageUrl!;
    });
  }

  const mp4Mime = 'video/mp4';
  const webmMime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const useMp4 = params.preferredFormat === 'mp4' && MediaRecorder.isTypeSupported(mp4Mime);
  const mimeType = useMp4 ? mp4Mime : webmMime;
  const extension = useMp4 ? 'mp4' : 'webm';

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  recorder.start(200);

  // Render at brisk realtime preview pace (1.6s per scene so users get fast real video output in browser)
  const msPerScene = 1600;
  const fps = 24;
  const framesPerScene = Math.round((msPerScene / 1000) * fps);
  const totalFrames = framesPerScene * params.scenes.length;

  for (let sIdx = 0; sIdx < params.scenes.length; sIdx++) {
    const scene = params.scenes[sIdx];
    for (let f = 0; f < framesPerScene; f++) {
      drawAnimationFrame(ctx, width, height, scene, f / framesPerScene, params.characterName, charImg);
      const currentFrame = sIdx * framesPerScene + f + 1;
      params.onProgress(Math.round((currentFrame / totalFrames) * 100));
      await new Promise((r) => window.setTimeout(r, 1000 / fps));
    }
  }

  recorder.stop();
  const blob = await donePromise;
  return { blob, extension };
}
