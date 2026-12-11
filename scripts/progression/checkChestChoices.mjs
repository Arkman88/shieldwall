import { strictEqual, deepStrictEqual, ok } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { createChestOffer } = load('src/game/progression/createChestOffer.ts')
const { generateChestCards } = load('src/game/progression/generateChestCards.ts')
const { validateChestOffer } = load('src/game/progression/validateChestOffer.ts')
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const plain = value => JSON.parse(JSON.stringify(value))

for (const factionId of ['nvidra', 'indeks']) {
  for (const level of [1, 10, 50]) {
    for (const extraChoices of [0, 1, 20]) {
      const offer = createChestOffer({ factionId, level, extraChoices })

      ok(validateChestOffer(offer))
      ok(offer.entries.every(({ count }) => count >= 1 && count <= 2))
      for (let seed = 0; seed < 200; seed++) {
        const input = { factionId, level, seed, chestId: `sample:${seed}`, offer }
        const cards = generateChestCards(input)

        strictEqual(cards.length, offer.cardCount)
        strictEqual(new Set(cards.map(({ classId }) => classId)).size, cards.length)
        deepStrictEqual(plain(generateChestCards(input)), plain(cards))
      }
    }
  }
}
const legacyOffer = { cardCount: 3, entries: [
  { classId: 'spearman', rarity: 'common', count: 4, chance: .5 },
  { classId: 'archer', rarity: 'common', count: 4, chance: .5 }
] }
const game = createProgressionGame({ save: createPlayerSave() })

ok(validateChestOffer(legacyOffer))
strictEqual(validateChestOffer({ ...legacyOffer, uniqueClasses: true }), false)
strictEqual(validateChestOffer({ ...legacyOffer, uniqueClasses: 'true' }), false)
game.selectFaction('nvidra')
for (const chest of game.progress().chests.slice(0, 2)) {
  chest.seed = 1
  chest.offer = structuredClone(legacyOffer)
  chest.cards = generateChestCards({ factionId: 'nvidra', level: 1, seed: 1, chestId: chest.id, offer: legacyOffer })
  deepStrictEqual(plain(chest.cards.map(({ classId }) => classId)), ['spearman', 'spearman', 'archer'])
}
game.chooseCard(game.progress().chests[0].id, game.progress().chests[0].cards[0].id)
{
  const originalChosen = JSON.stringify(game.progress().chests[0])
  const originalArmy = JSON.stringify(game.roster())
  const restored = createProgressionGame({ save: parsePlayerSave(serializePlayerSave(game.save)) })
  const unopened = restored.progress().chests[1]
  const checkpoint = serializePlayerSave(restored.save)

  strictEqual(JSON.stringify(restored.progress().chests[0]), originalChosen)
  strictEqual(JSON.stringify(restored.roster()), originalArmy)
  strictEqual(new Set(unopened.cards.map(({ classId }) => classId)).size, unopened.cards.length)
  strictEqual(unopened.cards.length, 2, 'An old two-class pool cannot offer three distinct cards')
  ok(unopened.cards.every(({ count }) => count === 4), 'Historical offer quantities are preserved')
  strictEqual(serializePlayerSave(createProgressionGame({ save: parsePlayerSave(checkpoint) }).save), checkpoint)
}
console.log('PASS 3600 seeded offers: unique choices, reduced recruitment, capped extra choices, determinism; legacy duplicate repair preserves chosen rewards/army and survives reload')
