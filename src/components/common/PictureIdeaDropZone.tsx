import React, { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { downscaleImage } from '../../engines/realImage';
import { fetchPictureDescription, type PictureDescription } from '../../engines/storyBrain';
import { PhotoGuide } from './PhotoGuide';
import {
  photoUploadPhaseLabel,
  photoUploadRemainingMs,
  validatePhotoFile,
  type PhotoUploadPhase,
} from './photoUploadState';

// The drag-and-drop picture idea zone, shared by every studio that
// takes a picture idea: Book Studio, Text Story and Animation
// Studio. A dropped picture is downscaled, then read by the story
// brain (vision) — the description seeds the story and the picture
// prompts, so the output follows the dropped character and style.
// Any failure reading the picture falls back to using the picture
// as inspiration, never blocking generation.
export interface DroppedPicture {
  name: string;
  dataUrl: string;
}

export type PictureIdeaStatus = 'idle' | 'reading' | 'ready' | 'fallback';

interface PictureIdeaDropZoneProps {
  label?: string;
  picture: DroppedPicture | null;
  status: PictureIdeaStatus;
  onReading: () => void;
  onPictureReady: (picture: DroppedPicture, notes: PictureDescription | null) => void;
  onReadFailed: () => void;
  onInvalid: (title: string, description: string) => void;
  onRemove: () => void;
  disabled?: boolean;
  /** e.g. "Detected: Girl" after processing (storybook upload). */
  detectedLabel?: string;
  /** Small change option beside the Detected label on the preview
   * (user, 16 Dec 2026): tap to correct boy/girl right there —
   * no separate Boy/Girl section in the form. */
  detectedChangeLabel?: string;
  onDetectedChange?: () => void;
}

export const PictureIdeaDropZone: React.FC<PictureIdeaDropZoneProps> = ({
  label,
  picture,
  status,
  onReading,
  onPictureReady,
  onReadFailed,
  onInvalid,
  onRemove,
  disabled,
  detectedLabel,
  detectedChangeLabel,
  onDetectedChange,
}) => {
  const [drag, setDrag] = useState(false);
  // Upload feedback (user, 16 Dec 2026): show "Uploading photo…" /
  // "Processing photo…" with a spinner while the dropped/selected
  // photo is read and understood, so new users can see work is
  // happening instead of the photo just appearing directly.
  const [phase, setPhase] = useState<PhotoUploadPhase>('idle');
  const [pendingName, setPendingName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = phase !== 'idle';

  const handleFile = async (file: File | undefined | null) => {
    if (!file || disabled || busy) return;
    const problem = validatePhotoFile(file);
    if (problem) {
      onInvalid(problem.title, problem.description);
      return;
    }
    const startedAt = Date.now();
    setPendingName(file.name);
    setPhase('uploading');
    onReading();
    let dataUrl: string;
    try {
      dataUrl = await downscaleImage(file);
    } catch {
      setPhase('idle');
      setPendingName('');
      onReadFailed();
      onInvalid('Could not read that picture', 'Please try another image.');
      return;
    }
    setPhase('processing');
    const notes = await fetchPictureDescription(dataUrl);
    // Keep the busy state visible for a short minimum so users
    // actually see it when the real work finishes near-instantly.
    const remaining = photoUploadRemainingMs(startedAt, Date.now());
    if (remaining > 0) await new Promise((r) => window.setTimeout(r, remaining));
    setPhase('idle');
    setPendingName('');
    onPictureReady({ name: file.name, dataUrl }, notes);
  };

  return (
    <div>
      {label && (
        <div className="field-label">
          <span>{label}</span>
          <ImagePlus size={14} />
        </div>
      )}
      <div
        role="button"
        tabIndex={busy ? -1 : 0}
        aria-busy={busy}
        aria-label={busy ? photoUploadPhaseLabel(phase) : 'Drop a picture idea, or tap to browse'}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        onClick={() => { if (!busy && !disabled) inputRef.current?.click(); }}
        onKeyDown={(e) => {
          if (busy || disabled) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        style={{
          border: `2px dashed ${drag ? 'var(--color-primary)' : 'var(--color-border)'}`,
          borderRadius: 'var(--radius-md)',
          padding: '0.9rem',
          textAlign: 'center',
          cursor: disabled || busy ? 'default' : 'pointer',
          background: drag ? 'rgba(101, 88, 232, 0.08)' : 'transparent',
          opacity: disabled ? 0.6 : 1,
        }}
      >
        {busy ? (
          <div role="status" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.55rem', padding: '0.4rem 0' }}>
            <span className="ekiddy-spinner" style={{ width: 34, height: 34, borderWidth: 4 }} aria-hidden="true" />
            <div style={{ fontWeight: 700 }}>{photoUploadPhaseLabel(phase)}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {pendingName}
            </div>
            <div className="ekiddy-progress" aria-hidden="true">
              <div className="ekiddy-progress-bar" />
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
              Please wait a moment…
            </div>
          </div>
        ) : picture ? (
          <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'center', textAlign: 'left' }}>
            <img
              src={picture.dataUrl}
              alt="Your picture idea"
              style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 10, flexShrink: 0 }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontWeight: 700,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {picture.name}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                {status === 'reading' && 'Reading your picture…'}
                {status === 'ready' && 'Picture understood — idea filled in.'}
                {status === 'fallback' && 'Photo ready — brightened and sharpened.'}
                {detectedLabel && <span style={{ fontWeight: 700 }}> · {detectedLabel}</span>}
                {detectedChangeLabel && onDetectedChange && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ marginLeft: '0.35rem', padding: '0.1rem 0.45rem', fontSize: '0.78rem' }}
                    onClick={(e) => { e.stopPropagation(); onDetectedChange(); }}
                  >
                    {detectedChangeLabel}
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={busy}
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
            >
              Remove
            </button>
          </div>
        ) : (
          <div>
            <div style={{ fontWeight: 700 }}>Drag &amp; drop a picture here</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
              or tap to browse · JPG, PNG or WebP, up to 15 MB
            </div>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
      {!picture && <PhotoGuide />}
    </div>
  );
};
