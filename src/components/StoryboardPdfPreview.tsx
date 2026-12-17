// Website preview = the PDF itself (user, 17 Dec 2026): pages are
// composed from storyboardPdfPages(), the exact composition
// buildStoryboardPdf() renders — native banner/title/paragraph
// text on top, picture-only crop below, footer. The raw storyboard
// grid is only behind the clearly labelled "Storyboard" toggle.
import { useEffect, useState } from 'react';
import {
  storyboardPdfPages, storyboardPictureCropUrls,
  type StoryboardPdfMeta, type StoryboardPdfPage,
} from '../engines/storyboardPdf';
import type { StoryboardPanel, StoryboardPlan } from '../data/storyboardFlow';

const PURPLE = '#3a1c6b';
const CREAM = '#fbf6ea';
const YELLOW = '#ffd13f';

function PageView({ page, cropUrl }: { page: StoryboardPdfPage; cropUrl?: string }) {
  const img = cropUrl
    ? <img src={cropUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block' }} />
    : <div style={{ width: '100%', height: '100%', background: '#e8e2f2' }} />;
  const frame: React.CSSProperties = {
    aspectRatio: '210 / 297', width: '100%', borderRadius: 10, overflow: 'hidden',
    display: 'flex', flexDirection: 'column', background: CREAM,
    boxShadow: '0 2px 10px rgba(20,38,77,0.18)', textAlign: 'center',
  };
  if (page.kind === 'cover') {
    return (
      <div style={frame}>
        <div style={{ background: `linear-gradient(180deg, ${PURPLE}, #14264d)`, color: '#fff', padding: '7% 6% 5%' }}>
          <div style={{ color: YELLOW, fontWeight: 800, fontSize: 'clamp(9px, 2.4vw, 13px)', letterSpacing: 1 }}>{page.banner}</div>
          {page.titleLines.map((line, i) => (
            <div key={i} style={{ fontWeight: 900, fontSize: 'clamp(18px, 5.5vw, 34px)', lineHeight: 1.1, color: i === page.titleLines.length - 1 ? YELLOW : '#fff' }}>{line}</div>
          ))}
          <div style={{ fontStyle: 'italic', fontSize: 'clamp(10px, 2.8vw, 15px)', marginTop: '2%' }}>{page.paragraph}</div>
        </div>
        <div style={{ flex: 1, minHeight: 0 }}>{img}</div>
        <div style={{ background: PURPLE, color: '#fff', fontWeight: 700, padding: '3.5%', fontSize: 'clamp(10px, 3vw, 15px)' }}>{page.footer}</div>
      </div>
    );
  }
  if (page.kind === 'back') {
    return (
      <div style={frame}>
        <div style={{ flex: 1, minHeight: 0 }}>{img}</div>
        <div style={{ padding: '6% 8%' }}>
          {page.titleLines.map((line, i) => (
            <div key={i} style={{ fontWeight: 900, fontSize: 'clamp(15px, 4.5vw, 26px)', color: i === page.titleLines.length - 1 ? '#c9932b' : PURPLE }}>{line}</div>
          ))}
          <p style={{ color: '#44506a', fontSize: 'clamp(10px, 2.9vw, 15px)', lineHeight: 1.5 }}>{page.paragraph}</p>
          {(page.taglines ?? []).map((t) => (
            <div key={t} style={{ fontStyle: 'italic', color: PURPLE, fontSize: 'clamp(10px, 2.9vw, 15px)' }}>{t}</div>
          ))}
          <div style={{ color: '#8a94ab', fontWeight: 700, marginTop: '4%', fontSize: 'clamp(9px, 2.5vw, 13px)' }}>{page.footer}</div>
        </div>
      </div>
    );
  }
  return (
    <div style={{ ...frame, padding: '6% 6% 4%', boxSizing: 'border-box' }}>
      <div style={{ background: PURPLE, borderRadius: 12, padding: '4% 3%' }}>
        <div style={{ color: YELLOW, fontWeight: 800, fontSize: 'clamp(8px, 2.2vw, 12px)' }}>{page.banner}</div>
        <div style={{ color: '#fff', fontWeight: 900, fontSize: 'clamp(15px, 4.6vw, 27px)', lineHeight: 1.15 }}>{page.titleLines[0]}</div>
      </div>
      <p style={{ color: '#44506a', fontSize: 'clamp(10px, 3vw, 16px)', lineHeight: 1.45, margin: '4% 1%' }}>{page.paragraph}</p>
      <div style={{ flex: 1, minHeight: 0, borderRadius: 8, overflow: 'hidden' }}>{img}</div>
      <div style={{ color: '#8a94ab', fontSize: 'clamp(8px, 2.2vw, 11px)', marginTop: '3%' }}>{page.footer}</div>
    </div>
  );
}

export default function StoryboardPdfPreview(props: {
  storyboardImage: string;
  plan: StoryboardPlan;
  title: string;
  panels: StoryboardPanel[];
  meta: StoryboardPdfMeta;
}) {
  const [view, setView] = useState<'pdf' | 'storyboard'>('pdf');
  const [crops, setCrops] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    storyboardPictureCropUrls(props.storyboardImage, props.plan, props.panels)
      .then((urls) => { if (live) setCrops(urls); })
      .catch(() => { if (live) setCrops([]); });
    return () => { live = false; };
  }, [props.storyboardImage, props.plan, props.panels]);
  const pages = storyboardPdfPages(props.plan, props.title, props.panels, props.meta);
  const tab = (active: boolean): React.CSSProperties => ({
    padding: '0.35rem 0.9rem', borderRadius: 999, cursor: 'pointer', fontWeight: 700,
    border: `2px solid ${PURPLE}`, background: active ? PURPLE : 'transparent',
    color: active ? '#fff' : PURPLE,
  });
  return (
    <div style={{ marginTop: '0.75rem' }}>
      <strong>PDF preview — this is exactly how the PDF will look. Okay? Tap Create PDF above. Not okay? Regenerate storyboard.</strong>
      <div style={{ display: 'flex', gap: '0.5rem', margin: '0.6rem 0' }} role="tablist" aria-label="Preview type">
        <button type="button" style={tab(view === 'pdf')} onClick={() => setView('pdf')}>PDF preview</button>
        <button type="button" style={tab(view === 'storyboard')} onClick={() => setView('storyboard')}>Storyboard</button>
      </div>
      {view === 'pdf' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '0.9rem' }}>
          {pages.map((page, i) => <PageView key={i} page={page} cropUrl={crops[page.imageIndex]} />)}
        </div>
      ) : (
        <img src={props.storyboardImage} alt="Raw storyboard grid" style={{ width: '100%', borderRadius: 12 }} />
      )}
    </div>
  );
}
