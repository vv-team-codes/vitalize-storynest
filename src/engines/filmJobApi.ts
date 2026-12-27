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

export async function createFilmJob(payload: FilmJobCreatePayload, username?: string): Promise<{ jobId: string } | { error: string }> {
  const r = await post({ action: 'film-create', ...payload }, username);
  if (r && typeof r.jobId === 'string') return { jobId: r.jobId };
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
