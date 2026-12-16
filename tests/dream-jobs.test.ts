import { describe, it, expect } from 'vitest';
import {
  DREAM_JOBS,
  DREAM_JOB_GROUPS,
  DREAM_STAGES,
  FEATURED_JOB_IDS,
  dreamBookFileName,
  dreamClosingLine,
  dreamStagePrompt,
  dreamStoryParagraph,
} from '../src/data/dreamJobs';

describe('Dream Job Story Book data', () => {
  it('has exactly 39 jobs in 6 groups, including IPS, IAS, Armed Forces, Doctor, Lawyer', () => {
    expect(DREAM_JOBS).toHaveLength(39);
    expect(DREAM_JOB_GROUPS).toHaveLength(6);
    const titles = DREAM_JOBS.map((j) => j.title);
    for (const required of ['Police IPS Officer', 'IAS Officer', 'Armed Forces Officer', 'Doctor', 'Lawyer']) {
      expect(titles).toContain(required);
    }
    expect(new Set(DREAM_JOBS.map((j) => j.id)).size).toBe(39);
    for (const group of DREAM_JOB_GROUPS) {
      expect(DREAM_JOBS.some((j) => j.group === group)).toBe(true);
    }
    for (const id of FEATURED_JOB_IDS) {
      expect(DREAM_JOBS.some((j) => j.id === id)).toBe(true);
    }
  });

  it('has 10 age stages from Grade 3 age 9 to giving back age 28', () => {
    expect(DREAM_STAGES).toHaveLength(10);
    expect(DREAM_STAGES[0]).toEqual({ stage: 'Grade 3', age: 9, heading: 'The Dream Begins' });
    expect(DREAM_STAGES[8].age).toBe(27);
    expect(DREAM_STAGES.map((s) => s.age)).toEqual([9, 11, 14, 16, 18, 21, 24, 26, 27, 28]);
  });

  it('writes a story paragraph with the child name on every stage', () => {
    const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
    for (let i = 0; i < DREAM_STAGES.length; i++) {
      const text = dreamStoryParagraph(doctor, i, 'Rithvik', 'boy');
      expect(text.length).toBeGreaterThan(120);
    }
    expect(dreamStoryParagraph(doctor, 0, 'Rithvik', 'boy')).toContain('Rithvik');
    expect(dreamStoryParagraph(doctor, 8, 'Rithvik', 'boy')).toContain('Doctor');
  });

  it('prompts keep the reference face at the same age, no watermark', () => {
    const lawyer = DREAM_JOBS.find((j) => j.id === 'lawyer')!;
    const prompt = dreamStagePrompt(lawyer, 8, 'girl');
    expect(prompt).toContain('same child as the reference photo');
    expect(prompt).toContain('same age as in the photo');
    expect(prompt).not.toContain('age 27');
    expect(prompt).toContain('no watermark');
  });

  it('names the download "<child name> story book.pdf", sanitised but readable', () => {
    expect(dreamBookFileName('Vijay')).toBe('Vijay story book.pdf');
    expect(dreamBookFileName('Ajay')).toBe('Ajay story book.pdf');
    expect(dreamBookFileName('  Mary   Ann ')).toBe('Mary Ann story book.pdf');
    expect(dreamBookFileName('A/B\\C:D*E?F"G<H>I|J')).toBe('A B C D E F G H I J story book.pdf');
    expect(dreamBookFileName('...')).toBe('Little Dreamer story book.pdf');
    expect(dreamBookFileName('')).toBe('Little Dreamer story book.pdf');
  });

  it('closing line has correct spacing for every job', () => {
    for (const job of DREAM_JOBS) {
      const line = dreamClosingLine(job);
      expect(line).toBe(`Every great ${job.title.toLowerCase()} was once a little dreamer.`);
      expect(line).not.toMatch(/\s{2,}/);
    }
    const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
    expect(dreamClosingLine(doctor)).toBe('Every great doctor was once a little dreamer.');
  });
});
