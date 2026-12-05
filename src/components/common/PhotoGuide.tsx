import React from 'react';

// "What makes a good photo" guide shown at the upload step: small
// drawn examples (no real people) of a good photo and of photos that
// give poor results, plus short tips.

type Kind = 'good' | 'far' | 'blurry' | 'dark' | 'group';

const Figure: React.FC<{ x: number; y: number; s: number; blur?: boolean }> = ({ x, y, s, blur }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} filter={blur ? 'url(#pgBlur)' : undefined}>
    <circle cx="0" cy="-34" r="13" fill="#F2C9A0" />
    <path d="M-13 -40 q13 -14 26 0 v-4 q-13 -12 -26 0z" fill="#3B2A20" />
    <circle cx="-4.5" cy="-35" r="1.6" fill="#2B2B2B" />
    <circle cx="4.5" cy="-35" r="1.6" fill="#2B2B2B" />
    <path d="M-4 -28 q4 3 8 0" stroke="#7A3E2E" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    <rect x="-15" y="-20" width="30" height="34" rx="9" fill="#5B8DEF" />
    <rect x="-13" y="14" width="11" height="22" rx="4" fill="#33415C" />
    <rect x="2" y="14" width="11" height="22" rx="4" fill="#33415C" />
  </g>
);

const Sample: React.FC<{ kind: Kind }> = ({ kind }) => {
  const bg = kind === 'dark' ? '#2A2D3A' : '#DCEBFA';
  return (
    <svg viewBox="0 0 100 100" width="100%" style={{ display: 'block', borderRadius: 8 }} aria-hidden="true">
      <defs>
        <filter id="pgBlur">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>
      <rect width="100" height="100" fill={bg} />
      <rect y="78" width="100" height="22" fill={kind === 'dark' ? '#1E2029' : '#C7DDB5'} />
      {kind === 'good' && <Figure x={50} y={60} s={1.25} />}
      {kind === 'far' && <Figure x={70} y={78} s={0.38} />}
      {kind === 'blurry' && <Figure x={50} y={60} s={1.25} blur />}
      {kind === 'dark' && (
        <g opacity="0.35">
          <Figure x={50} y={60} s={1.25} />
        </g>
      )}
      {kind === 'group' && (
        <>
          <Figure x={22} y={64} s={0.8} />
          <Figure x={50} y={64} s={0.8} />
          <Figure x={78} y={64} s={0.8} />
        </>
      )}
    </svg>
  );
};

const AVOID: { kind: Kind; label: string }[] = [
  { kind: 'far', label: 'Too far away' },
  { kind: 'blurry', label: 'Blurry' },
  { kind: 'dark', label: 'Too dark' },
  { kind: 'group', label: 'Many people' },
];

export const PhotoGuide: React.FC = () => (
  <div
    style={{
      marginTop: '0.6rem',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-md)',
      padding: '0.7rem',
      display: 'grid',
      gridTemplateColumns: 'minmax(90px, 130px) 1fr',
      gap: '0.75rem',
      alignItems: 'start',
    }}
  >
    <div>
      <Sample kind="good" />
      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-success, #1a7f37)', marginTop: 4, textAlign: 'center' }}>
        ✓ Best photo
      </div>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: 0 }}>
      <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.8rem', lineHeight: 1.5 }}>
        <li>One child, looking at the camera</li>
        <li>Face clearly visible, in sharp focus</li>
        <li>Head to waist, or full body, filling most of the photo</li>
        <li>Good daylight, no sunglasses or face cover</li>
      </ul>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.35rem' }}>
        {AVOID.map((a) => (
          <div key={a.kind}>
            <Sample kind={a.kind} />
            <div style={{ fontSize: '0.68rem', color: 'var(--color-text-secondary)', textAlign: 'center', marginTop: 2 }}>
              ✗ {a.label}
            </div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>
        We gently brighten and sharpen your photo automatically before making the pictures.
      </div>
    </div>
  </div>
);
