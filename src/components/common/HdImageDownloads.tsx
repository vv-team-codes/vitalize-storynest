import React, { useState } from 'react';
import { Download } from 'lucide-react';
import {
  buildZipBlob, dataUrlParts, hdDownloadButtonLabel, hdDownloadReady,
  hdImageFileName, hdImageLabel, hdZipEntries, hdZipFileName,
} from '../../engines/hdImageDownload';
import { prepareDownload, triggerDownload, type PreparedDownload } from '../../engines/fileDownload';
import { ReadyFileDownload } from './ReadyFileDownload';

// Download the Ultra HD pictures themselves (user, 18 Dec 2026).
// Free: uses the already-saved HD pictures, spends no credits.
export const HdImageDownloads: React.FC<{
  images: (string | null | undefined)[];
  childName: string;
  storyboardImage?: string | null;
  compact?: boolean;
}> = ({ images, childName, storyboardImage, compact }) => {
  const ready = hdDownloadReady(images);
  const total = images.length;
  const [prepared, setPrepared] = useState<PreparedDownload | null>(null);
  const offer = (blob: Blob, name: string) => {
    const next = prepareDownload(blob, name);
    setPrepared(next);
    triggerDownload(next);
  };
  const offerImage = (dataUrl: string, name: string) => {
    const { bytes, mime } = dataUrlParts(dataUrl);
    offer(new Blob([bytes as BlobPart], { type: mime }), name);
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: compact ? 0 : '0.75rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-outline"
          disabled={!ready}
          title={ready ? 'Download every HD picture in one ZIP file' : 'Tap Create PDF first — HD images are made automatically'}
          onClick={() => { const entries = hdZipEntries(images); if (entries.length) offer(buildZipBlob(entries), hdZipFileName(childName)); }}
        >
          <Download size={16} /> {hdDownloadButtonLabel(images)}
        </button>
        {storyboardImage && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => offerImage(storyboardImage, `storyboard.${dataUrlParts(storyboardImage).ext}`)}
          >
            <Download size={16} /> Download storyboard
          </button>
        )}
      </div>
      {prepared && <ReadyFileDownload prepared={prepared} label="File" />}
      {!ready && (
        <p className="field-hint" style={{ margin: 0 }}>
          HD pictures are made when you tap Create PDF. After that, download them here as a ZIP — free, no extra credits.
        </p>
      )}
      {ready && !compact && (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }} aria-label="HD pictures">
          {images.map((image, index) => image ? (
            <figure key={index} style={{ margin: 0, width: 104 }}>
              <img src={image} alt={hdImageLabel(index, total)} style={{ width: '100%', height: 78, objectFit: 'cover', borderRadius: 8, display: 'block' }} />
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ width: '100%', marginTop: '0.25rem' }}
                title={`Download ${hdImageLabel(index, total)} HD picture`}
                onClick={() => offerImage(image, hdImageFileName(index, total, dataUrlParts(image).ext))}
              >
                <Download size={13} /> {hdImageLabel(index, total)}
              </button>
            </figure>
          ) : null)}
        </div>
      )}
    </div>
  );
};
