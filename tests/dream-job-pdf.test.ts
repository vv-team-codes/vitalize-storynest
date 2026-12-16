import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'fs';
import { DREAM_JOBS } from '../src/data/dreamJobs';
import { buildDreamJobPdf } from '../src/engines/dreamJobPdf';

// Minimal browser stubs: Image reports a fixed size, canvas returns a
// real 1x1 JPEG so the PDF embeds valid DCT data.
const JPEG_1PX =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==';

beforeAll(() => {
  (globalThis as any).Image = class {
    width = 630;
    height = 840;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_v: string) {
      queueMicrotask(() => this.onload && this.onload());
    }
  };
  (globalThis as any).document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ fillStyle: '', fillRect: () => {}, drawImage: () => {} }),
      toDataURL: () => JPEG_1PX,
    }),
  };
});

describe('Dream Job PDF builder', () => {
  it('builds a 12-page A4 PDF: front cover + 10 story + back cover, own cover images', async () => {
    const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
    const blob = await buildDreamJobPdf(doctor, 'Rithvik', 'boy', Array(10).fill(JPEG_1PX), { coverImage: JPEG_1PX, backCoverImage: JPEG_1PX });
    const buf = Buffer.from(await blob.arrayBuffer());
    const text = buf.toString('latin1');
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Count 12');
    expect(text).toContain('/MediaBox [0 0 595.28 841.89]');
    expect(text).toContain('Helvetica-Bold');
    expect(text).toContain('Helvetica-Oblique');
    expect(text).toContain('Little Dreamer to');
    expect(text).not.toContain('Dedication');
    expect(text).not.toContain('About the Author');
    // 10 story pictures + own front cover + own back cover.
    expect(text.match(/\/Subtype \/Image/g)).toHaveLength(12);
    expect(text).toContain('Book page 11 of 12');
    expect(text).toContain('READY TO DREAM WITH');
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    // Keep a copy for manual page-by-page checking when run locally.
    if (process.env.DREAM_PDF_OUT) {
      const { writeFileSync } = await import('fs');
      writeFileSync(process.env.DREAM_PDF_OUT, buf);
    }
    expect(readFileSync).toBeTruthy();
  });
});
