import React, { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { downscaleImage } from '../../engines/realImage';
import { fetchPictureDescription, type PictureDescription } from '../../engines/storyBrain';
import { PhotoGuide } from './PhotoGuide';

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
}) => {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined | null) => {
    if (!file || disabled) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      onInvalid('That is not a picture', 'Please drop a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      onInvalid('Picture too big', 'Please use a picture under 15 MB.');
      return;
    }
    onReading();
    let dataUrl: string;
    try {
      dataUrl = await downscaleImage(file);
    } catch {
      onReadFailed();
      onInvalid('Could not read that picture', 'Please try another image.');
      return;
    }
    const notes = await fetchPictureDescription(dataUrl);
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
        tabIndex={0}
        aria-label="Drop a picture idea, or tap to browse"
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
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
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
          cursor: disabled ? 'default' : 'pointer',
          background: drag ? 'rgba(101, 88, 232, 0.08)' : 'transparent',
          opacity: disabled ? 0.6 : 1,
        }}
      >
        {picture ? (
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
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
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
