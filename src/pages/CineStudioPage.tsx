// Video Studio — Cinematic Film (owner spec, 26 Dec 2026).
//
// ONE video flow for the whole site (other video generators are
// hidden): upload the child's photo, enter name / age / boy-or-girl,
// get a professional shooting script (STYLE + HERO + RULES + single-
// shot clips), approve or edit it, then the clips are filmed from the
// photo and merged into one film. No storybook machinery anywhere in
// this flow. Speech follows the validated pack design: a character's
// dialogue is spoken inside their clip; the storyteller's narration
// is recorded separately and laid over the join; the two never clash.
import React, { useEffect, useRef, useState } from 'react';
import { useEkiddy } from '../context/EkiddyContext';
import { buildEarthDefender, type CineClip, type CineScript } from '../engines/film/cineScript';
import { runFilm, type SceneState } from '../engines/film/filmPipeline';
import { createProfile } from '../engines/film/characterProfile';
import { buildJobPayload } from '../engines/film/jobPayload';
import { finishFilmJob } from '../engines/film/jobFinisher';
import { createFilmJob, getFilmJob, stepFilmJob, completeFilmJob, type FilmJobData } from '../engines/filmJobApi';
import { downscaleDataUrl } from '../engines/realImage';
import { clearOtherResumes, clearResume, fingerprint, loadResume, saveResume, type ResumeRecord } from '../engines/clipResume';
import type { AnimationScene, EkiddyProject } from '../types/ekiddy';

const ARMOR = 'Sleek glowing blue armor with gold trim, a shining golden shield emblem on the chest, glowing golden energy gauntlets, no cape';
const VIDEO_USD_PER_SEC = 0.08;

// Storyteller voices (role keys understood by /api/narrate).
const VOICES = [
  { id: 'narrator', label: 'Warm storyteller (man)' },
  { id: 'luna', label: 'Bright and playful (woman)' },
  { id: 'max', label: 'Deep and energetic (man)' },
  { id: 'pip', label: 'Easygoing (woman)' },
];

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const max = 1024;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject(new Error('canvas unavailable')); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that picture.')); };
    img.src = url;
  });
}

const STATE_LABEL: Record<SceneState, string> = {
  pending: 'Waiting', voice: 'Storyteller', still: 'First frame', clip: 'Filming', reused: 'Reused', done: 'Done', failed: 'Failed',
};

export default function CineStudioPage() {
  const { saveProject, logGenerationJob, pushToast, user } = useEkiddy();
  const [photo, setPhoto] = useState<string>('');
  const [name, setName] = useState('');
  const [age, setAge] = useState(10);
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  const [voice, setVoice] = useState('narrator');
  const [bgJobId, setBgJobId] = useState('');
  const [bgStatus, setBgStatus] = useState('');
  const [bgBusy, setBgBusy] = useState(false);
  const bgCancelRef = useRef(false);
  const [script, setScript] = useState<CineScript | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [pct, setPct] = useState(0);
  const [sceneStates, setSceneStates] = useState<Record<number, SceneState>>({});
  const [filmUrl, setFilmUrl] = useState<string>('');
  const [filmExt, setFilmExt] = useState<'mp4' | 'webm'>('mp4');
  const [quality, setQuality] = useState<number | null>(null);
  const cancelRef = useRef(false);
  useEffect(() => () => { bgCancelRef.current = true; }, []);
  const projectRef = useRef<string>(`cine-${Date.now()}`);
  const lastRunRef = useRef<{ resume: ResumeRecord; scenes: Parameters<typeof runFilm>[0]['scenes'] } | null>(null);

  const estCost = script ? script.totalSec * VIDEO_USD_PER_SEC + 0.7 : 0;

  const onPhoto = async (f: File | undefined) => {
    if (!f) return;
    try {
      setPhoto(await fileToDataUrl(f));
      setScript(null);
      setFilmUrl('');
    } catch {
      pushToast({ type: 'error', title: 'Picture problem', description: 'That picture could not be read — please try another.' });
    }
  };

  const writeScript = () => {
    if (!photo) { pushToast({ type: 'info', title: 'Add the photo first', description: 'Upload your child’s photo, then the script is written around them.' }); return; }
    setScript(buildEarthDefender({ name, age, gender }));
    setFilmUrl('');
    setQuality(null);
  };

  const editClip = (i: number, patch: Partial<CineClip>) => {
    setScript((s) => (s ? { ...s, clips: s.clips.map((c, k) => (k === i ? { ...c, ...patch } : c)) } : s));
  };

  const generate = async (regenerate?: number[]) => {
    if (!script || !photo || busy) return;
    cancelRef.current = false;
    setBusy(true);
    setStatus('Preparing your film…');
    setPct(0);
    if (!regenerate) { setFilmUrl(''); setQuality(null); }
    setSceneStates(Object.fromEntries(script.clips.map((_, i) => [i, 'pending' as SceneState])));

    const scenes: Parameters<typeof runFilm>[0]['scenes'] = script.clips.map((c, i) => ({
      index: i,
      // The HERO block (age, boy/girl, costume, face lock) is part of
      // every hero clip's prompt text, so what the user approved on
      // screen is literally what gets filmed.
      visual: `${c.usePhoto ? `${script.heroBlock} ` : ''}${c.action} Camera: ${c.camera} Soundscape: ${c.sound}`,
      line: c.dialogue?.line || '',
      speaker: c.dialogue?.speaker,
      narration: c.narrator || '',
      durationSec: c.durationSec,
      usePhoto: c.usePhoto,
      narratorDelaySec: c.narratorDelaySec,
      dialogueDelaySec: c.dialogue?.delaySec,
    }));

    const key = fingerprint(['cine', script.id, JSON.stringify(script), fingerprint([photo])]);
    await clearOtherResumes(key);
    const existing = await loadResume(key);
    const resume: ResumeRecord = existing && !existing.complete
      ? { ...existing, total: script.clips.length, scenes: scenes as unknown[], title: script.title, photo, updatedAt: Date.now() }
      : {
          key, flow: 'photo', projectId: projectRef.current, title: script.title,
          prompt: script.title, photo, childName: name, durationLabel: `${script.totalSec}s`,
          ratio: '9:16', total: script.clips.length, scenes: scenes as unknown[],
          clips: {}, narration: {}, createdAt: Date.now(), updatedAt: Date.now(),
        };
    await saveResume(resume);
    lastRunRef.current = { resume, scenes };

    const heroProfile = createProfile({
      name: name.trim() || 'the hero',
      // Age + boy/girl from the form, so the identity lock built for
      // filming actually carries them (gender/age are read from notes).
      notes: { character: `a brave ${age}-year-old ${gender}` },
      referenceImage: photo,
      outfitOverride: ARMOR,
    });

    const result = await runFilm({
      title: script.title,
      tagline: name.trim() ? `Starring ${name.trim()}` : undefined,
      storyPrompt: `${script.styleBlock} ${script.heroBlock}`,
      scenes,
      profiles: [heroProfile],
      photo,
      ratio: '9:16',
      quality: '720p',
      cinematic: true,
      language: 'en',
      verifyWithAsr: false,
      narratorVoice: voice,
      styleBlock: script.styleBlock,
      captionStyle: { enabled: false, showSpeaker: true },
      storyTextEnabled: true,
      seed: 42,
      resume,
      regenerate,
      onStatus: setStatus,
      onProgress: setPct,
      onScene: (i, st) => setSceneStates((m) => ({ ...m, [i]: st })),
      isCancelled: () => cancelRef.current,
    });

    setBusy(false);
    if ('error' in result) {
      setStatus(result.error === 'cancelled' ? 'Film cancelled — finished scenes are saved and will be reused.' : result.error);
      if (result.error !== 'cancelled') pushToast({ type: 'error', title: 'Film not finished', description: result.error });
      return;
    }
    if (filmUrl) URL.revokeObjectURL(filmUrl);
    setFilmUrl(URL.createObjectURL(result.blob));
    setFilmExt(result.extension as 'mp4' | 'webm');
    setQuality(result.report.overall ?? null);
    setStatus(result.report.passedForPublish ? 'Your film is ready!' : 'Your film is ready — the quality report found items to review.');
    setPct(100);

    const now = new Date().toISOString();
    const projScenes: AnimationScene[] = script.clips.map((c, i) => ({
      id: `cine-scene-${i + 1}`, index: i + 1, title: c.title,
      dialogue: c.dialogue?.line || '', narration: c.narrator || '',
      visualPrompt: c.action, durationSec: c.durationSec, motion: 'Run', seed: (i + 1) * 131,
    }));
    const proj: EkiddyProject = {
      id: projectRef.current, type: 'animation', title: script.title,
      idea: `${script.title} — cinematic film`, status: 'completed', sharedToLibrary: false,
      createdAt: now, updatedAt: now, aspectRatio: '9:16', quality: '720p',
      characterUploadDataUrl: photo, scenes: projScenes,
      film: { video: result.blob, extension: result.extension, srt: result.srt, madeAt: now },
    };
    saveProject(proj);
    if (result.report.failedScenes.length === 0) await clearResume(resume.key);
    logGenerationJob({ type: 'animation', title: script.title, provider: 'Real Video Service', status: 'completed', summary: `${script.clips.length} clips · 9:16 · ${script.totalSec}s · quality ${result.report.overall ?? '—'}/100` });
    pushToast({ type: 'success', title: 'Your film is ready!', description: `Quality score ${result.report.overall ?? '—'}/100.` });
  };

  // Background generation: the server films the approved script step
  // by step (api/film-job.js), so the user can close this tab. While
  // this page IS open we poll every 20 s, step the job, and join the
  // film here as soon as its assets are ready; if the tab was closed,
  // My Creations offers the same "Finish film" join instead.
  const generateBackground = async () => {
    if (!script || !photo || busy || bgBusy) return;
    bgCancelRef.current = false;
    setBgBusy(true);
    setBgJobId('');
    setBgStatus('Saving your film job…');
    const heroProfile = createProfile({
      name: name.trim() || 'the hero',
      notes: { character: `a brave ${age}-year-old ${gender}` },
      referenceImage: photo,
      outfitOverride: ARMOR,
    });
    let scenesPayload: ReturnType<typeof buildJobPayload>;
    try {
      scenesPayload = buildJobPayload(script, { name, age, gender }, photo, heroProfile);
    } catch (e) {
      // The prompt assembler refuses to build a payload that would
      // lose a scene's spoken line — show that instead of starting
      // a job that films mute clips.
      const msg = e instanceof Error ? e.message : 'The film script could not be prepared for background filming.';
      setBgStatus(msg);
      pushToast({ type: 'error', title: 'Background film not started', description: msg });
      setBgBusy(false);
      return;
    }
    // The server caps the job photo at 700 KB. NEVER fall back to
    // the original oversized photo (the old code did exactly that
    // when downscaling failed, and the create call bounced with
    // "photo-too-large"): shrink stepwise 768 → 640 → 512 px until
    // it fits, and stop with a clear error if it still doesn't.
    const photoBytes = (d: string) => Math.floor(((d.split(',')[1] || '').length * 3) / 4);
    let photoForJob = photo;
    if (photoBytes(photoForJob) > 650000) {
      let shrunk = '';
      for (const w of [768, 640, 512]) {
        try { shrunk = await downscaleDataUrl(photo, w); } catch { shrunk = ''; }
        if (shrunk && photoBytes(shrunk) <= 650000) break;
        shrunk = '';
      }
      if (!shrunk) {
        const msg = 'That photo is too large to start a background film — try a smaller photo or use "Generate now in this tab" instead.';
        setBgStatus(msg);
        pushToast({ type: 'error', title: 'Photo too large', description: msg });
        setBgBusy(false);
        return;
      }
      photoForJob = shrunk;
    }
    const created = await createFilmJob({
      title: script.title,
      endTitle: script.endTitle,
      tagline: name.trim() ? `Starring ${name.trim()}` : undefined,
      voice,
      hero: { name: name.trim(), age, gender },
      photo: photoForJob,
      scenes: scenesPayload,
    }, user.name);
    if ('error' in created) {
      setBgStatus(created.error);
      setBgBusy(false);
      return;
    }
    const jobId = created.jobId;
    setBgJobId(jobId);
    setBgStatus('Job saved — filming in the background. You can close this tab; your film will be in My Creations.');
    pushToast({ type: 'success', title: 'Background film started', description: 'You can close this tab — the film will be finished in My Creations.' });
    logGenerationJob({ type: 'animation', title: script.title, provider: 'Background Film Service', status: 'completed', summary: `Background job ${jobId} created · ${script.clips.length} clips · 9:16 · ${script.totalSec}s` });

    const poll = async (): Promise<void> => {
      if (bgCancelRef.current) { setBgBusy(false); return; }
      const stepped = await stepFilmJob(jobId, user.name).catch(() => null);
      const job: FilmJobData | null = stepped || (await getFilmJob(jobId, user.name).catch(() => null));
      if (job) {
        if (job.status === 'error') {
          setBgStatus(`Background filming stopped: ${job.error || 'a scene failed'} — open My Creations or try "Generate now in this tab".`);
          setBgBusy(false);
          return;
        }
        if (job.status === 'assets-ready') {
          setBgStatus('All scenes filmed — joining your film…');
          try {
            const out = await finishFilmJob(job, { isCancelled: () => bgCancelRef.current });
            const now = new Date().toISOString();
            const projScenes: AnimationScene[] = script.clips.map((c, i) => ({
              id: `cine-scene-${i + 1}`, index: i + 1, title: c.title,
              dialogue: c.dialogue?.line || '', narration: c.narrator || '',
              visualPrompt: c.action, durationSec: c.durationSec, motion: 'Run', seed: (i + 1) * 131,
            }));
            const proj: EkiddyProject = {
              id: `filmjob-${jobId}`, type: 'animation', title: script.title,
              idea: `${script.title} — cinematic film`, status: 'completed', sharedToLibrary: false,
              createdAt: now, updatedAt: now, aspectRatio: '9:16', quality: '720p',
              characterUploadDataUrl: photo, scenes: projScenes,
              film: { video: out.blob, extension: out.extension, srt: out.srt, madeAt: now },
            };
            saveProject(proj);
            await completeFilmJob(jobId, user.name).catch(() => undefined);
            if (filmUrl) URL.revokeObjectURL(filmUrl);
            setFilmUrl(URL.createObjectURL(out.blob));
            setFilmExt(out.extension as 'mp4' | 'webm');
            setBgStatus('Your film is ready — watch it below. It is also saved in My Creations.');
            pushToast({ type: 'success', title: 'Your film is ready!', description: 'Your background film finished and was saved to My Creations.' });
          } catch {
            setBgStatus('All scenes are filmed. The join will finish from My Creations — use "Finish film" there.');
          }
          setBgBusy(false);
          return;
        }
        const doneCount = job.scenes.filter((s) => s.state === 'done').length;
        setBgStatus(`Filming in the background — ${doneCount}/${job.scenes.length} scenes done · ${Math.round((doneCount / job.scenes.length) * 100)}%. You can close this tab; the film will be in My Creations.`);
      }
      window.setTimeout(() => { void poll(); }, 20000);
    };
    window.setTimeout(() => { void poll(); }, 20000);
  };

  const inputStyle: React.CSSProperties = { width: '100%', padding: '0.55rem 0.7rem', borderRadius: 10, border: '1px solid var(--color-border, #d8d8e0)', background: 'var(--color-surface, #fff)', color: 'inherit', fontSize: '0.95rem' };
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4, opacity: 0.85 };

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '0.5rem 0 3rem' }}>
      <p style={{ opacity: 0.85, marginTop: 0 }}>
        One flow, start to finish: <strong>photo → film script → you approve it → clips are filmed → one finished movie.</strong> No storybook steps in between.
      </p>

      {/* 1 — Photo + child details */}
      <section style={{ border: '1px solid var(--color-border, #e2e2ea)', borderRadius: 14, padding: '1rem 1.1rem', marginBottom: '1rem' }}>
        <h3 style={{ margin: '0 0 0.6rem' }}>1 · Your child</h3>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            {photo ? (
              <img src={photo} alt="Your child" style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 12 }} />
            ) : (
              <div style={{ width: 120, height: 120, borderRadius: 12, border: '2px dashed var(--color-border, #c9c9d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', opacity: 0.7, textAlign: 'center', padding: 6 }}>No photo yet</div>
            )}
            <label style={{ display: 'inline-block', marginTop: 8, cursor: 'pointer', fontWeight: 600 }}>
              {photo ? 'Change photo' : 'Upload photo'}
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => void onPhoto(e.target.files?.[0])} />
            </label>
          </div>
          <div style={{ flex: 1, minWidth: 220, display: 'grid', gap: '0.7rem' }}>
            <div>
              <label style={labelStyle}>Child’s name (used in the story)</label>
              <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aarav" />
            </div>
            <div style={{ display: 'flex', gap: '0.7rem' }}>
              <div style={{ flex: 1 }}>
                <label style={labelStyle}>Age</label>
                <select style={inputStyle} value={age} onChange={(e) => setAge(Number(e.target.value))}>
                  {Array.from({ length: 11 }, (_, k) => k + 5).map((a) => (<option key={a} value={a}>{a} years old</option>))}
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={labelStyle}>Boy or girl</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['boy', 'girl'] as const).map((g) => (
                    <button key={g} type="button" onClick={() => setGender(g)} style={{ flex: 1, padding: '0.55rem 0', borderRadius: 10, border: '1px solid var(--color-border, #d8d8e0)', fontWeight: 600, cursor: 'pointer', background: gender === g ? 'var(--color-primary, #6c4bd8)' : 'transparent', color: gender === g ? '#fff' : 'inherit' }}>
                      {g === 'boy' ? 'Boy' : 'Girl'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <p style={{ fontSize: '0.85rem', opacity: 0.75, margin: '0.7rem 0 0' }}>
          Best results: a clear head-and-shoulders photo, face looking at the camera, well lit, nothing covering the face, one child only. A full-body photo also works, but the face will be smaller and the match weaker.
        </p>
      </section>

      {/* 2 — Theme */}
      <section style={{ border: '1px solid var(--color-border, #e2e2ea)', borderRadius: 14, padding: '1rem 1.1rem', marginBottom: '1rem' }}>
        <h3 style={{ margin: '0 0 0.6rem' }}>2 · Film theme</h3>
        <div style={{ border: '2px solid var(--color-primary, #6c4bd8)', borderRadius: 12, padding: '0.8rem 1rem' }}>
          <strong>The Earth Defender</strong> — a 90-second cinematic superhero film: an alien warship comes for Earth’s resources, and your child saves the planet.
          <div style={{ fontSize: '0.85rem', opacity: 0.8, marginTop: 4 }}>8 single-shot clips · vertical 9:16 · 720p · more themes are on the way.</div>
        </div>
        <button type="button" onClick={writeScript} disabled={!photo || busy} style={{ marginTop: '0.9rem', padding: '0.7rem 1.4rem', borderRadius: 10, border: 'none', background: 'var(--color-primary, #6c4bd8)', color: '#fff', fontWeight: 700, cursor: photo ? 'pointer' : 'not-allowed', opacity: photo ? 1 : 0.5 }}>
          Write the film script — free
        </button>
        {!photo && <span style={{ marginLeft: 10, fontSize: '0.85rem', opacity: 0.75 }}>Upload the photo first.</span>}
      </section>

      {/* 3 — Script review */}
      {script && (
        <section style={{ border: '1px solid var(--color-border, #e2e2ea)', borderRadius: 14, padding: '1rem 1.1rem', marginBottom: '1rem' }}>
          <h3 style={{ margin: '0 0 0.4rem' }}>3 · Your script — {script.title}</h3>
          <p style={{ margin: '0 0 0.8rem', fontSize: '0.9rem', opacity: 0.85 }}>
            {script.clips.length} clips · {script.totalSec} seconds · estimated cost <strong>≈ ${estCost.toFixed(2)}</strong> (video ${ (script.totalSec * VIDEO_USD_PER_SEC).toFixed(2) } + first frames & storyteller ≈ $0.70). Nothing is charged until you press Generate.
          </p>
          <details style={{ marginBottom: '0.8rem', fontSize: '0.85rem' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Style, hero & rules used for every clip</summary>
            <p><strong>Style:</strong> {script.styleBlock}</p>
            <p><strong>Hero:</strong> {script.heroBlock}</p>
            <p><strong>Rules:</strong> {script.rulesBlock}</p>
          </details>
          <div style={{ display: 'grid', gap: '0.7rem' }}>
            {script.clips.map((c, i) => (
              <div key={c.id} style={{ border: '1px solid var(--color-border, #e8e8ef)', borderRadius: 12, padding: '0.7rem 0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <strong>Clip {i + 1} · {c.title}</strong>
                  <span style={{ fontSize: '0.8rem', opacity: 0.8 }}>{c.durationSec}s · {c.usePhoto ? 'with your child’s photo' : 'no photo (scene only)'} · {STATE_LABEL[sceneStates[i] || 'pending']}</span>
                </div>
                <div style={{ fontSize: '0.88rem', marginTop: 4 }}><em>{c.camera}</em> {c.action}</div>
                {c.dialogue && (
                  <div style={{ marginTop: 6 }}>
                    <label style={labelStyle}>{c.dialogue.speaker} says (spoken in the clip):</label>
                    <input style={inputStyle} value={c.dialogue.line} onChange={(e) => editClip(i, { dialogue: { ...c.dialogue!, line: e.target.value } })} />
                  </div>
                )}
                {c.narrator !== undefined && (
                  <div style={{ marginTop: 6 }}>
                    <label style={labelStyle}>Storyteller narration (added when clips are joined):</label>
                    <input style={inputStyle} value={c.narrator} onChange={(e) => editClip(i, { narrator: e.target.value })} />
                  </div>
                )}
                {filmUrl && !busy && (
                  <button type="button" onClick={() => void generate([i])} style={{ marginTop: 8, padding: '0.4rem 0.9rem', borderRadius: 8, border: '1px solid var(--color-border, #d8d8e0)', background: 'transparent', cursor: 'pointer', fontWeight: 600 }}>
                    Refilm this clip only (≈ ${(c.durationSec * VIDEO_USD_PER_SEC).toFixed(2)} + a new first frame)
                  </button>
                )}
              </div>
            ))}
          </div>

          <div style={{ marginTop: '0.9rem', maxWidth: 360 }}>
            <label style={labelStyle}>Storyteller voice</label>
            <select style={inputStyle} value={voice} onChange={(e) => setVoice(e.target.value)} disabled={busy || bgBusy}>
              {VOICES.map((v) => (<option key={v.id} value={v.id}>{v.label}</option>))}
            </select>
          </div>

          {!filmUrl && (
            <div style={{ marginTop: '1rem', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => void generateBackground()} disabled={busy || bgBusy} style={{ padding: '0.75rem 1.6rem', borderRadius: 10, border: 'none', background: '#1d9e75', color: '#fff', fontWeight: 700, cursor: bgBusy ? 'wait' : 'pointer', opacity: busy || bgBusy ? 0.6 : 1 }}>
                {bgBusy ? 'Filming in background…' : `Generate in background (recommended) — ≈ $${estCost.toFixed(2)}`}
              </button>
              <button type="button" onClick={() => void generate()} disabled={busy || bgBusy} style={{ padding: '0.75rem 1.6rem', borderRadius: 10, border: '1px solid var(--color-border, #d8d8e0)', background: 'transparent', color: 'inherit', fontWeight: 700, cursor: busy ? 'wait' : 'pointer', opacity: busy || bgBusy ? 0.6 : 1 }}>
                {busy ? 'Filming…' : 'Generate now in this tab'}
              </button>
              {busy && (
                <button type="button" onClick={() => { cancelRef.current = true; }} style={{ padding: '0.75rem 1.2rem', borderRadius: 10, border: '1px solid var(--color-border, #d8d8e0)', background: 'transparent', cursor: 'pointer', fontWeight: 600 }}>
                  Cancel
                </button>
              )}
            </div>
          )}
          {bgStatus && (
            <div style={{ marginTop: '0.9rem', border: '1px solid var(--color-border, #e8e8ef)', borderRadius: 12, padding: '0.7rem 0.9rem', fontSize: '0.9rem' }}>
              <strong>Background film{bgJobId ? ` · job ${bgJobId.slice(-6)}` : ''}:</strong> {bgStatus}
            </div>
          )}
          {(busy || status) && (
            <div style={{ marginTop: '0.9rem' }}>
              <div style={{ height: 8, borderRadius: 6, background: 'var(--color-border, #e6e6ee)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, background: 'var(--color-primary, #6c4bd8)', transition: 'width 0.4s' }} />
              </div>
              <div style={{ fontSize: '0.88rem', marginTop: 6 }}>{status} {busy ? `· ${pct}%` : ''}</div>
            </div>
          )}
        </section>
      )}

      {/* 4 — Result */}
      {filmUrl && (
        <section style={{ border: '1px solid var(--color-border, #e2e2ea)', borderRadius: 14, padding: '1rem 1.1rem' }}>
          <h3 style={{ margin: '0 0 0.6rem' }}>4 · Your film{quality !== null ? ` — quality ${quality}/100` : ''}</h3>
          <video src={filmUrl} controls playsInline style={{ width: '100%', maxWidth: 360, borderRadius: 12, background: '#000' }} />
          <div style={{ marginTop: '0.7rem', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a href={filmUrl} download={`${script?.title || 'film'}.${filmExt}`} style={{ padding: '0.6rem 1.2rem', borderRadius: 10, background: 'var(--color-primary, #6c4bd8)', color: '#fff', fontWeight: 700, textDecoration: 'none' }}>Download film</a>
            <span style={{ fontSize: '0.85rem', opacity: 0.8, alignSelf: 'center' }}>Also saved in My Creations. To redo one weak clip, use “Refilm this clip only” on its card above — the rest are reused free.</span>
          </div>
        </section>
      )}
    </div>
  );
}
