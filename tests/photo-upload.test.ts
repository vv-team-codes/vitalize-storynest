import { describe, expect, it } from 'vitest';
import {
  MAX_PHOTO_BYTES,
  PHOTO_UPLOAD_MIN_VISIBLE_MS,
  photoUploadPhaseLabel,
  photoUploadRemainingMs,
  validatePhotoFile,
} from '../src/components/common/photoUploadState';
import { inferGenderFromText } from '../src/data/superheroes';

describe('photo upload feedback', () => {
  it('labels uploading then processing phases', () => {
    expect(photoUploadPhaseLabel('uploading')).toBe('Uploading photo…');
    expect(photoUploadPhaseLabel('processing')).toBe('Processing photo…');
    expect(photoUploadPhaseLabel('idle')).toBe('');
  });

  it('keeps the busy state visible for a short minimum', () => {
    expect(PHOTO_UPLOAD_MIN_VISIBLE_MS).toBe(800);
    expect(photoUploadRemainingMs(1000, 1000)).toBe(800);
    expect(photoUploadRemainingMs(1000, 1500)).toBe(300);
    expect(photoUploadRemainingMs(1000, 1800)).toBe(0);
    expect(photoUploadRemainingMs(1000, 5000)).toBe(0);
  });

  it('auto-recognises boy/girl from the picture description', () => {
    expect(inferGenderFromText('A 5-year-old girl with curly black hair smiles.')).toBe('girl');
    expect(inferGenderFromText('A 7-year-old boy in a blue shirt; his sister stands behind.')).toBe('boy');
    expect(inferGenderFromText('She is holding a kite.')).toBe('girl');
    expect(inferGenderFromText('A child in a garden.')).toBeNull();
    expect(inferGenderFromText('')).toBeNull();
  });

  it('rejects non-picture and oversized files before uploading', () => {
    expect(validatePhotoFile({ type: 'image/jpeg', size: 1024 })).toBeNull();
    expect(validatePhotoFile({ type: 'image/png', size: MAX_PHOTO_BYTES })).toBeNull();
    expect(validatePhotoFile({ type: 'application/pdf', size: 1024 })?.title).toBe('That is not a picture');
    expect(validatePhotoFile({ type: 'image/jpeg', size: MAX_PHOTO_BYTES + 1 })?.title).toBe('Picture too big');
  });
});
