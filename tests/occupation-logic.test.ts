import { describe, expect, it } from 'vitest';
import { MASTER_VISUAL, MASTER_PANELS, OCCUPATION_LOGIC_RULE } from '../src/data/comicDesign';
import { STORYBOOK_IMAGE_STYLE, ultraHdPanelPrompt, type StoryboardPanel } from '../src/data/storyboardFlow';
import { PICTURE_RULES } from '../src/data/storybookEngine';
import { FACE_RULE } from '../src/engines/film/promptAssembler';
const panel=(kind:StoryboardPanel['kind'])=>({kind,title:'Doctor',paragraph:'Ram treats a human patient in hospital.',scene:'adult Ram doctor with human patient in hospital',outfit:'white doctor coat',dialogue:'You will feel better.'} as StoryboardPanel);
describe('occupation logic',()=>{
 it('doctor human, vet animals, teacher students, police public',()=>{
  for(const w of ['Doctor treats HUMAN patients only','NEVER animal patients','Veterinarian treats animal patients','Teacher teaches human students','Police/Firefighter help/protect the public','never as illogical patient/client/student']) expect(OCCUPATION_LOGIC_RULE).toContain(w);
 });
 it('all prompt paths carry it, no blanket talking animals',()=>{
  for(const s of [MASTER_VISUAL,MASTER_PANELS,STORYBOOK_IMAGE_STYLE,PICTURE_RULES,FACE_RULE]){expect(s).toContain('OCCUPATION LOGIC');expect(s).not.toContain('talking animals together');}
  for(const k of ['chapter','cover','back'] as const) expect(ultraHdPanelPrompt({panel:panel(k),ultraIndex:1,storyPages:15,childName:'Ram',gender:'boy'})).toContain('NEVER animal patients');
 });
});
