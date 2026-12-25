import { describe, expect, it } from 'vitest';
import { buildStoryBrief, planHybridChapters, storyRepetitionProblems } from '../src/data/hybridStory';
import { chapterReply, storyboardPrompt, storyboardPlan, ultraHdPanels, ultraHdPanelPrompt, chapterAges } from '../src/data/storyboardFlow';
describe('Sir feedback 25 Dec', () => {
  it('no repeated proud/reply dialogue in Lawyer book', () => {
    const ch = planHybridChapters(buildStoryBrief({ storyType:'career', templateId:'lawyer_journey', chapterCount:15, characterName:'Ram' }));
    const replies = ch.map((c,i)=>chapterReply({paragraph:c.paragraph,scene:c.scene} as any,i)?.line).filter(Boolean);
    expect(new Set(replies).size).toBe(replies.length);
    expect(replies.join(' ')).not.toContain('proud of you');
    expect(storyRepetitionProblems(ch)).toEqual([]);
  });
  it('age grows visibly child to adult 30 in storyboard+HD', () => {
    expect(chapterAges(15)[0]).toBeLessThan(11); expect(chapterAges(15)[14]).toBe(30);
    const ch = planHybridChapters(buildStoryBrief({ storyType:'career', templateId:'lawyer_journey', chapterCount:15, characterName:'Ram' }));
    const panels = ultraHdPanels([{kind:'cover',age:30,title:'Ram',paragraph:'x',scene:'court',outfit:'black coat',footer:''},...ch.map(c=>({kind:'chapter',age:c.age,title:c.heading,paragraph:c.paragraph,scene:c.scene,outfit:c.outfit,footer:'',dialogue:c.dialogue}))] as any,15);
    const sb = storyboardPrompt({ plan: storyboardPlan(15), childName:'Ram', gender:'boy', panels: panels.slice(0, storyboardPlan(15).panels) });
    expect(sb).toContain('AGE 1/15'); expect(sb).toContain('AGE 15/15'); expect(sb).toContain('adult ~30');
    const hdLast = ultraHdPanelPrompt({ panel: panels[15], ultraIndex:15, storyPages:15, childName:'Ram', gender:'boy' });
    expect(hdLast).toContain('AGE STAGE 15/15'); expect(hdLast).toContain('RESEMBLANCE TEST'); expect(hdLast.length).toBeLessThanOrEqual(3800);
  });
});
