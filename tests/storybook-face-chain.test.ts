import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { storybookExtraReferences } from '../src/data/storybookImages';
import { FACE_FIRST } from '../src/data/storybookEngine';

// Face consistency = REFERENCE CHAIN (16 Dec 2026). The earlier
// prompt-only "face lock" did not hold the face and the user paid
// ~$5 in test books discovering that. Rule: the face on the first
// page is the face on every page, mechanically — every generated
// image after the first is sent with the original photo PLUS the
// first finished page (identity anchor) PLUS, when one exists, the
// nearest finished page in the same outfit state.
describe('storybook face reference chain', () => {
  // 5 story pages: normal, normal, normal, suit, suit (King shape).
  const outfits = ['normal', 'normal', 'normal', 'suit', 'suit'];
  const outfitOf = (k: number) => outfits[k];
  const page = (n: number) => `data:image/jpeg;base64,PAGE${n}`;

  it('first page uses the original photo only (no extra references)', () => {
    expect(storybookExtraReferences([null, null, null, null, null], 0, outfitOf)).toEqual([]);
  });

  it('every later normal-dress page carries the first page as identity anchor', () => {
    const current = [page(1), null, null, null, null];
    expect(storybookExtraReferences(current, 1, outfitOf)).toEqual([page(1)]);
    const current2 = [page(1), page(2), null, null, null];
    // Anchor first, then nearest same-outfit page — never copy-of-copy only.
    expect(storybookExtraReferences(current2, 2, outfitOf)).toEqual([page(1), page(2)]);
  });

  it('first suit chapter still carries the identity anchor (King face-change point)', () => {
    const current = [page(1), page(2), page(3), null, null];
    expect(storybookExtraReferences(current, 3, outfitOf)).toEqual([page(1)]);
  });

  it('later suit pages carry anchor + nearest suit page, never a normal-dress outfit ref', () => {
    const current = [page(1), page(2), page(3), page(4), null];
    expect(storybookExtraReferences(current, 4, outfitOf)).toEqual([page(1), page(4)]);
  });

  it('front and back covers carry anchor + last suit page', () => {
    const current = [page(1), page(2), page(3), page(4), page(5)];
    expect(storybookExtraReferences(current, current.length, outfitOf)).toEqual([page(1), page(5)]);
  });

  it('Continue-my-storybook: a missing middle page still anchors on page 1', () => {
    const current = [page(1), page(2), null, page(4), page(5)];
    expect(storybookExtraReferences(current, 2, outfitOf)).toEqual([page(1), page(2)]);
  });

  it('occupations stages anchor on the first stage plus nearest earlier stage', () => {
    const current = [page(1), page(2), page(3), null];
    expect(storybookExtraReferences(current, 3, () => 'stage')).toEqual([page(1), page(3)]);
    expect(storybookExtraReferences(current, current.length, () => 'stage')).toEqual([page(1), page(3)]);
  });

  it('FACE_FIRST prompt names the reference chain roles', () => {
    expect(FACE_FIRST).toMatch(/reference 1 \(original photo\)/);
    expect(FACE_FIRST).toMatch(/2 \(face close-up\)/);
    expect(FACE_FIRST).toMatch(/reference 3 \(approved cover\)/);
    expect(FACE_FIRST).not.toMatch(/ignore that face/);
  });

  it('both storybook pages pass the chain for chapters, covers and safe retries', () => {
    for (const file of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      const src = readFileSync(file, 'utf8');
      // Chapters/stages and covers both build extra references via the chain helper.
      expect(src).toContain('storyboard: true'); // one storyboard image, all panels same generation
      expect(src).toMatch(/referenceImage: photo/);
      expect(src).toMatch(/extraReferences: faceCrop \? \[faceCrop\] : undefined/);
      // No prompt-only / nearest-page-only reference logic left behind.
      expect(src).not.toMatch(/extra && extra !== photo \? \[extra\]/);
      // Double-tap cannot start two paid runs.
      expect(src).toMatch(/if \(makingRef\.current\) return/);
    }
  });

  it('image API forwards photo + both extra references to the model', () => {
    const api = readFileSync('api/generate-image-openrouter.js', 'utf8');
    expect(api).toMatch(/extra_references/);
    expect(api).toMatch(/\.slice\(0, 3\)/);
    expect(api).toMatch(/const allRefs = reference \? \[reference\]\.concat\(extraRefs\) : \[\]/);
    expect(api).toMatch(/input_references: allRefs\.map/);
    expect(api).toMatch(/body\.storyboard === true \? 30000 : 6000/);
  });

  it('client sends extra_references only alongside the original photo', () => {
    const client = readFileSync('src/engines/realImage.ts', 'utf8');
    expect(client).toMatch(/extra_references: req\.extraReferences/);
    expect(client).toMatch(/\.slice\(0, 3\)/);
  });
});
