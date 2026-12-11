import { strictEqual, deepStrictEqual, throws, ok } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { createTalentProgression } = load('src/game/talents/createTalentProgression.ts')
const { validateLearnedTalents } = load('src/game/talents/validateLearnedTalents.ts')
const nodes = JSON.parse(readFileSync('src/game/talents/talentGraphDraft.json', 'utf8'))
const catalog = new Map(nodes.map(node => [node.id, node]))
const original = JSON.stringify(nodes)
const progress = { hero: { level: 6, xp: 17, talentPoints: 5, levelHistory: [] }, talents: [] }
const commands = createTalentProgression({ progress, nodes })
const root = catalog.get('hero')

strictEqual(catalog.size, nodes.length)
strictEqual(root.connectedNodeIds.length, 4)
for (const node of nodes) {
  for (const neighbor of node.connectedNodeIds) {
    ok(catalog.has(neighbor), `${node.id}: missing ${neighbor}`)
    ok(catalog.get(neighbor).connectedNodeIds.includes(node.id), `${node.id}: asymmetric edge`)
  }
}
for (const baseId of root.connectedNodeIds) {
  const directions = catalog.get(baseId).connectedNodeIds.filter(id => id !== 'hero')

  strictEqual(directions.length, 2)
  for (const directionId of directions) {
    strictEqual(catalog.get(directionId).connectedNodeIds.filter(id => id !== baseId).length, 2)
  }
}
ok(validateLearnedTalents({ learnedIds: nodes.filter(node => node.id !== 'hero').map(node => node.id), nodes }))
ok(validateLearnedTalents({ learnedIds: [], nodes }))
strictEqual(validateLearnedTalents({ learnedIds: ['SWORD-001'], nodes }), false)
strictEqual(validateLearnedTalents({ learnedIds: ['unknown'], nodes }), false)
strictEqual(validateLearnedTalents({ learnedIds: ['hero'], nodes }), false)
strictEqual(validateLearnedTalents({ learnedIds: ['BASE-1', 'BASE-1'], nodes }), false)
throws(() => commands.purchase('SWORD-001'))
throws(() => commands.purchase('hero'))
throws(() => commands.purchase('unknown'))
commands.purchase('BASE-1')
commands.purchase('DIRECTION-1')
commands.purchase('SWORD-001')
strictEqual(progress.hero.talentPoints, 2)
throws(() => commands.purchase('SWORD-001'))
ok(validateLearnedTalents({ learnedIds: progress.talents, nodes }))
commands.reset()
deepStrictEqual(progress.hero, { level: 6, xp: 17, talentPoints: 5, levelHistory: [] })
strictEqual(progress.talents.length, 0)
commands.reset()
strictEqual(progress.hero.talentPoints, 5)
strictEqual(JSON.stringify(nodes), original)
progress.hero.talentPoints = 0
throws(() => commands.purchase('BASE-1'))
console.log(`PASS draft graph: ${nodes.length - 1} talents, symmetric links, reachability, 4/8/16 structure`)
console.log('PASS purchase, rejection, refund, reset idempotency, catalog immutability, learned-subgraph validation')

const { parseTalentCatalog } = load('src/game/talents/parseTalentCatalog.ts')
const { talentCatalog } = load('src/game/talents/talentCatalog.ts')
strictEqual(parseTalentCatalog(talentCatalog).length, 141)
throws(() => parseTalentCatalog([]))
strictEqual(parseTalentCatalog([
  { id: 'hero', name: 'Герой', description: 'Начало', nodeType: 'hero', connectedNodeIds: ['base'] },
  { id: 'base', name: 'Сила', description: 'Описание проекта', nodeType: 'base', connectedNodeIds: ['hero'] },
]).length, 2)
throws(() => parseTalentCatalog([...nodes, nodes[0]]))
throws(() => parseTalentCatalog(nodes.map(node => node.id === 'BASE-1' ? { ...node, id: undefined } : node)))
throws(() => parseTalentCatalog(nodes.map(node => node.id === 'BASE-1' ? { ...node, connectedNodeIds: ['missing'] } : node)))
throws(() => parseTalentCatalog(nodes.map(node => node.id === 'BASE-1' ? { ...node, effect: { stat: 'unknown', value: NaN } } : node)))
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { settleReward } = load('src/game/progression/settleReward.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const game = createProgressionGame({ save: createPlayerSave() })
game.selectFaction('nvidra')
settleReward({ progress: game.progress(), transaction: { id: 'talent-test', xp: 1000, gold: 0, reason: 'test' } })
game.talents().purchase('BASE-1')
game.talents().purchase('DIRECTION-1')
const restored = createProgressionGame({ save: parsePlayerSave(serializePlayerSave(game.save)) })
strictEqual(restored.talentCatalog.length, 141)
strictEqual(restored.progress().talents.join(','), 'BASE-1,DIRECTION-1')
ok(restored.talents().available('SWORD-001'))
restored.talents().reset()
strictEqual(restored.progress().talents.length, 0)
strictEqual(restored.talents().available('SWORD-001'), false)
console.log('PASS real game catalog load, purchases, save round-trip, reset and availability')

const { resolveTalentModifiers } = load('src/game/talents/resolveTalentModifiers.ts')
const { resolveEffectiveStats } = load('src/game/army/resolveEffectiveStats.ts')
const { calculateProgressionDamage } = load('src/simulation/combat/calculateProgressionDamage.ts')
const baseStats = { hp: 100, dmg: 20, speed: 2, range: 2, rate: 1, radius: .4, vision: 12, strength: 10, accuracyBonus: 0, evasionBonus: 0, magicResistance: 10 }
const effective = (learnedIds, classId = 'swordsman') => resolveEffectiveStats({ baseStats, factionModifiers: [], individualModifiers: [], talentModifiers: resolveTalentModifiers({ learnedIds, classId }) })
const learned = ['BASE-1', 'SWORD-001', 'SWORD-002', 'SWORD-003']
const improved = effective(learned)
strictEqual(improved.strength, 15)
ok(Math.abs(improved.dmg - 22) < 1e-10)
ok(Math.abs(improved.rate - 1 / 1.08) < 1e-10)
strictEqual(improved.accuracyBonus, .08)
strictEqual(JSON.stringify(effective([...learned, ...learned])), JSON.stringify(improved))
strictEqual(effective(learned, 'archer').dmg, 20)
strictEqual(effective(learned, 'archer').accuracyBonus, 0)
strictEqual(effective([]).dmg, 20)
strictEqual(effective([]).strength, 10)
const plainDamage = calculateProgressionDamage({ attacker: effective([]), defender: effective([]), rolls: [0, 1, 1, 1] })
const talentDamage = calculateProgressionDamage({ attacker: improved, defender: effective([]), rolls: [0, 1, 1, 1] })
ok(talentDamage.total > plainDamage.total)
ok(talentDamage.hitChance > plainDamage.hitChance)
strictEqual(baseStats.dmg, 20)
console.log('PASS stat talent composition, class isolation, duplicate IDs, reset resolution, real damage formula and immutable base')

const { resolveTalentGold } = load('src/game/talents/resolveTalentGold.ts')
strictEqual(resolveTalentGold({ learnedIds: ['TROPHY-001', 'TROPHY-006'], gold: 100, reason: 'Победа' }), 115)
strictEqual(resolveTalentGold({ learnedIds: ['TROPHY-001', 'TROPHY-001'], gold: 100, reason: 'Победа' }), 105)
strictEqual(resolveTalentGold({ learnedIds: [], gold: 100, reason: 'Победа' }), 100)
strictEqual(resolveTalentGold({ learnedIds: ['TROPHY-001'], gold: 100, reason: 'Уничтожен противник' }), 100)
console.log('PASS victory gold composition, duplicate protection and reset')
const { layoutTalentTree } = load('src/game/talents/layoutTalentTree.ts')
const positions = layoutTalentTree(nodes)
strictEqual(positions.size, 141)
strictEqual(JSON.stringify([...positions]), JSON.stringify([...layoutTalentTree(nodes)]))
for (const [id, position] of positions) {
  for (const [otherId, other] of positions) {
    if (id !== otherId) {
      ok(Math.hypot(position.x - other.x, position.y - other.y) >= 190, `${id}/${otherId}: overlap`)
    }
  }
}
const layoutPoints = [...positions.values()]
const layoutWidth = Math.max(...layoutPoints.map(({ x }) => x)) - Math.min(...layoutPoints.map(({ x }) => x))
const layoutHeight = Math.max(...layoutPoints.map(({ y }) => y)) - Math.min(...layoutPoints.map(({ y }) => y))
ok(layoutWidth <= 6200, 'compact tree width')
ok(layoutHeight >= 2400, 'staggered tree height')
strictEqual(Math.abs(positions.get('DIRECTION-1').y - positions.get('DIRECTION-2').y), 650)
console.log('PASS deterministic full-tree coordinates and minimum node spacing')

const edges = nodes.flatMap(node => node.connectedNodeIds.filter(id => id > node.id).map(id => [node.id, id]))
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
for (const [index, [a, b]] of edges.entries()) {
  for (const [c, d] of edges.slice(index + 1)) {
    if (new Set([a, b, c, d]).size === 4) {
      const pa = positions.get(a), pb = positions.get(b), pc = positions.get(c), pd = positions.get(d)
      const intersects = cross(pa, pb, pc) * cross(pa, pb, pd) < 0 && cross(pc, pd, pa) * cross(pc, pd, pb) < 0

      strictEqual(intersects, false, `crossing: ${a}/${b} and ${c}/${d}`)
    }
  }
}
for (const node of nodes.filter(node => node.nodeType === 'terminal')) {
  strictEqual(node.connectedNodeIds.length, 1)
}
console.log('PASS complete-tree edge intersection checks and terminal degree')

const { createUnitState } = load('src/simulation/entities/units/createUnitState.ts')
const { tryAttack } = load('src/simulation/combat/tryAttack.ts')
const attackFixture = (extra = {}, count = 0, targetDamage = 0) => {
  const definition = { ...baseStats, dmg: 20, hp: 1000, ...extra }
  const attacker = createUnitState({ id: 1, side: 'blue', kind: 'infantry', x: 0, z: 0, groupId: 1, formationOffset: { x: 0, z: 0 }, definition })
  const target = createUnitState({ id: 2, side: 'red', kind: 'infantry', x: 1, z: 0, groupId: 2, formationOffset: { x: 0, z: 0 }, definition: { ...definition, dmg: 0 } })
  const context = { elapsed: 0, randomState: 1, config: { unitDefinitions: { infantry: definition }, armySetup: { mode: 'prepared', ruleset: 'army-progression-v1' } } }

  attacker.definition = definition
  target.definition = { ...definition, dmg: targetDamage }
  attacker.cooldown = 0
  attacker.talentAttackCount = count
  tryAttack(context, attacker, target)
  return { damage: 1000 - target.hp, attacker, target }
}
const ordinary = attackFixture()
ok(attackFixture({ firstAttackBonus: .2 }).damage > ordinary.damage)
strictEqual(attackFixture({ firstAttackBonus: .2 }, 1).damage, ordinary.damage)
ok(attackFixture({ fifthAttackBonus: .25 }, 4).damage > ordinary.damage)
strictEqual(attackFixture({ fifthAttackBonus: .25 }, 3).damage, ordinary.damage)
const penetration = calculateProgressionDamage({ attacker: { ...baseStats, armorPenetrationRatio: .2 }, defender: { ...baseStats, armor: 100 }, rolls: [0, 1, 1, 1] })
const noPenetration = calculateProgressionDamage({ attacker: baseStats, defender: { ...baseStats, armor: 100 }, rolls: [0, 1, 1, 1] })
ok(penetration.total > noPenetration.total)
ok(penetration.total < plainDamage.total)
console.log('PASS actual tryAttack first/fifth mechanics and partial armor penetration')

const { talentStatEffects } = load('src/game/talents/talentStatEffects.ts')
const { talentEconomyEffects } = load('src/game/talents/talentEconomyEffects.ts')
const { factions } = load('src/data/factions/factions.ts')
const { resolveProgressionBase } = load('src/game/progression/resolveProgressionBase.ts')
for (const node of game.talentCatalog.filter(node => node.id !== 'hero')) {
  ok(node.effects.length > 0, `missing executable effect: ${node.id}`)
}
for (const faction of Object.values(factions)) {
  for (const definition of Object.values(faction.units)) {
    const stats = resolveEffectiveStats({ baseStats: resolveProgressionBase(definition), factionModifiers: [], individualModifiers: [], talentModifiers: resolveTalentModifiers({ learnedIds: Object.keys(talentStatEffects), classId: definition.classId }), technicalStats: { radius: .4, vision: 12 } })

    ok(Object.values(stats).every(value => Number.isFinite(value) && value >= 0))
  }
}
strictEqual(Object.keys(talentStatEffects).length + Object.keys(talentEconomyEffects).length, 140)
console.log('PASS 140/140 executable effect coverage and full-army stat resolution for both factions')
const { tryHeal } = load('src/simulation/combat/tryHeal.ts')
const healerDef = { ...baseStats, heal: 20, healRange: 3, blessingPowerBonus: .1, blessingGuardBonus: .08, blessingDurationBonus: .15 }
const healer = createUnitState({ id: 10, side: 'blue', kind: 'healer', x: 0, z: 0, groupId: 1, formationOffset: { x: 0, z: 0 }, definition: healerDef })
const wounded = createUnitState({ id: 11, side: 'blue', kind: 'infantry', x: 1, z: 0, groupId: 1, formationOffset: { x: 0, z: 0 }, definition: baseStats })
healer.cooldown = 0
wounded.hp = 30
strictEqual(tryHeal(healer, wounded, healerDef), 22)
ok(wounded.talentBlessingSeconds > 4)
ok(wounded.talentBlessingGuard > .08)
const { resolveTalentChestPrice } = load('src/game/talents/resolveTalentChestPrice.ts')
const { resolveTalentRecruitPrice } = load('src/game/talents/resolveTalentRecruitPrice.ts')
strictEqual(resolveTalentChestPrice({ learnedIds: ['SUPPLY-004'], basePrice: 100 }), 97)
strictEqual(resolveTalentRecruitPrice({ learnedIds: ['SUPPLY-003', 'SUPPLY-007'], basePrice: 100 }), 92)
console.log('PASS healing, timed blessing, chest and recruitment discounts')

ok(attackFixture({ armorBreakChance: 1 }).target.talentArmorBreakUntil > 0)
strictEqual(attackFixture({ slowChance: 1 }).target.talentSlowSeconds, 2)
const lethalSave = attackFixture({ dmg: 2000, deathSaveChance: 1 })
strictEqual(lethalSave.target.hp, 1)
strictEqual(lethalSave.target.talentDeathSaveUsed, true)
const counterattack = attackFixture({ blockChance: 1, counterattackBonus: .1 }, 0, 20)
ok(counterattack.attacker.hp < counterattack.attacker.max)
strictEqual(counterattack.target.talentCounterattackUntil, 3)
console.log('PASS on-hit armor debuff, slow, one-use lethal save and bounded counterattack in actual simulation')

const economyGame = createProgressionGame({ save: createPlayerSave() })
economyGame.selectFaction('nvidra')
settleReward({ progress: economyGame.progress(), transaction: { id: 'economy-qa', gold: 0, xp: 250000, reason: 'QA' } })
for (let round = 0; round < 15; round++) {
  for (const node of economyGame.talentCatalog) {
    if (economyGame.talents().available(node.id)) {
      economyGame.talents().purchase(node.id)
    }
  }
}
strictEqual(economyGame.progress().talents.length, 140)
const discountedPrice = economyGame.chestThreshold

settleReward({ progress: economyGame.progress(), transaction: { id: 'economy-gold', gold: discountedPrice, xp: 0, reason: 'QA' } })
createProgressionGame({ save: economyGame.save })
strictEqual(economyGame.progress().wallet.gold, 0)
const valueChest = economyGame.progress().chests.at(-1)
strictEqual(valueChest.recruitBonusPercent, 5)
const chestGold = economyGame.progress().wallet.gold
const chosenCard = valueChest.cards[0]
economyGame.chooseCard(valueChest.id, chosenCard.id)
strictEqual(Object.values(economyGame.roster().units).length, chosenCard.count)
strictEqual(economyGame.progress().wallet.gold, chestGold)
strictEqual('hire' in economyGame, false)
strictEqual('recruitmentPrice' in economyGame, false)
const economySave = parsePlayerSave(serializePlayerSave(economyGame.save))
strictEqual(economySave.factions.nvidra.talents.length, 140)
const resetGame = createProgressionGame({ save: economySave })
resetGame.talents().reset()
parsePlayerSave(serializePlayerSave(resetGame.save))
ok(resetGame.chestThreshold > discountedPrice)
console.log('PASS all 140 purchased, automatic discounted gold chest and chest-only recruitment, boosted chest, save after reset')

for (const [a, b] of edges) {
  const pa = positions.get(a), pb = positions.get(b)
  const length = Math.hypot(pa.x - pb.x, pa.y - pb.y)

  ok(length <= (a === 'hero' || b === 'hero' ? 3400 : a.startsWith('BASE-') || b.startsWith('BASE-') ? 1100 : 700), `long edge: ${a}/${b}`)
  ok(pa.y !== pb.y, `horizontal dependency: ${a}/${b}`)
  for (const [id, point] of positions) {
    if (id !== a && id !== b) {
      const t = Math.max(0, Math.min(1, ((point.x - pa.x) * (pb.x - pa.x) + (point.y - pa.y) * (pb.y - pa.y)) / (length * length)))
      const distance = Math.hypot(point.x - (pa.x + t * (pb.x - pa.x)), point.y - (pa.y + t * (pb.y - pa.y)))

      ok(distance > 36, `edge hits unrelated node: ${a}/${b}/${id}`)
    }
  }
}
console.log('PASS bounded edge lengths, tier ordering and no edges through unrelated nodes')
const { createArmyV1Scenario } = load('src/integration/createArmyV1Scenario.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const scenario = createArmyV1Scenario({ unitsPerClass: 1 })
scenario.playtest.ruleset = 'army-progression-v1'
scenario.learnedTalentsByArmy = { [scenario.blueArmyId]: Object.keys(talentStatEffects) }
const controller = createArmyBattleController(scenario)
controller.prepare()
const simulation = controller.context

ok(simulation.units.some(unit => unit.side === 'blue' && unit.definition.firstAttackBonus > 0))
for (let step = 0; step < 500 && simulation.finished === false; step++) {
  simulationStep(simulation, simulation.config.fixedStep)
  ok(simulation.units.every(unit => Number.isFinite(unit.hp) && Number.isFinite(unit.x) && Number.isFinite(unit.z)))
}
console.log('PASS full catalog through production battle controller and 500 finite simulation steps')
const blueDefinitions = JSON.stringify(simulation.units.filter(unit => unit.side === 'blue').map(unit => unit.definition))
scenario.profile.armies[scenario.blueArmyId].revision++
controller.synchronizeUpgrades()
strictEqual(JSON.stringify(simulation.units.filter(unit => unit.side === 'blue').map(unit => unit.definition)), blueDefinitions)
console.log('PASS talent modifiers survive live roster synchronization without stacking')

const { zoomTalentView } = load('src/game/talents/zoomTalentView.ts')
const zoomView = { x: 2430, y: 450, zoom: .6 }
const anchor = { x: 450, y: 300 }
const nextView = zoomTalentView({ view: zoomView, anchor, delta: -400 })
ok(Math.abs((anchor.x - zoomView.x) / zoomView.zoom - (anchor.x - nextView.x) / nextView.zoom) < 1e-8)
ok(Math.abs((anchor.y - zoomView.y) / zoomView.zoom - (anchor.y - nextView.y) / nextView.zoom) < 1e-8)
console.log('PASS cursor-anchored zoom preserves map position under pointer')
