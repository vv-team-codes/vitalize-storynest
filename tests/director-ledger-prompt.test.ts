import { describe, it, expect } from 'vitest';
import { planShots, styleFromPrompt, shotPrompt, detectTimeOfDay } from '../src/engines/film/cinematicDirector';
import { buildEntry, continuityDirective, continuityStatus } from '../src/engines/film/continuityLedger';
import { assemble, buildClipPrompt, stripDialogue, PROMPT_LIMIT } from '../src/engines/film/promptAssembler';
import { createProfile, continuityLock, profilesInScene, detectGender } from '../src/engines/film/characterProfile';

const scenes = [
  { index: 0, text: 'A man walks toward a red door in the old village at sunset.' },
  { index: 1, text: 'He keeps walking and reaches the red door.', dialogue: 'Is anyone home?' },
  { index: 2, text: 'He opens the door and enters the room.' },
];

describe('cinematic director', () => {
  const plans = planShots(scenes, styleFromPrompt('a mystery at night'));
  it('opens with an establishing shot and never repeats shot size back-to-back', () => {
    expect(plans[0].shot).toMatch(/establishing/);
    for (let i = 1; i < plans.length; i++) expect(plans[i].shot).not.toBe(plans[i - 1].shot);
  });
  it('keeps time of day continuous unless a scene changes it', () => {
    expect(plans.every((p) => p.timeOfDay === 'golden hour')).toBe(true);
    expect(detectTimeOfDay('under the stars')).toBe('night');
  });
  it('gives every movement a motivation', () => {
    plans.forEach((p) => expect(p.motivation.length).toBeGreaterThan(5));
    expect(shotPrompt(plans[0]).length).toBeLessThan(420);
  });
});

describe('continuity ledger (walk → reach door → open door)', () => {
  const plans = planShots(scenes, styleFromPrompt('village'));
  const e0 = buildEntry({ sceneIndex: 0, sceneText: scenes[0].text, plan: plans[0], appearance: 'lock' });
  const e1 = buildEntry({ sceneIndex: 1, sceneText: scenes[1].text, dialogue: scenes[1].dialogue, plan: plans[1], appearance: 'lock', prev: e0 });
  it('tracks environment and action', () => {
    expect(e0.environment).toContain('old village');
    expect(e0.action).toMatch(/walks/);
    expect(e1.environment).toBe(e0.environment); // inherited: same place
  });
  it('directive tells the next shot to continue from the previous state', () => {
    const d = continuityDirective(e0, e1);
    expect(d).toMatch(/CONTINUES directly/);
    expect(d).toMatch(/Same location/);
  });
  it('carries unresolved dialogue forward', () => {
    expect(e1.unresolved).toMatch(/Is anyone home/);
  });
  it('reports continuity honestly', () => {
    expect(continuityStatus({ ...e1, startFrameSource: 'identity+continuity still' })).toBe('linked');
    expect(continuityStatus({ ...e1, startFrameSource: 'text-to-video' })).toBe('unlinked');
    expect(continuityStatus(e1)).toBe('pending');
  });
});

describe('prompt assembly', () => {
  it('never sends dialogue text to the video model', () => {
    const p = buildClipPrompt({ styleLine: 's', identityLock: '', continuity: 'c', scene: 'Hero waves and says aloud: "Hello friends, let us go!" then smiles.', shot: 'wide', hasAudio: false });
    expect(p).not.toMatch(/Hello friends/);
    expect(p).toMatch(/No on-screen text/);
    expect(stripDialogue('She whispers: we are safe. Then runs.')).not.toMatch(/we are safe/);
  });
  it('stays under the provider limit and keeps fixed parts', () => {
    const p = assemble([{ text: 'LOCK '.repeat(40), priority: 0, fixed: true }, { text: 'scene words '.repeat(200), priority: 1 }, { text: 'style '.repeat(200), priority: 4 }]);
    expect(p.length).toBeLessThanOrEqual(PROMPT_LIMIT);
    expect(p.startsWith('LOCK')).toBe(true);
  });
});

describe('character identity profiles', () => {
  it('uses the correct gender (old server lock always said "boy")', () => {
    const g = createProfile({ name: 'Mia', notes: { character: 'Mia — a girl about 6 years old; hair: long black braids; skin: medium brown skin' }, referenceImage: 'data:image/jpeg;base64,AAA' });
    expect(g.gender).toBe('girl');
    expect(g.traits.age).toBe('about 6 years old');
    expect(g.voice).toBe('luna');
    const lock = continuityLock([g]);
    expect(lock).toMatch(/Mia \(girl/);
    expect(lock).not.toMatch(/\bboy\b/);
    expect(g.locked).toBe(true);
  });
  it('picks Tamil voices for Tamil films', () => {
    expect(createProfile({ name: 'Arun', notes: { character: 'a boy' }, language: 'ta' }).voice).toBe('ta_male');
  });
  it('only locks characters present in a scene (no identity mixing)', () => {
    const hero = createProfile({ name: 'Mia', notes: { character: 'girl' } });
    const gran = createProfile({ name: 'Grandma Rose', role: 'supporting', notes: { character: 'an old woman' } });
    expect(profilesInScene([hero, gran], 'Mia runs to the park').map((p) => p.name)).toEqual(['Mia']);
    expect(profilesInScene([hero, gran], 'Mia hugs Grandma Rose').length).toBe(2);
    expect(detectGender('an old woman')).toBe('woman');
  });
});

describe('face visibility rule', () => {
  it('every clip and still prompt forbids masks and hero look-alikes', async () => {
    const { buildStillPrompt } = await import('../src/engines/film/promptAssembler');
    const clip = buildClipPrompt({ styleLine: 's'.repeat(400), identityLock: '', continuity: 'c'.repeat(400), scene: 'x '.repeat(400), shot: 'wide', hasAudio: false });
    const still = buildStillPrompt({ identity: 'id', continuity: 'c', scene: 'scene', shot: 'wide', hasPrevFrame: true });
    for (const p of [clip, still]) { expect(p).toMatch(/no mask/); expect(p).toMatch(/never copies of the hero/); }
  });
});
