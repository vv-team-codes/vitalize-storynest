import { describe, expect, it } from 'vitest';
import { buildStoryBrief, planHybridChapters } from '../src/data/hybridStory';
import { storyboardPlan, ultraHdPanels, ultraHdPanelPrompt, HD_PROMPT_MAX } from '../src/data/storyboardFlow';
describe('HD prompt under Meta limit + career grammar', () => {
  it('lawyer/doctor 15p HD prompts <=3800, bubbles kept, no doctor remnants in lawyer', () => {
    for (const job of ['lawyer','doctor']) {
      const brief = buildStoryBrief({ storyType:'career', templateId:`${job}_journey`, chapterCount:15, characterName:'Ram' } as any);
      const ch = planHybridChapters(brief);
      const text = ch.map(c=>`${c.heading} ${c.paragraph}`).join(' ');
      expect(text).not.toMatch(/watching watching|outside inside|wore the a |Training at .* began|Mina/);
      if (job==='lawyer') expect(text).not.toMatch(/Science Fair|Night Shift|night duty|fever|stethoscope|clinic/i);
      const panels = storyboardPlan(15).panelsList ?? null;
      // build panels via ultraHdPanels from chapter-shaped panels
      const mk=(kind:string,c:any,i:number)=>({kind,title:c?.heading||kind,paragraph:c?.paragraph||'',scene:c?.scene||'ending scene',outfit:c?.outfit||'earned outfit',dialogue:c?.dialogue||'"Hello!"',age:c?.age,emotion:'Wonder',expression:'smile',framing:'medium shot'});
      const all=[mk('cover',ch[14],0),...ch.map((c,i)=>mk('chapter',c,i+1)),mk('back',ch[14],16)];
      all.forEach((panel,i)=>{ const p=ultraHdPanelPrompt({panel:panel as any,ultraIndex:i,storyPages:15,childName:'Ram',gender:'boy'});
        expect(p.length, `${job} ${i}`).toBeLessThanOrEqual(HD_PROMPT_MAX);
        expect(p).toMatch(/NO GARLAND/); expect(p).toMatch(/cartoonistic animation/);
        if(panel.kind==='chapter') expect(p).toMatch(/speech bubble/);
      });
    }
  });
});
