// Speech for films: one voice line per scene with its alignment data,
// plus optional recognition of the generated audio for verification.
import { wordsFromAlignment, type CharAlignment, type TimedWord } from './captions';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || 'https://vitalize-storynest.vercel.app';

export interface VoiceLine {
  audioUrl: string; // object URL (blob)
  blob: Blob;
  words: TimedWord[] | null; // from TTS alignment (exact script words)
}

export type SpeechError = 'not-configured' | 'limit' | 'unavailable';

function b64ToBlob(b64: string, mime: string): Blob {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
}

/** TTS with character-level timestamps (forced alignment of the script). */
export async function fetchVoiceLine(input: {
  text: string;
  voice: string;
  language?: string;
  previousText?: string;
  nextText?: string;
}): Promise<VoiceLine | { error: SpeechError }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch(`${API_BASE}/api/narrate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: input.text,
        voice: input.voice,
        language: input.language,
        with_timestamps: true,
        previous_text: input.previousText,
        next_text: input.nextText,
      }),
      signal: controller.signal,
    });
    if (res.status === 503) return { error: 'not-configured' };
    if (res.status === 429) return { error: 'limit' };
    if (!res.ok) return { error: 'unavailable' };
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const d = await res.json();
      if (!d || typeof d.audio_base64 !== 'string') return { error: 'unavailable' };
      const blob = b64ToBlob(d.audio_base64, d.mime || 'audio/mpeg');
      const al = d.alignment as CharAlignment | null;
      return { audioUrl: URL.createObjectURL(blob), blob, words: al && Array.isArray(al.characters) ? wordsFromAlignment(al) : null };
    }
    // Older deployment: audio only, no alignment.
    const blob = await res.blob();
    if (!blob.size) return { error: 'unavailable' };
    return { audioUrl: URL.createObjectURL(blob), blob, words: null };
  } catch {
    return { error: 'unavailable' };
  } finally {
    window.clearTimeout(timer);
  }
}

/** Speech recognition of generated audio (verification / fallback timing). */
export async function transcribe(blob: Blob, language?: string): Promise<{ text: string; words: TimedWord[] } | null> {
  try {
    const res = await fetch(`${API_BASE}/api/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio_base64: await blobToBase64(blob), mime: blob.type || 'audio/mpeg', language }),
    });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d || typeof d.text !== 'string') return null;
    return { text: d.text, words: Array.isArray(d.words) ? d.words : [] };
  } catch {
    return null;
  }
}

/** Decodes audio for exact duration + samples (normalisation, QC). */
export async function decodeAudio(blob: Blob, ctx?: BaseAudioContext): Promise<AudioBuffer | null> {
  try {
    const AC = window.AudioContext;
    const c = ctx || new AC();
    const buf = await c.decodeAudioData(await blob.arrayBuffer());
    if (!ctx && c instanceof AudioContext) void c.close();
    return buf;
  } catch {
    return null;
  }
}
