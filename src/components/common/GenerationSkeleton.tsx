import React from 'react';
import { ImageProcessing } from './ImageProcessing';

interface GenerationSkeletonProps {
  lines?: number;
  withMedia?: boolean;
  label?: string;
  // Staged progress estimate (0-100) for the media area. When given,
  // the media box shows Processing with a % instead of a shimmer.
  // The % is an estimate, never a provider measurement.
  progress?: number;
  stage?: string;
}

export const GenerationSkeleton: React.FC<GenerationSkeletonProps> = ({
  lines = 4,
  withMedia = true,
  label = 'Crafting magic...',
  progress,
  stage,
}) => {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }} aria-busy="true">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <span className="badge badge-primary">{label}</span>
        <div className="skeleton" style={{ width: 90, height: 22, borderRadius: 999 }} />
      </div>
      {withMedia &&
        (progress !== undefined ? (
          <ImageProcessing pct={progress} stage={stage} aspectRatio="16 / 9" />
        ) : (
          <div className="skeleton" style={{ width: '100%', aspectRatio: '16 / 9', maxHeight: 240 }} />
        ))}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className="skeleton"
            style={{ height: 14, width: idx === lines - 1 ? '68%' : '100%' }}
          />
        ))}
      </div>
    </div>
  );
};
