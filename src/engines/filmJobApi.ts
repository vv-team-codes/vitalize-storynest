import { firebaseAuth } from '../lib/firebase';

// Client for the background film jobs endpoint. Film jobs are
// routed through /api/cloud-library with 'film-'-prefixed actions
// (the server delegates them to the film-job handler) so the project
// stays within Vercel's 12-function Hobby limit.
//
// A job is created from the Video Studio after the user approves the
// script; the server then films it step by step (still -> clip ->
// narration per scene) while the user's tab may be closed. When every
// scene's assets exist the job is 'assets-ready' and a browser runs
// the finisher (engines/film/jobFinisher.ts) to join the film.
//
// Identity mirrors the server: the Firebase ID token when a session
// exists, plus the dummy-login username header as a fallback.

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || 'https://vitalize-storynest.vercel.app';
const FILM_JOB_URL = `${API_BASE}/api/cloud-library`;

export interface FilmJobSceneData {
  durationSec: number;
  usePhoto: boolean;
  narrationText?: string;
  narrationDelaySec?: number;
  dialogueDelaySec?: number;
  dialogueText?: string;
  dialogueSpeaker?: string;
  state: string;
  stillUrl?: string;
  clipUrl?: string;
  narrationUrl?: string;
  error?: string;
}

export interface FilmJobData {
  id: string;
  title: string;
  endTitle?: string;
  tagline?: string;
  status: 'queued' | 'working' | 'assets-ready' | 'done' | 'error';
  voice: string;
  hero: { name: string; age: number; gender: 'boy' | 'girl' };
  photoUrl?: string;
  createdAt: string;
  updatedAt: string;
  scenes: FilmJobSceneData[];
  error?: string;
}

export interface FilmJobSummary {
  id: string;
  title: string;
  status: FilmJobData['status'];
  createdAt: string;
  updatedAt: string;
  scenes: number;
  doneScenes: number;
  error?: string;
}

export interface FilmJobCreateScene {
  durationSec: number;
  usePhoto: boolean;
  stillPrompt: string;
  clipPrompt: string;
  narrationText: string;
  narrationDelaySec: number;
  dialogueDelaySec: number;
  dialogueText: string;
  dialogueSpeaker: string;
  characterLock: string;
}

export interface FilmJobCreatePayload {
  title: string;
  endTitle?: string;
  tagline?: string;
  voice: string;
  hero: { name: string; age: number; gender: 'boy' | 'girl' };
  photo: string; // data URL, ~600 KB max
  scenes: FilmJobCreateScene[];
}

export async function filmJobHeaders(username?: string): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  const user = firebaseAuth.currentUser;
  if (user) {
    try { headers['x-firebase-token'] = await user.getIdToken(); } catch { /* header fallback below */ }
  }
  if (username) headers['x-ekiddy-user'] = username;
  return headers;
}

async function post(body: Record<string, unknown>, username?: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(FILM_JOB_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await filmJobHeaders(username)) },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

// Plain-language versions of the server's create-job error codes
// (api/_film-job.js). The old code discarded the server's response
// and always claimed the service "is not ready yet" — which is how a
// simple "photo-too-large" rejection sent the owner hunting for a
// broken service on 28 Dec 2026.
const CREATE_ERROR_MESSAGES: Record<string, string> = {
  'photo-too-large': 'That photo is too large to start a background film — try a smaller photo or use "Generate now" instead.',
  'bad-photo': 'That photo could not be read by the background film service — try a different photo or use "Generate now" instead.',
  'bad-scenes': 'The background film service could not read this film script — please use "Generate now" instead.',
  'bad-request': 'The background film service could not read that request — please use "Generate now" instead.',
  'auth': 'Your sign-in was not accepted by the background film service — sign in again, or use "Generate now" instead.',
  'not-ready': 'The background film service is not ready yet — use "Generate now" instead.',
  'storage': 'The background film service could not save the job just now — please try again, or use "Generate now" instead.',
};

export async function createFilmJob(payload: FilmJobCreatePayload, username?: string): Promise<{ jobId: string } | { error: string }> {
  let data: Record<string, unknown> | null = null;
  try {
    const res = await fetch(FILM_JOB_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await filmJobHeaders(username)) },
      body: JSON.stringify({ action: 'film-create', ...payload }),
    });
    // Read the body even on an error status: the server explains
    // itself in its JSON `error` field, and the user deserves the
    // real reason, not a generic guess.
    data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (res.ok && data && typeof data.jobId === 'string') return { jobId: data.jobId };
  } catch {
    data = null; // network failure — generic fallback below
  }
  const code = data && typeof data.error === 'string' ? data.error : '';
  if (code && CREATE_ERROR_MESSAGES[code]) return { error: CREATE_ERROR_MESSAGES[code] };
  if (code) return { error: `The background film service reported a problem (${code}) — use "Generate now" instead.` };
  return { error: 'The background film service is not ready yet — use "Generate now" instead.' };
}

export async function getFilmJob(jobId: string, username?: string): Promise<FilmJobData | null> {
  try {
    const res = await fetch(`${FILM_JOB_URL}?action=film-status&id=${encodeURIComponent(jobId)}`, {
      headers: await filmJobHeaders(username),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { job?: FilmJobData };
    return data.job || null;
  } catch {
    return null;
  }
}

export async function listFilmJobs(username?: string): Promise<FilmJobSummary[]> {
  const r = await post({ action: 'film-list' }, username);
  return (r?.jobs as FilmJobSummary[] | undefined) || [];
}

/** Advance one job by one step; returns the updated job when available. */
export async function stepFilmJob(jobId: string, username?: string): Promise<FilmJobData | null> {
  const r = await post({ action: 'film-step', jobId }, username);
  return (r?.job as FilmJobData | undefined) || null;
}

export async function completeFilmJob(jobId: string, username?: string): Promise<boolean> {
  const r = await post({ action: 'film-complete', jobId }, username);
  return !!r?.ok;
}
