import React from 'react';
import { Image as ImageIcon, RefreshCw, TriangleAlert } from 'lucide-react';
import { SITE_IMAGES } from '../../data/siteImages';

// The picture service reports no live progress, so the % below is a
// staged estimate that moves on a timer and only reaches 100% when
// the real picture has actually arrived. It is labelled as an
// estimate everywhere it appears — never as a provider measurement.
export function imageStageForPct(pct: number): string {
  if (pct >= 100) return 'Ready!';
  if (pct >= 80) return 'Almost there…';
  if (pct >= 25) return 'Drawing your picture…';
  if (pct >= 10) return 'Sending your prompt…';
  return 'Waiting to start…';
}

interface ImageProcessingProps {
  pct: number;
  stage?: string;
  aspectRatio?: string;
  compact?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

// Processing state for a picture that is being made: staged % with a
// progress bar. Shown instead of any picture until the real picture
// (or its built-in fallback) is actually ready.
export const ImageProcessing: React.FC<ImageProcessingProps> = ({
  pct,
  stage,
  aspectRatio = '16 / 10',
  compact = false,
  error,
  onRetry,
}) => {
  const shown = Math.max(0, Math.min(100, Math.round(pct)));
  const label = stage ?? imageStageForPct(shown);

  if (error) {
    return (
      <div
        role="alert"
        style={{
          width: '100%',
          aspectRatio,
          borderRadius: 'var(--radius-md)',
          border: '1.5px dashed var(--color-danger)',
          background: 'var(--color-danger-soft)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          padding: '1rem',
          textAlign: 'center',
        }}
      >
        <TriangleAlert size={compact ? 18 : 26} style={{ color: 'var(--color-danger)' }} />
        <div style={{ fontWeight: 700, fontSize: compact ? '0.8rem' : '0.92rem' }}>
          Picture could not be made
        </div>
        <div style={{ fontSize: compact ? '0.72rem' : '0.82rem', color: 'var(--color-text-secondary)' }}>
          {error}
        </div>
        {onRetry && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
            <RefreshCw size={14} />
            Try again
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      style={{
        width: '100%',
        aspectRatio,
        borderRadius: 'var(--radius-md)',
        border: '1.5px dashed var(--color-border-strong)',
        background: 'var(--color-surface-muted)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: compact ? '0.35rem' : '0.6rem',
        padding: '1rem',
        textAlign: 'center',
      }}
    >
      {!compact && <ImageIcon size={26} style={{ color: 'var(--color-text-secondary)' }} />}
      <div style={{ fontSize: compact ? '1rem' : '1.5rem', fontWeight: 900, fontFamily: 'var(--font-heading)' }}>
        {shown}%
      </div>
      <div style={{ fontSize: compact ? '0.72rem' : '0.86rem', fontWeight: 700 }}>{label}</div>
      <div
        style={{
          width: compact ? '85%' : '70%',
          height: compact ? 6 : 8,
          borderRadius: 999,
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${shown}%`,
            height: '100%',
            background: 'var(--gradient-brand)',
            transition: 'width 300ms linear',
          }}
        />
      </div>
      {!compact && (
        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>
          Estimated progress — the picture service doesn’t report live progress.
        </div>
      )}
    </div>
  );
};

// The built-in illustration engine returns a crude flat SVG scene.
// It is stored in the same field as real generated pictures, so saved
// books can mix finished art with that placeholder art. Detect only
// the engine's own SVG (by its scene markers) — a user's own uploaded
// SVG picture is left untouched.
export function isBuiltInIllustration(url?: string | null): boolean {
  if (!url || !url.startsWith('data:image/svg+xml')) return false;
  try {
    const payload = url.slice(url.indexOf(',') + 1);
    const svg = url.includes(';base64,') ? atob(payload) : decodeURIComponent(payload);
    return (
      svg.includes('Enchanted Castle Silhouette') ||
      svg.includes('Rolling Storybook Hills') ||
      svg.includes('Cozy Treehouse on Left')
    );
  } catch {
    return false;
  }
}

interface BrandedPageFallbackProps {
  title: string;
  pageNumber?: number;
  aspectRatio?: string;
  compact?: boolean;
}

// Clean ekiddy-branded cover shown when a page only has built-in
// placeholder art: logo on the brand gradient with the chapter
// title, at the same aspect ratio as a real picture so cards in a
// list stay uniform. It never pretends to be a finished illustration.
export const BrandedPageFallback: React.FC<BrandedPageFallbackProps> = ({
  title,
  pageNumber,
  aspectRatio = '16 / 9',
  compact = false,
}) => (
  <div
    role="img"
    aria-label={pageNumber ? `Page ${pageNumber}: ${title}` : title}
    style={{
      width: '100%',
      aspectRatio,
      borderRadius: 'var(--radius-md)',
      background:
        'linear-gradient(135deg, #27225c 0%, #6558e8 52%, #2563eb 82%, #f59e0b 130%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: compact ? '0.3rem' : '0.55rem',
      padding: compact ? '0.5rem 0.65rem' : '1rem 1.25rem',
      textAlign: 'center',
      overflow: 'hidden',
      boxSizing: 'border-box',
    }}
  >
    <span
      style={{
        background: 'rgba(255,255,255,0.94)',
        borderRadius: 999,
        padding: compact ? '0.18rem 0.55rem' : '0.3rem 0.85rem',
        display: 'inline-flex',
        alignItems: 'center',
        maxWidth: '88%',
      }}
    >
      <img
        src={SITE_IMAGES['logo-ekiddy']}
        alt=""
        style={{
          height: compact ? 22 : 40,
          maxWidth: '100%',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </span>
    {pageNumber ? (
      <span
        style={{
          color: '#ffd66b',
          fontSize: compact ? '0.62rem' : '0.72rem',
          fontWeight: 900,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
        }}
      >
        Page {pageNumber}
      </span>
    ) : null}
    <span
      style={{
        color: '#ffffff',
        fontFamily: 'var(--font-heading)',
        fontWeight: 900,
        fontSize: compact ? '0.82rem' : '1.15rem',
        lineHeight: 1.2,
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
        overflowWrap: 'anywhere',
      }}
    >
      {title}
    </span>
  </div>
);

// Neutral box for a page whose picture is not ready yet. No picture
// is drawn here on purpose — a missing picture must never look like
// a finished illustration.
export const ImageNotReady: React.FC<{ aspectRatio?: string; note?: string }> = ({
  aspectRatio = '16 / 10',
  note = 'Picture not ready yet.',
}) => (
  <div
    style={{
      width: '100%',
      aspectRatio,
      borderRadius: 'var(--radius-md)',
      border: '1.5px dashed var(--color-border-strong)',
      background: 'var(--color-surface-muted)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.4rem',
      padding: '0.75rem',
      textAlign: 'center',
      color: 'var(--color-text-secondary)',
    }}
  >
    <ImageIcon size={20} />
    <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>{note}</span>
  </div>
);
