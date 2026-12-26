import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, MinusCircle, RefreshCw, Lock, Unlock, Captions, Download } from 'lucide-react';
import type { QualityReport, QualityCheck } from '../../engines/film/qualityChecker';
import type { CaptionCue } from '../../engines/film/captions';
import type { SceneState } from '../../engines/film/filmPipeline';
import type { IdentityLockStatus } from '../../engines/film/characterProfile';
import type { ShotPlan } from '../../engines/film/cinematicDirector';
import { FILM_STYLES } from '../../engines/film/cinematicDirector';

export interface FilmSettings {
  language: 'en' | 'ta';
  styleId: string; // '' = from story prompt
  look: 'cartoon' | 'cinematic'; // cinematic = photorealistic live-action video
  captions: boolean;
  showSpeaker: boolean;
  storyText: boolean;
  verifyAsr: boolean;
}

interface Props {
  settings: FilmSettings;
  onSettings: (s: FilmSettings) => void;
  lockStatus: IdentityLockStatus;
  heroName: string;
  heroVoice: string;
  scenes: { index: number; title: string }[];
  sceneStates: Record<number, SceneState>;
  sceneContinuity: Record<number, string | undefined>;
  plans: ShotPlan[];
  report: QualityReport | null;
  cues: CaptionCue[];
  srtUrl: string | null;
  fileBase: string;
  busy: boolean;
  onRegenerate: (sceneIndex: number) => void;
}

const statusIcon = (s: QualityCheck['status']) =>
  s === 'passed' ? <CheckCircle2 size={14} color="#1f9d55" /> : s === 'warning' ? <AlertTriangle size={14} color="#c98a00" /> : s === 'failed' ? <XCircle size={14} color="#d64545" /> : <MinusCircle size={14} color="#888" />;

const stateLabel: Record<SceneState, string> = {
  pending: 'Waiting', voice: 'Recording voice', still: 'First frame', clip: 'Filming', reused: 'Reused (no cost)', done: 'Done', failed: 'Failed',
};

const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

export const FilmStudioPanel: React.FC<Props> = (p) => {
  const set = (patch: Partial<FilmSettings>) => p.onSettings({ ...p.settings, ...patch });
  const score = (v: number | null) => (v === null ? '—' : `${v}`);
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
      <div className="section-header">
        <h3 style={{ fontSize: '0.98rem', fontWeight: 800 }}>🎬 Film Studio</h3>
        <span className="badge badge-primary" style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
          {p.lockStatus === 'locked' ? <Lock size={12} /> : <Unlock size={12} />}
          {p.lockStatus === 'locked' ? `Identity locked: ${p.heroName}` : p.lockStatus === 'text-only' ? 'Identity: description only (no photo)' : 'No character profile'}
        </span>
      </div>

      {/* Settings */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.6rem' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
          Video look
          <select className="select" value={p.settings.look} onChange={(e) => set({ look: e.target.value as 'cartoon' | 'cinematic' })} disabled={p.busy}>
            <option value="cinematic">Cinematic — realistic, like a real movie</option>
            <option value="cartoon">Cartoon animation</option>
          </select>
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
          Cinematic style
          <select className="select" value={p.settings.styleId} onChange={(e) => set({ styleId: e.target.value })} disabled={p.busy}>
            <option value="">From the story</option>
            {FILM_STYLES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
          Dialogue & caption language
          <select className="select" value={p.settings.language} onChange={(e) => set({ language: e.target.value as 'en' | 'ta' })} disabled={p.busy}>
            <option value="en">English</option>
            <option value="ta">Tamil</option>
          </select>
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem' }}>
          <label><input type="checkbox" checked={p.settings.captions} onChange={(e) => set({ captions: e.target.checked })} disabled={p.busy} /> Dialogue captions</label>
          <label><input type="checkbox" checked={p.settings.showSpeaker} onChange={(e) => set({ showSpeaker: e.target.checked })} disabled={p.busy || !p.settings.captions} /> Show speaker name</label>
          <label><input type="checkbox" checked={p.settings.storyText} onChange={(e) => set({ storyText: e.target.checked })} disabled={p.busy} /> Cinematic titles & location cards</label>
          <label><input type="checkbox" checked={p.settings.verifyAsr} onChange={(e) => set({ verifyAsr: e.target.checked })} disabled={p.busy} /> Verify captions with speech recognition</label>
        </div>
      </div>
      <p style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', margin: 0 }}>
        Voice: <strong>{p.heroVoice}</strong> for {p.heroName} in every scene. Captions show only the approved script, timed from the generated speech.
      </p>

      {/* Storyboard status */}
      {p.scenes.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <strong style={{ fontSize: '0.85rem' }}>Scene-by-scene</strong>
          {p.scenes.map((s) => {
            const st = p.sceneStates[s.index] || 'pending';
            const cont = p.sceneContinuity[s.index];
            const plan = p.plans[s.index];
            return (
              <div key={s.index} className="card-soft" style={{ padding: '0.5rem 0.65rem', borderRadius: 'var(--radius-md)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.83rem' }}>{s.index + 1}. {s.title}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--color-text-secondary)' }}>
                    {plan ? `${plan.shot} · ${plan.move} · ${plan.mood}` : 'Shot plan after generation starts'}
                    {cont ? ` · continuity: ${cont}` : ''}
                  </div>
                </div>
                <span className="badge" style={{ fontSize: '0.72rem' }}>{stateLabel[st]}</span>
                <button type="button" className="btn btn-outline btn-sm" disabled={p.busy} onClick={() => p.onRegenerate(s.index)} title="Regenerate only this scene; all other scenes are reused">
                  <RefreshCw size={13} /> Redo scene
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Quality report */}
      {p.report && (
        <div className="card-soft" style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'baseline' }}>
            <strong style={{ fontSize: '0.92rem' }}>Quality report</strong>
            <span style={{ fontSize: '1.4rem', fontWeight: 900 }}>{score(p.report.overall)}<small style={{ fontSize: '0.7rem' }}>/100</small></span>
            <span className="badge">{p.report.passedForPublish ? 'Ready to publish' : 'Needs attention'}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.4rem', fontSize: '0.78rem' }}>
            <span>Character: <strong>{score(p.report.scores.character)}</strong></span>
            <span>Continuity: <strong>{score(p.report.scores.continuity)}</strong></span>
            <span>Audio: <strong>{score(p.report.scores.audio)}</strong></span>
            <span>Captions: <strong>{score(p.report.scores.captions)}</strong></span>
            <span>Render: <strong>{p.report.renderingStatus}</strong></span>
          </div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {p.report.checks.map((c) => (
              <li key={c.id} style={{ display: 'flex', gap: 6, alignItems: 'flex-start', fontSize: '0.78rem' }}>
                {statusIcon(c.status)}
                <span><strong>{c.label}</strong> — {c.detail}</span>
                {typeof c.sceneIndex === 'number' && c.status === 'failed' && (
                  <button type="button" className="btn btn-outline btn-sm" style={{ marginLeft: 'auto', minHeight: 26 }} disabled={p.busy} onClick={() => p.onRegenerate(c.sceneIndex as number)}>Fix</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Caption preview */}
      {p.cues.length > 0 && (
        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            <Captions size={15} /> Caption preview ({p.cues.length})
          </summary>
          <div style={{ maxHeight: 220, overflowY: 'auto', marginTop: 6, fontFamily: '"Noto Sans", "Noto Sans Tamil", Inter, sans-serif', fontSize: '0.8rem' }}>
            {p.cues.map((c) => (
              <div key={c.id} style={{ display: 'flex', gap: 8, padding: '3px 0', borderBottom: '1px solid var(--color-border, #eee)' }}>
                <code style={{ whiteSpace: 'nowrap' }}>{fmt(c.start)}–{fmt(c.end)}</code>
                <span>{c.speaker ? <em>{c.speaker}: </em> : null}{c.lines.join(' / ')}</span>
                {c.source === 'estimated' && <span className="badge" style={{ fontSize: '0.65rem' }}>review</span>}
              </div>
            ))}
          </div>
          {p.srtUrl && (
            <a className="btn btn-outline btn-sm" style={{ marginTop: 6 }} href={p.srtUrl} download={`${p.fileBase}.srt`}>
              <Download size={13} /> Download captions (.srt)
            </a>
          )}
        </details>
      )}
    </div>
  );
};
