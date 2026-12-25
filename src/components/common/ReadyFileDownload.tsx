import React from 'react';
import { Download, Share2, ExternalLink } from 'lucide-react';
import {
  PreparedDownload, canShareFile, shareDownload, openDownload,
} from '../../engines/fileDownload';

// Persistent "ready — tap to download" block (25 Dec 2026). Stays on
// screen after the file is built so the user taps a real link with a
// fresh gesture — the path Android in-app WebViews actually honour.
export const ReadyFileDownload: React.FC<{ prepared: PreparedDownload; label: string }> = ({ prepared, label }) => (
  <div
    role="status"
    style={{
      display: 'flex', flexDirection: 'column', gap: '0.5rem',
      border: '2px solid #16a34a', borderRadius: 12, padding: '0.75rem',
      background: 'rgba(22,163,74,0.08)',
    }}
  >
    <strong>{label} ready ({prepared.sizeMb} MB) — tap to download:</strong>
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      <a
        className="btn btn-accent"
        href={prepared.url}
        download={prepared.name}
        rel="noopener"
      >
        <Download size={18} /> Download {prepared.name}
      </a>
      {canShareFile(prepared) && (
        <button type="button" className="btn btn-outline" onClick={() => void shareDownload(prepared)}>
          <Share2 size={16} /> Save / Share
        </button>
      )}
      <button type="button" className="btn btn-outline" onClick={() => openDownload(prepared)}>
        <ExternalLink size={16} /> Open
      </button>
    </div>
    <p className="field-hint" style={{ margin: 0 }}>
      If the download does not start, tap Save / Share, or Open and save from there. This link stays here — no extra credits.
    </p>
  </div>
);
