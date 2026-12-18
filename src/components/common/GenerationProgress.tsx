import { useEffect, useState } from 'react';
import { formatElapsed, generationStageNote } from '../../engines/generationStatus';

// Processing indicator (user, 18 Dec 2026): generation must never
// look stuck — spinner, moving bar, elapsed seconds counting,
// stage text changing, and a working Stop.
export function GenerationProgress(props: {
  status: string;
  startedAt: number | null;
  /** 0-100 when known (HD pictures); omit for indeterminate. */
  progressPct?: number;
  onStop: () => void;
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);
  const elapsed = props.startedAt ? now - props.startedAt : 0;
  const pct = props.progressPct;
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        border: '1px solid var(--color-border, #ddd)', borderRadius: 12,
        padding: '0.85rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem',
        background: 'var(--color-surface, #fff)',
      }}
    >
      <style>{'@keyframes ekiddy-spin{to{transform:rotate(360deg)}}@keyframes ekiddy-slide{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}'}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
        <span
          aria-hidden="true"
          style={{
            width: 20, height: 20, borderRadius: '50%', flex: '0 0 auto',
            border: '3px solid var(--color-border, #ddd)',
            borderTopColor: 'var(--color-primary, #6d28d9)',
            animation: 'ekiddy-spin 0.8s linear infinite',
          }}
        />
        <strong>{props.status || 'Processing…'}</strong>
        <span aria-label="Elapsed time">{formatElapsed(elapsed)}</span>
        <button type="button" className="btn btn-outline" onClick={props.onStop} style={{ marginLeft: 'auto' }}>
          Stop
        </button>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        {...(pct !== undefined ? { 'aria-valuenow': Math.round(pct) } : {})}
        style={{ height: 8, borderRadius: 999, overflow: 'hidden', background: 'var(--color-border, #e5e7eb)', position: 'relative' }}
      >
        {pct !== undefined ? (
          <div style={{ height: '100%', width: `${Math.min(100, Math.max(0, pct))}%`, background: 'var(--color-primary, #6d28d9)', transition: 'width 0.5s ease' }} />
        ) : (
          <div style={{ height: '100%', width: '40%', borderRadius: 999, background: 'var(--color-primary, #6d28d9)', animation: 'ekiddy-slide 1.4s ease-in-out infinite' }} />
        )}
      </div>
      <p className="field-hint" style={{ margin: 0 }}>{generationStageNote(elapsed)}</p>
    </div>
  );
}
