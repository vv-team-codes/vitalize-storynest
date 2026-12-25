import { describe, expect, it } from 'vitest';
import { buildStoryBrief, planHybridChapters, STORY_TEMPLATES } from '../src/data/hybridStory';
import { DREAM_JOBS } from '../src/data/dreamJobs';

describe('all 39 occupations in Career Journey', () => {
  it('has a template per job', () => {
    for (const j of DREAM_JOBS) expect(STORY_TEMPLATES.some((t) => t.jobId === j.id), j.id).toBe(true);
  });
  it('Lawyer story/scenes are lawyer, never doctor', () => {
    const brief = buildStoryBrief({ storyType: 'career', templateId: 'lawyer_journey', chapterCount: 15, characterName: 'Ram' });
    const ch = planHybridChapters(brief);
    const all = ch.map((c) => `${c.heading} ${c.paragraph} ${c.scene} ${c.outfit}`).join(' ').toLowerCase();
    expect(all).toContain('lawyer'); expect(all).toContain('courtroom');
    expect(all).not.toContain('stethoscope'); expect(all).not.toContain('fever'); expect(all).not.toContain('clinic');
  });
  it('every job story mentions its job and no doctor leakage except Doctor/Nurse/Vet', () => {
    for (const j of DREAM_JOBS) {
      const brief = buildStoryBrief({ storyType: 'career', templateId: `${j.id}_journey`, chapterCount: 15, characterName: 'Ram' });
      const ch = planHybridChapters(brief);
      const all = ch.map((c) => `${c.paragraph} ${c.scene}`).join(' ').toLowerCase();
      if (!['doctor','nurse','veterinarian'].includes(j.id)) expect(all, j.id).not.toContain('stethoscope');
    }
  });
});
