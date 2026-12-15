import { describe, it, expect } from 'vitest';
import {
  DREAM_JOBS,
  DREAM_JOB_GROUPS,
  DREAM_STAGES,
  FEATURED_JOB_IDS,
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

  it('has 9 age stages from Grade 3 age 9 to dream job age 27', () => {
    expect(DREAM_STAGES).toHaveLength(9);
    expect(DREAM_STAGES[0]).toEqual({ stage: 'Grade 3', age: 9, heading: 'The Dream Begins' });
    expect(DREAM_STAGES[8].age).toBe(27);
    expect(DREAM_STAGES.map((s) => s.age)).toEqual([9, 11, 14, 16, 18, 21, 24, 26, 27]);
  });

  it('writes a story paragraph with the child name on every stage', () => {
    const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
    for (let i = 0; i < 9; i++) {
      const text = dreamStoryParagraph(doctor, i, 'Rithvik', 'boy');
      expect(text.length).toBeGreaterThan(120);
    }
    expect(dreamStoryParagraph(doctor, 0, 'Rithvik', 'boy')).toContain('Rithvik');
    expect(dreamStoryParagraph(doctor, 8, 'Rithvik', 'boy')).toContain('Doctor');
  });

  it('prompts keep the reference face age-appropriately, no watermark', () => {
    const lawyer = DREAM_JOBS.find((j) => j.id === 'lawyer')!;
    const prompt = dreamStagePrompt(lawyer, 8, 'girl');
    expect(prompt).toContain('same person as the reference photo');
    expect(prompt).toContain('age 27');
    expect(prompt).toContain('no watermark');
  });
});
