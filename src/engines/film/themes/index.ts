// DORMANT THEME PACKS — research/build only.
//
// Not wired into the UI. Earth Defender is the only live theme.
// Nothing in the app imports this file: CineStudioPage builds only
// buildEarthDefender from ../cineScript, and these eleven packs are
// not registered in any studio list, route or picker. They exist so
// each theme's full Production Structure v2 prompt pack is written,
// type-checked and ready in code for the day the owner approves
// enabling it — enabling one is a deliberate, separate change.
//
// Every pack follows the same contract as Earth Defender
// (../cineScript): buildX(hero: CineHero): CineScript with 8
// single-shot clips (15/8/7/15/15/5/10/15 = 90s), the hero speaking
// exactly two lines, two supporting characters with one line each,
// storyteller narration in the other windows, and narration/title
// never sent to the video model.

export { buildOceanGuardian } from './oceanGuardian';
export { buildJungleProtector } from './jungleProtector';
export { buildStarDefender } from './starDefender';
export { buildDinoRanger } from './dinoRanger';
export { buildPirateCaptain } from './pirateCaptain';
export { buildKnightKingdom } from './knightKingdom';
export { buildArcticRescuer } from './arcticRescuer';
export { buildDesertFalcon } from './desertFalcon';
export { buildMountainSkyRanger } from './mountainSkyRanger';
export { buildFirefighterHero } from './firefighterHero';
export { buildCrystalWizard } from './crystalWizard';
