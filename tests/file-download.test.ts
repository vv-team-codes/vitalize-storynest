import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// 25 Dec 2026: PDF would not download in the Android in-app browser.
// Detached-anchor clicks + 4s revoke + async gesture loss. Guard the fix.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('robust file download', () => {
  it('anchor is attached to the DOM and URL is not revoked quickly', () => {
    const engine = read('src/engines/fileDownload.ts');
    expect(engine).toContain('document.body.appendChild(a)');
    expect(engine).not.toContain('revokeObjectURL');
    expect(engine).toContain('navigator.share');
    expect(engine).toContain('window.open');
  });

  it('storybook pages keep a persistent tap-to-download link', () => {
    for (const page of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      const src = read(page);
      expect(src).toContain('ReadyFileDownload');
      expect(src).toContain('prepareDownload(blob');
      expect(src).not.toContain('revokeObjectURL(url), 4000');
    }
  });

  it('ZIP / storyboard / per-picture downloads offer a persistent link', () => {
    const src = read('src/components/common/HdImageDownloads.tsx');
    expect(src).toContain('ReadyFileDownload');
    expect(src).toContain('buildZipBlob');
    const zip = read('src/engines/hdImageDownload.ts');
    expect(zip).toContain('document.body.appendChild(a)');
    expect(zip).not.toContain('revokeObjectURL(url), 4000');
  });
});
