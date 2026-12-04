import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Square, Volume2 } from 'lucide-react';
import { useEkiddy } from '../../context/EkiddyContext';
import { BOOK_BG_OPTIONS } from '../../data/presets';
import { speakTexts, stopSpeech } from '../../engines/mediaEngine';
import {
  BrandedPageFallback,
  ImageNotReady,
  isBuiltInIllustration,
} from '../common/ImageProcessing';
import { Modal } from '../common/Modal';

export const BookReaderModal: React.FC = () => {
  const { readerProject, setReaderProject } = useEkiddy();
  const [pageIdx, setPageIdx] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  const pages = readerProject?.pages || [];

  useEffect(() => {
    setPageIdx(0);
    stopSpeech();
    setSpeaking(false);
  }, [readerProject?.id]);

  useEffect(() => {
    if (!readerProject) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'ArrowRight') setPageIdx((i) => Math.min(pages.length - 1, i + 1));
      if (ev.key === 'ArrowLeft') setPageIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopSpeech();
    };
  }, [readerProject, pages.length]);

  if (!readerProject) return null;

  const currentPage = pages[pageIdx];
  const bgOption = BOOK_BG_OPTIONS.find((b) => b.value === readerProject.bookBg) || BOOK_BG_OPTIONS[0];
  // A page with no picture yet shows an honest empty state — never
  // a freshly drawn illustration standing in for a picture that
  // was never made.
  const imgUrl = currentPage?.illustrationSvgDataUrl || '';

  const handleReadAloud = () => {
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
      return;
    }
    const texts = pages.map((p) => `${p.title}. ${p.text}`);
    setSpeaking(true);
    speakTexts(
      texts,
      (idx) => {
        if (idx >= 0) setPageIdx(idx);
      },
      () => setSpeaking(false)
    );
  };

  return (
    <Modal
      open={Boolean(readerProject)}
      onClose={() => {
        stopSpeech();
        setSpeaking(false);
        setReaderProject(null);
      }}
      title={readerProject.title}
      subtitle={`${readerProject.artStyle || 'Storybook'} · ${pages.length} pages`}
      size="xl"
    >
      {currentPage ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              backgroundColor: bgOption.bg,
              color: bgOption.text,
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border)',
              padding: 'clamp(1rem, 2.5vw, 1.75rem)',
              display: 'grid',
              gap: '1.25rem',
            }}
          >
            {imgUrl && isBuiltInIllustration(imgUrl) ? (
              <BrandedPageFallback title={currentPage.title} pageNumber={pageIdx + 1} />
            ) : imgUrl ? (
              <img
                src={imgUrl}
                alt={currentPage.title}
                style={{
                  display: 'block',
                  width: '100%',
                  aspectRatio: '16 / 9',
                  objectFit: 'cover',
                  objectPosition: 'center',
                  borderRadius: 'var(--radius-md)',
                }}
              />
            ) : (
              <ImageNotReady
                aspectRatio="16 / 9"
                note="This page's picture isn't ready yet — open the book in Book Studio to finish it."
              />
            )}
            <div style={{ fontFamily: readerProject.bookFont || 'Georgia, serif' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, opacity: 0.65, marginBottom: '0.35rem' }}>
                Page {pageIdx + 1} of {pages.length}
              </div>
              <h3 style={{ fontSize: 'clamp(1.15rem, 2vw, 1.5rem)', marginBottom: '0.5rem', color: bgOption.text }}>
                {currentPage.title}
              </h3>
              <p style={{ fontSize: 'clamp(0.98rem, 1.2vw, 1.12rem)', lineHeight: 1.7 }}>
                {currentPage.text}
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.65rem',
            }}
          >
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
                disabled={pageIdx === 0}
              >
                <ChevronLeft size={16} />
                Prev
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setPageIdx((i) => Math.min(pages.length - 1, i + 1))}
                disabled={pageIdx >= pages.length - 1}
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>

            <button
              type="button"
              className={`btn btn-sm ${speaking ? 'btn-secondary' : 'btn-primary'}`}
              onClick={handleReadAloud}
            >
              {speaking ? <Square size={15} /> : <Volume2 size={15} />}
              {speaking ? 'Stop Read Aloud' : 'Read Aloud'}
            </button>
          </div>
        </div>
      ) : (
        <p style={{ color: 'var(--color-text-secondary)' }}>This book has no pages yet.</p>
      )}
    </Modal>
  );
};
