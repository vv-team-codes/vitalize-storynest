// Premium narration for ekiddy — story read-aloud in a warm,
// human-sounding voice, with a distinct voice per character.
// The site never talks to a speech provider directly. It calls the
// site's own server endpoint (POST /api/narrate), which holds the
// key server-side. No provider or model name appears here or
// anywhere user-facing — the site only sends a role key
// ('narrator', 'luna', 'max', 'pip').
// If the service is not set up, out of credits, or busy, playback
// falls back SILENTLY to the browser's built-in voice and the caller
// gets a small honest note to show. Nothing ever shows a dead
// button or a fake success.
import { speakTexts, stopSpeech } from './mediaEngine';

const NARRATE_URL = 'https://vitalize-storynest.vercel.app/api/narrate';

export type NarrationVoice = 'narrator' | 'luna' | 'max' | 'pip';
export type NarrationError = 'not-configured' | 'limit' | 'unavailable';

// Shown next to the read-aloud button when the premium voice could
// not be reached and the browser voice is reading instead.
export const NARRATION_FALLBACK_NOTE = 'browser voice — premium voice unavailable';

export interface NarrationHandle {
  stop: () => void;
  done: Promise<void>;
}

export interface NarrationCallbacks {
  onEnd?: () => void;
  onFallback?: (err: NarrationError) => void;
}

// Map a character name to its voice. Unknown names get the narrator.
export function voiceForCharacter(name: string): NarrationVoice {
  const n = (name || '').toLowerCase();
  // The four heroes map onto the service's existing internal voice
  // keys (never shown to users; renaming them would break the
  // server endpoint contract).
  if (n.includes('batman')) return 'luna';
  if (n.includes('superman') || n.includes('iron man')) return 'max';
  if (n.includes('spider')) return 'pip';
  return 'narrator';
}

let currentClip: NarrationHandle | null = null;
let currentSequence: NarrationHandle | null = null;

function setCurrentClip(handle: NarrationHandle) {
  // A new clip stops the previous clip — but never a running
  // sequence: the sequence owns its clips and advances them itself.
  if (currentClip && currentClip !== handle) currentClip.stop();
  currentClip = handle;
}

// Stop whatever narration is playing right now — a whole-book
// sequence, a single clip, premium audio or the browser voice.
// Safe to call when nothing is playing.
export function stopNarration(): void {
  if (currentSequence) {
    const seq = currentSequence;
    currentSequence = null;
    seq.stop();
  } else if (currentClip) {
    const clip = currentClip;
    currentClip = null;
    clip.stop();
  }
  stopSpeech();
}

export async function fetchNarrationAudio(
  text: string,
  voice: NarrationVoice
): Promise<{ audioUrl: string } | { error: NarrationError }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch(NARRATE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice }),
      signal: controller.signal,
    });
    if (res.status === 503) return { error: 'not-configured' };
    if (res.status === 429) return { error: 'limit' };
    if (!res.ok) return { error: 'unavailable' };
    const blob = await res.blob();
    if (!blob || blob.size === 0 || !blob.type.startsWith('audio')) return { error: 'unavailable' };
    return { audioUrl: URL.createObjectURL(blob) };
  } catch {
    return { error: 'unavailable' };
  } finally {
    window.clearTimeout(timer);
  }
}

// Play one piece of text. Tries the premium voice first; on any
// failure reads it with the browser voice instead and reports the
// fallback through callbacks.onFallback. `done` resolves when the
// clip ends naturally OR when stop() is called; callbacks.onEnd
// fires only on a natural ending.
export function playNarration(
  text: string,
  voice: NarrationVoice,
  callbacks: NarrationCallbacks = {}
): NarrationHandle {
  const clean = (text || '').trim();
  let resolveDone: () => void = () => {};
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });
  let settled = false;
  let stopFn: () => void = () => {};
  const finish = (natural: boolean) => {
    if (settled) return;
    settled = true;
    if (currentClip === handle) currentClip = null;
    if (natural) callbacks.onEnd?.();
    resolveDone();
  };

  const handle: NarrationHandle = {
    stop: () => {
      stopFn();
      finish(false);
    },
    done,
  };
  setCurrentClip(handle);

  if (!clean) {
    finish(true);
    return handle;
  }

  void (async () => {
    const result = await fetchNarrationAudio(clean, voice);
    if (settled) return; // stopped while fetching
    if ('audioUrl' in result) {
      const audio = new Audio(result.audioUrl);
      audio.onended = () => {
        URL.revokeObjectURL(result.audioUrl);
        finish(true);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(result.audioUrl);
        fallbackToBrowser();
      };
      stopFn = () => {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        URL.revokeObjectURL(result.audioUrl);
      };
      try {
        await audio.play();
      } catch {
        fallbackToBrowser();
      }
      return;
    }
    fallbackToBrowser(result.error);
  })();

  function fallbackToBrowser(err?: NarrationError) {
    if (settled) return;
    if (err) callbacks.onFallback?.(err);
    stopFn = () => {
      stopSpeech();
    };
    speakTexts([clean], undefined, () => finish(true));
  }

  return handle;
}

// Play several pieces of text in order (a whole book, a whole
// story), one voice per piece. onIndexChange reports the piece
// currently playing (-1 when finished). If the premium voice fails
// for a piece, that piece is read with the browser voice instead.
export function playNarrationSequence(
  items: Array<{ text: string; voice: NarrationVoice }>,
  onIndexChange?: (idx: number) => void,
  onDone?: () => void,
  onFallback?: (err: NarrationError) => void
): NarrationHandle {
  let stopped = false;
  let active: NarrationHandle | null = null;
  let resolveDone: () => void = () => {};
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    if (currentSequence === handle) currentSequence = null;
    resolveDone();
  };

  const handle: NarrationHandle = {
    stop: () => {
      stopped = true;
      active?.stop();
      finish();
    },
    done,
  };
  currentSequence = handle;

  void (async () => {
    for (let i = 0; i < items.length; i++) {
      if (stopped) break;
      const clean = (items[i].text || '').trim();
      if (!clean) continue;
      onIndexChange?.(i);
      active = playNarration(clean, items[i].voice, {
        onFallback: (err) => onFallback?.(err),
      });
      await active.done;
    }
    if (!stopped) {
      onIndexChange?.(-1);
      onDone?.();
    }
    finish();
  })();

  return handle;
}
