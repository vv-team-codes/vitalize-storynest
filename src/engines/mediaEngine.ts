import type { AspectRatio, VideoQuality } from '../types/ekiddy';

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

export function getCanvasDimensions(ratio: AspectRatio, quality: VideoQuality): { width: number; height: number } {
  const base = quality === '1080p' ? 1080 : 720;
  if (ratio === '16:9') return { width: Math.round((base * 16) / 9), height: base };
  if (ratio === '9:16') return { width: Math.round((base * 9) / 16), height: base };
  return { width: base, height: base };
}

// NOTE (user rule, 10 Dec 2026): the old canvas scene-card renderer
// (gradient sky, green hills, circular photo, caption box) was removed
// entirely. It must never appear on the webpage or as a video first
// frame. While generating, only a plain loading indicator shows; then
// the real generated video shows directly.
