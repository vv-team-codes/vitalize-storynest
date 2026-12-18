import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildZipBlob, crc32, dataUrlParts, hdDownloadButtonLabel, hdDownloadReady,
  hdImageFileName, hdImageLabel, hdZipEntries, hdZipFileName,
} from '../src/engines/hdImageDownload';

const jpg = (text: string) => `data:image/jpeg;base64,${Buffer.from(text).toString('base64')}`;

describe('Ultra HD image download (18 Dec 2026)', () => {
  it('button disabled state before Create PDF, ready after', () => {
    expect(hdDownloadReady([])).toBe(false);
    expect(hdDownloadReady([null, null])).toBe(false);
    expect(hdDownloadButtonLabel([null, null]))
      .toBe('Download HD images (available after Create PDF)');
    expect(hdDownloadReady([jpg('a'), null])).toBe(true);
    expect(hdDownloadButtonLabel(Array(7).fill(jpg('x'))))
      .toBe('Download HD images (ZIP, 7 pictures)');
  });

  it('filenames cover/chapters/back in book order', () => {
    expect(hdImageFileName(0, 7)).toBe('cover.jpg');
    expect(hdImageFileName(1, 7)).toBe('chapter-1.jpg');
    expect(hdImageFileName(5, 7)).toBe('chapter-5.jpg');
    expect(hdImageFileName(6, 7)).toBe('back-cover.jpg');
    expect(hdImageLabel(0, 7)).toBe('Cover');
    expect(hdImageLabel(6, 7)).toBe('Back cover');
    expect(hdZipFileName('Ram Kumar')).toBe('Ram-Kumar-HD-images.zip');
  });

  it('zip entries skip unfinished pictures and keep exact bytes', async () => {
    const images = [jpg('cover-bytes'), null, jpg('chapter2'), jpg('back')];
    const entries = hdZipEntries(images);
    expect(entries.map((e) => e.name)).toEqual(['cover.jpg', 'chapter-2.jpg', 'back-cover.jpg']);
    expect(Buffer.from(entries[0].bytes).toString()).toBe('cover-bytes');
    const blob = buildZipBlob(entries);
    const buf = Buffer.from(await blob.arrayBuffer());
    expect(buf.readUInt32LE(0)).toBe(0x04034b50); // local file header
    expect(buf.includes(Buffer.from('cover.jpg'))).toBe(true);
    expect(buf.includes(Buffer.from('back-cover.jpg'))).toBe(true);
    expect(buf.includes(Buffer.from('chapter2'))).toBe(true);
    // End of central directory: entry count 3.
    const eocd = buf.length - 22;
    expect(buf.readUInt32LE(eocd)).toBe(0x06054b50);
    expect(buf.readUInt16LE(eocd + 10)).toBe(3);
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    expect(dataUrlParts('data:image/png;base64,iVBORw==').ext).toBe('png');
  });

  it('wired into hero, occupation and My Creations pages', () => {
    for (const file of ['SuperheroStoryBookPage', 'DreamJobStoryBookPage', 'ProjectsPage']) {
      const src = readFileSync(`src/pages/${file}.tsx`, 'utf8');
      expect(src).toContain('HdImageDownloads');
    }
    const component = readFileSync('src/components/common/HdImageDownloads.tsx', 'utf8');
    expect(component).toContain('Download storyboard');
    expect(component).toContain('disabled={!ready}');
  });
});

import { coverPlacement } from '../src/engines/dreamJobPdf';
import { chapterContents } from '../src/data/storybookEngine';

describe('PDF centering + writer-quality contents (18 Dec 2026)', () => {
  it('picture centred horizontally, face focal point inside box with headroom', () => {
    for (const [iw, ih] of [[1536, 1152], [1152, 1536], [1536, 1024], [800, 1200]]) {
      const boxW = 178; const boxH = 120;
      const place = coverPlacement(iw, ih, boxW, boxH);
      expect(place.w).toBeGreaterThanOrEqual(boxW - 0.01);
      expect(place.h).toBeGreaterThanOrEqual(boxH - 0.01);
      // Horizontally centred: equal crop both sides.
      expect(place.x).toBeCloseTo((boxW - place.w) / 2, 5);
      // No empty edge vertically.
      expect(place.y).toBeLessThanOrEqual(0.01);
      expect(place.y + place.h).toBeGreaterThanOrEqual(boxH - 0.01);
      // Face focal point (38% from image top) visible inside box.
      const faceFromBoxTop = (boxH - (place.y + place.h)) + 0.38 * place.h;
      expect(faceFromBoxTop).toBeGreaterThanOrEqual(0);
      expect(faceFromBoxTop).toBeLessThanOrEqual(boxH);
    }
  });

  it('chapter paragraph has spoken dialogue matching the stage', () => {
    const first = chapterContents({
      childName: 'Ram', role: 'Doctor', age: 8, index: 0, total: 5,
      baseParagraph: 'Ram saw a doctor helping a child. The room was bright and calm.',
    });
    expect(first.paragraph).toContain('"One day, that will be me," Ram whispered');
    const last = chapterContents({
      childName: 'Ram', role: 'Doctor', age: 30, index: 4, total: 5,
      baseParagraph: 'Ram helped everyone in the clinic. The day ended with smiles.',
    });
    expect(last.paragraph).toContain('Your dream can come true too');
    for (const c of [first, last]) {
      const count = (c.paragraph.match(/[.!?]+["']?/g) || []).length;
      expect(count).toBeGreaterThanOrEqual(6);
      expect(count).toBeLessThanOrEqual(9);
    }
  });
});
