import { strictEqual, deepStrictEqual, notStrictEqual, ok, throws } from 'node:assert'
import { Scene } from 'three'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { battlefieldMaps } = load('src/data/terrain/battlefieldMaps.ts')
const { campaigns } = load('src/data/campaigns/campaigns.ts')
const { validateBattlefieldMaps } = load('src/game/catalog/validateBattlefieldMaps.ts')
const { validateCampaign } = load('src/game/campaigns/validateCampaign.ts')
const { prepareBattle } = load('src/game/battles/prepareBattle.ts')
const { createHeightMap } = load('src/simulation/world/terrain/createHeightMap.ts')
const { getTerrainHeight } = load('src/simulation/world/terrain/getTerrainHeight.ts')
const { getTerrainSpeedFactor } = load('src/simulation/world/terrain/getTerrainSpeedFactor.ts')
const { getTerrainPathCost } = load('src/simulation/world/terrain/getTerrainPathCost.ts')
const { terrainConfig } = load('src/simulation/world/terrain/terrainConfig.ts')
const { createTerrainGeometry } = load('src/rendering/scene/createTerrainGeometry.ts')
const { createTerrainGrid } = load('src/rendering/scene/createTerrainGrid.ts')
const { createBattlefield } = load('src/rendering/scene/createBattlefield.ts')
const { createResourceManager } = load('src/rendering/resources/resourceManager.ts')
const { createUnitRenderer } = load('src/rendering/units/unitRenderer.ts')
const { createSelectionRenderer } = load('src/rendering/units/createSelectionRenderer.ts')
const { createSimulation } = load('src/simulation/core/createSimulation.ts')
const { createUnitState } = load('src/simulation/entities/units/createUnitState.ts')
const { updateUnitStep } = load('src/simulation/core/updateUnitStep.ts')
const { defaultSimulationConfig } = load('src/game/balance/defaultSimulationConfig.ts')
const { findPath } = load('src/simulation/movement/navigation/findPath.ts')
const { axialToWorld } = load('src/simulation/world/hex/hex.ts')
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { createSimulationRenderView } = load('src/integration/createSimulationRenderView.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { resetSimulation } = load('src/simulation/core/resetSimulation.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const { createBattleTerrain } = load('src/game/terrain/createBattleTerrain.ts')
const map = createBattleTerrain({ mapId: 'border-road' })
const geometry = createTerrainGeometry(map)
const position = geometry.getAttribute('position')
const normals = geometry.getAttribute('normal')
const uv = geometry.getAttribute('uv')
const indices = geometry.getIndex()
const grid = createTerrainGrid(map)
const gridPositions = grid.geometry.getAttribute('position')
const plain = value => JSON.parse(JSON.stringify(value))

validateBattlefieldMaps()
{
  const invalid = structuredClone(campaigns.borderlands)
  const legacy = structuredClone(campaigns.borderlands)

  invalid.encounters[0].terrain = { mapId: 'unknown-map' }
  throws(() => validateCampaign(invalid), /invalid-encounter/)
  invalid.encounters[0].terrain = { mapId: 'border-road' }
  invalid.encounters[0].arena.x = 1
  throws(() => validateCampaign(invalid), /invalid-encounter/)
  for (const encounter of legacy.encounters) {
    delete encounter.terrain
  }
  validateCampaign(legacy)
}
strictEqual(Object.keys(battlefieldMaps).length, 6)
for (const chapter of campaigns.borderlands.chapters) {
  for (const mission of chapter.missions) {
    ok(mission.encounters.every(({ terrain }) => terrain.mapId === mission.id), 'All waves and forks use the explicitly assigned mission location')
    for (const encounter of mission.encounters) {
      strictEqual(encounter.terrain.section, Number(encounter.id.match(/wave-(\d+)/)[1]) - 1, 'Forks and normal waves advance by route depth, not array index')
    }
  }
}
for (const definition of Object.values(battlefieldMaps)) {
  for (let section = 0; section < definition.route.sections; section++) {
    const surface = createBattleTerrain({ mapId: definition.id, section })
    const next = section < 19 ? createBattleTerrain({ mapId: definition.id, section: section + 1 }) : undefined
    const geometry = createTerrainGeometry(surface)
    const uv = geometry.getAttribute('uv')

    for (let z = -27; z <= 27; z += 3) {
      for (let x = -54; x <= 54; x += 3) {
        ok(Math.abs(getTerrainHeight(surface, x, z) - getTerrainHeight(definition.heightMap, x + section * 24, z)) < .00001)
        if (next !== undefined && x >= -30) {
          ok(Math.abs(getTerrainHeight(surface, x, z) - getTerrainHeight(next, x - 24, z)) < .00001, 'Overlapping route windows preserve exactly the same world heights')
        }
      }
    }
    ok(Math.abs(uv.getX(0) - 0) < .000001)
    geometry.dispose()
  }
}
strictEqual(getTerrainHeight(undefined, 10, -10), 0)
strictEqual(getTerrainSpeedFactor(undefined, 10, -10), 1)
deepStrictEqual(plain(createBattleTerrain({ mapId: 'border-road' })), plain(map))
notStrictEqual(map.originX, createBattleTerrain({ mapId: 'border-camp' }).originX)
ok(Math.max(...map.heights) - Math.min(...map.heights) > 1)
ok(map.heights.every(height => Number.isFinite(height) && Math.abs(height) <= 4))
strictEqual(indices.count, (map.columns - 1) * (map.rows - 1) * 6)
for (let vertex = 0; vertex < position.count; vertex++) {
  const x = position.getX(vertex)
  const z = position.getZ(vertex)

  ok(Math.abs(position.getY(vertex) - getTerrainHeight(map, x, z)) < .00001)
  ok(normals.getY(vertex) > 0)
  ok(Math.abs(gridPositions.getY(vertex) - getTerrainHeight(map, x, z) - .035) < .00001)
  ok(Math.abs(uv.getX(vertex) - (x - map.originX) / ((map.columns - 1) * map.spacingX)) < .000001)
  ok(Math.abs(uv.getY(vertex) - (1 - (z - map.originZ) / ((map.rows - 1) * map.spacingZ))) < .000001)
}
for (let triangle = 0; triangle < indices.count; triangle += 3) {
  const a = indices.getX(triangle)
  const b = indices.getX(triangle + 1)
  const c = indices.getX(triangle + 2)
  const x = position.getX(a) * .2 + position.getX(b) * .3 + position.getX(c) * .5
  const z = position.getZ(a) * .2 + position.getZ(b) * .3 + position.getZ(c) * .5
  const height = position.getY(a) * .2 + position.getY(b) * .3 + position.getY(c) * .5

  ok(Math.abs(height - getTerrainHeight(map, x, z)) < .00001, 'Surface query matches actual triangle interiors')
}
for (let column = 0; column < map.columns; column++) {
  strictEqual(Math.abs(map.heights[column]), 0)
  strictEqual(Math.abs(map.heights[(map.rows - 1) * map.columns + column]), 0)
}
{
  const bounded = createHeightMap({ columns: 2, rows: 2, originX: -10000, originZ: -10000, spacingX: 20000, spacingZ: 20000, heights: [0, 0, 0, 0] })

  ok(bounded.heights.length <= (terrainConfig.maximumCellsPerAxis + 1) ** 2)
}
geometry.dispose()
grid.geometry.dispose()
grid.material.dispose()
console.log('PASS deterministic bounded heightfields, different authored maps, flat perimeter, vertex normals, grid and exact mesh/sampler triangle agreement')

const ramp = { columns: 21, rows: 3, originX: -10, originZ: -1, spacingX: 1, spacingZ: 1, heights: Array.from({ length: 63 }, (_, index) => index % 21 * .25) }
const distances = []

ok(getTerrainSpeedFactor(ramp, 0, 0) < 1)
for (const heightMap of [undefined, ramp]) {
  const context = createSimulation({ ...defaultSimulationConfig, armySize: 0, heightMap })
  const definition = defaultSimulationConfig.unitDefinitions.infantry
  const unit = createUnitState({ id: 1, side: 'blue', kind: 'infantry', x: 0, z: 0, groupId: 1, formationOffset: { x: 0, z: 0 }, definition })

  context.battleGroups.length = 0
  context.units.push(unit)
  context.unitById.set(unit.id, unit)
  context.battleGroups.push({ id: 1, side: 'blue', anchor: { x: 8, z: 0 }, pos: { x: 0, y: 0, z: 0 }, size: { x: 1, y: 1, z: 1 }, memberIds: [1], engaged: false, contactRatio: 0, combatUntil: 0 })
  for (let step = 0; step < 20; step++) {
    updateUnitStep(context, unit, .05)
  }
  distances.push(unit.x)
}
ok(distances[1] < distances[0] - .1, 'Slope cost affects actual movement, not just the renderer')
{
  const ridge = { columns: 25, rows: 25, originX: -12, originZ: -12, spacingX: 1, spacingZ: 1, heights: Array.from({ length: 625 }, (_, index) => Math.abs(index % 25 - 12) <= 1 && Math.abs(Math.floor(index / 25) - 12) < 4 ? 4 : 0) }
  const context = createSimulation({ ...defaultSimulationConfig, armySize: 0, arena: { x: 12, z: 12 }, heightMap: ridge })
  const path = findPath(context, { x: -6, z: 0 }, { x: 6, z: 0 })

  ok(getTerrainPathCost(context.config, { q: -1, r: 0 }, { q: 0, r: 0 }) > 0)
  ok(path.length > 0)
  ok(path.some(hex => Math.abs(axialToWorld(hex, context.config).z) >= 3), 'Navigation prefers the gentler detour')
}
console.log('PASS slopes slow production movement and navigation selects a lower-cost route; no impassable terrain is introduced')

{
  const game = createProgressionGame({ save: createPlayerSave() })

  game.selectFaction('nvidra')
  for (const chest of game.progress().chests) {
    game.chooseCard(chest.id, chest.cards[0].id)
  }
  {
    const save = serializePlayerSave(game.save)
    const input = game.prepare()
    const restored = createProgressionGame({ save: parsePlayerSave(save) })
    const retry = restored.prepare()
    const rendered = createArmyBattleController(structuredClone(input))
    const headless = createArmyBattleController(structuredClone(input))
    const scene = new Scene()
    const resources = createResourceManager()
    const units = createUnitRenderer({ scene, resources })
    const selection = createSelectionRenderer({ scene, resources })

    strictEqual(input.terrain.mapId, retry.terrain.mapId, 'Reload/retry preserves authored map identity')
    strictEqual(prepareBattle({ ...input, terrain: { mapId: 'unknown-map' } }).ok, false)
    for (const section of [-1, .5, 20, NaN]) {
      strictEqual(prepareBattle({ ...input, terrain: { ...input.terrain, section } }).ok, false)
    }
    strictEqual(rendered.prepare().ok, true)
    strictEqual(headless.prepare().ok, true)
    notStrictEqual(rendered.context.config.heightMap.heights, headless.context.config.heightMap.heights)
    for (let step = 0; step < 1000 && rendered.context.finished === false; step++) {
      simulationStep(rendered.context, .05, rendered.observer)
      simulationStep(headless.context, .05, headless.observer)
      units.update(createSimulationRenderView(rendered.context), .05)
      selection.update(createSimulationRenderView(rendered.context), rendered.context.units[0].id)
      strictEqual(JSON.stringify(rendered.context), JSON.stringify(headless.context))
      for (const unit of rendered.context.units) {
        const visual = scene.children.find(object => object.userData.unitId === unit.id)

        strictEqual(visual.position.y, getTerrainHeight(rendered.context.config.heightMap, unit.x, unit.z))
      }
    }
    ok(rendered.context.finished)
    units.clear()
    selection.dispose()
    for (let reset = 0; reset < 10; reset++) {
      const scope = resources.createScope()
      const field = createBattlefield(scene, input.arena, createHeightMap(Object.values(battlefieldMaps)[reset % 6].heightMap))

      scope.trackTree(field)
      field.removeFromParent()
      scope.dispose()
      strictEqual(resources.stats().geometries, 0)
      strictEqual(resources.stats().materials, 0)
    }
    resetSimulation(rendered.context, { ...defaultSimulationConfig, armySize: 0 })
    strictEqual(rendered.context.config.heightMap, undefined, 'Reset to a flat scenario clears old terrain')
    resources.dispose()
  }
}
console.log('PASS authored campaign reload, isolated contexts, rendered/headless equality, unit ground contact, ten field disposal cycles and terrain reset')
