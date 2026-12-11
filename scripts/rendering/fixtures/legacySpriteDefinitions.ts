import { type UnitSpriteDefinition } from '../../../src/core/types/unitSpriteDefinition'

// Test-only frame metadata: no artwork is loaded or shipped with the game.
// Both cavalry sheets use the same 320px body normalization as the pedestrian assets.
const CAVALRY_SPRITE_SIZE = 4.275 * 1.5

export const legacySpriteDefinitions: Record<'rus-swordsman-sprite' | 'rus-archer-sprite' | 'rus-spearman-sprite' | 'rus-healer-sprite' | 'rus-axeman-sprite' | 'rus-light-cavalry-sprite' | 'rus-heavy-cavalry-sprite' | 'rus-pikeman-sprite', UnitSpriteDefinition> = {
  'rus-swordsman-sprite': {
    assetId: 'swordsman',
    frameFiles: ['01_idle.png', '02_ready.png', '03_attack_windup.png', '04_attack_strike.png', '05_attack_followthrough.png', '06_recover.png', '07_hit_reaction.png', '08_block.png', '09_walk_01.png', '10_walk_02.png', '11_walk_03.png', '12_walk_04.png', '13_walk_05.png', '14_walk_06.png', '15_walk_07.png', '16_walk_08.png'],
    size: 3,
    idle: 0,
    walk: [8, 9, 10, 11, 12, 13, 14, 15],
    walkFrameSeconds: .1,
    attack: [1, 2, 3, 4, 5],
    attackFrameSeconds: .085,
    hit: [6],
    hitFrameSeconds: .18,
    block: 7
  },
  'rus-archer-sprite': {
    assetId: 'archer',
    frameFiles: ['walk_01.png', 'walk_02.png', 'walk_03.png', 'walk_04.png', 'walk_05.png', 'walk_06.png', 'walk_07.png', 'walk_08.png', 'attack_01.png', 'attack_02.png', 'attack_03.png', 'attack_04.png', 'attack_05.png', 'attack_06.png', 'attack_07.png', 'attack_08.png', 'hit_01.png', 'hit_02.png', 'hit_03.png', 'hit_04.png', 'hit_05.png', 'hit_06.png'],
    size: 3.6,
    idle: 0,
    walk: [0, 1, 2, 3, 4, 5, 6, 7],
    walkFrameSeconds: .1,
    attack: [8, 9, 10, 11, 12, 13, 14, 15],
    attackFrameSeconds: .075,
    hit: [16, 17, 18, 19, 20, 21],
    hitFrameSeconds: .06
  },
  'rus-spearman-sprite': {
    assetId: 'spearman',
    frameFiles: ['walk_01.png', 'walk_02.png', 'walk_03.png', 'walk_04.png', 'walk_05.png', 'walk_06.png', 'walk_07.png', 'walk_08.png', 'attack_01.png', 'attack_02.png', 'attack_03.png', 'attack_04.png', 'attack_05.png', 'attack_06.png', 'attack_07.png', 'attack_08.png', 'hit_01.png', 'hit_02.png', 'hit_03.png', 'hit_04.png', 'hit_05.png', 'hit_06.png'],
    size: 4.275,
    idle: 0,
    walk: [0, 1, 2, 3, 4, 5, 6, 7],
    walkFrameSeconds: .1,
    attack: [8, 9, 10, 11, 12, 13, 14, 15],
    attackFrameSeconds: .07,
    hit: [16, 17, 18, 19, 20, 21],
    hitFrameSeconds: .06
  },
  'rus-healer-sprite': {
    assetId: 'healer',
    frameFiles: ['walk_01.png', 'walk_02.png', 'walk_03.png', 'walk_04.png', 'walk_05.png', 'walk_06.png', 'walk_07.png', 'walk_08.png', 'heal_01.png', 'heal_02.png', 'heal_03.png', 'heal_04.png', 'heal_05.png', 'heal_06.png', 'heal_07.png', 'heal_08.png', 'hit_01.png', 'hit_02.png', 'hit_03.png', 'hit_04.png', 'hit_05.png', 'hit_06.png'],
    size: 4.275,
    idle: 0,
    walk: [0, 1, 2, 3, 4, 5, 6, 7],
    walkFrameSeconds: .1,
    attack: [0],
    attackFrameSeconds: .16,
    hit: [16, 17, 18, 19, 20, 21],
    hitFrameSeconds: .06,
    heal: { frames: [8, 9, 10, 11, 12, 13, 14, 15], frameSeconds: .085 }
  },
  'rus-axeman-sprite': {
    assetId: 'axeman',
    frameFiles: ['walk_01.png', 'walk_02.png', 'walk_03.png', 'walk_04.png', 'walk_05.png', 'walk_06.png', 'walk_07.png', 'walk_08.png', 'attack_01.png', 'attack_02.png', 'attack_03.png', 'attack_04.png', 'attack_05.png', 'attack_06.png', 'hit_01.png', 'hit_02.png', 'hit_03.png', 'hit_04.png', 'hit_05.png', 'hit_06.png'],
    size: 4.275,
    idle: 0,
    walk: [0, 1, 2, 3, 4, 5, 6, 7],
    walkFrameSeconds: .1,
    attack: [8, 9, 10, 11, 12, 13],
    attackFrameSeconds: .085,
    hit: [14, 15, 16, 17, 18, 19],
    hitFrameSeconds: .06
  },
  'rus-light-cavalry-sprite': {
    assetId: 'light-cavalry',
    frameFiles: ['walk_01.png', 'walk_02.png', 'walk_03.png', 'walk_04.png', 'walk_05.png', 'walk_06.png', 'walk_07.png', 'walk_08.png', 'attack_01.png', 'attack_02.png', 'attack_03.png', 'attack_04.png', 'attack_05.png', 'attack_06.png', 'attack_07.png', 'attack_08.png', 'hit_01.png', 'hit_02.png', 'hit_03.png', 'hit_04.png', 'hit_05.png', 'hit_06.png', 'hit_07.png', 'hit_08.png'],
    size: CAVALRY_SPRITE_SIZE,
    idle: 0,
    walk: [0, 1, 2, 3, 4, 5, 6, 7],
    walkFrameSeconds: .085,
    attack: [8, 9, 10, 11, 12, 13, 14, 15],
    attackFrameSeconds: .07,
    hit: [16, 17, 18, 19, 20, 21, 22, 23],
    hitFrameSeconds: .05
  },
  'rus-heavy-cavalry-sprite': {
    assetId: 'heavy-cavalry',
    frameFiles: ['walk_01.png', 'walk_02.png', 'walk_03.png', 'walk_04.png', 'walk_05.png', 'walk_06.png', 'walk_07.png', 'walk_08.png', 'attack_01.png', 'attack_02.png', 'attack_03.png', 'attack_04.png', 'attack_05.png', 'attack_06.png', 'attack_07.png', 'attack_08.png', 'hit_01.png', 'hit_02.png', 'hit_03.png', 'hit_04.png', 'hit_05.png', 'hit_06.png', 'hit_07.png', 'hit_08.png'],
    size: CAVALRY_SPRITE_SIZE,
    idle: 0,
    walk: [0, 1, 2, 3, 4, 5, 6, 7],
    walkFrameSeconds: .085,
    attack: [8, 9, 10, 11, 12, 13, 14, 15],
    attackFrameSeconds: .07,
    hit: [16, 17, 18, 19, 20, 21, 22, 23],
    hitFrameSeconds: .05
  },
  'rus-pikeman-sprite': {
    assetId: 'pikeman',
    frameFiles: ['walk_01.png', 'walk_02.png', 'walk_03.png', 'walk_04.png', 'walk_05.png', 'walk_06.png', 'walk_07.png', 'walk_08.png', 'attack_01.png', 'attack_02.png', 'attack_03.png', 'attack_04.png', 'attack_05.png', 'attack_06.png', 'attack_07.png', 'attack_08.png', 'hit_01.png', 'hit_02.png', 'hit_03.png', 'hit_04.png', 'hit_05.png', 'hit_06.png', 'hit_07.png', 'hit_08.png'],
    size: 4.275 * 320 / 220,
    idle: 0,
    walk: [0, 1, 2, 3, 4, 5, 6, 7],
    walkFrameSeconds: .1,
    attack: [8, 9, 10, 11, 12, 13, 14, 15],
    attackFrameSeconds: .07,
    hit: [16, 17, 18, 19, 20, 21, 22, 23],
    hitFrameSeconds: .05
  }
}
