import { ok, strictEqual } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { createContext, Script } from 'node:vm'
import { createProgram, createSourceFile, isFunctionDeclaration, isVariableStatement, ModuleKind, ModuleResolutionKind, ScriptTarget, transpileModule } from 'typescript'

const root = new URL('../../', import.meta.url)
const program = createProgram(['src/simulation/systems/behavior/decide.ts', 'src/simulation/systems/behavior/resolveMovementTarget.ts'], {
  noEmit: true, strict: true, noUncheckedIndexedAccess: true, target: ScriptTarget.ES2022,
  module: ModuleKind.ESNext, moduleResolution: ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts'], types: []
})
const diagnostics = [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics()]
const vm = createContext({})
const modules = new Map()
const load = path => {
  const cached = modules.get(path)

  if (cached) {
    return cached.exports
  } else {
    const source = readFileSync(new URL(path, root), 'utf8')
    const { outputText } = transpileModule(source, { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 } })
    const module = { exports: {} }
    const require = specifier => {
      if (specifier.startsWith('.')) {
        return load(posix.normalize(posix.join(posix.dirname(path), `${specifier}.ts`)))
      }
      throw new Error(`Behavior prohibits external import: ${specifier}`)
    }

    modules.set(path, module)
    new Script(`(function(require,module,exports){${outputText}\n})`, { filename: path }).runInContext(vm)(require, module, module.exports)
    return module.exports
  }
}
const { decide } = load('src/simulation/systems/behavior/decide.ts')
const { resolveMovementTarget } = load('src/simulation/systems/behavior/resolveMovementTarget.ts')
const { targetApproachPoint } = load('src/simulation/systems/behavior/targetApproachPoint.ts')
const { buildSpatialIndex } = load('src/simulation/world/spatial/buildSpatialIndex.ts')
const { worldToAxial, key } = load('src/simulation/world/hex/hex.ts')
const { createSimulation } = load('src/simulation/createSimulation.ts')
const { createUnitState } = load('src/simulation/entities/units/createUnitState.ts')
const { defaultSimulationConfig } = load('src/simulation/setup/defaultSimulationConfig.ts')
const { commit } = JSON.parse(readFileSync(new URL('../regression/baseline.json', import.meta.url), 'utf8'))
const original = execFileSync('git', ['show', `${commit}:src/main.ts`], { encoding: 'utf8', maxBuffer: 30_000_000 })
const ast = createSourceFile('baseline.ts', original, ScriptTarget.ES2022, true)
const names = new Set(['spatialKey', 'buildSpatialIndex', 'querySpatial', 'findUnit', 'dist', 'dirs', 'key', 'axialToWorld', 'worldToAxial', 'hexDistance', 'inBounds', 'occupiedPenalty', 'findPath', 'collectVisible', 'approachPoint', 'planMovementRoute', 'decide'])
const selected = ast.statements.filter(node => {
  const declared = isFunctionDeclaration(node) ? [node.name.text] : isVariableStatement(node) ? node.declarationList.declarations.map(({ name }) => name.getText(ast)) : []
  const matches = declared.some(name => names.has(name))

  if (matches) {
    for (const name of declared) { names.delete(name) }
  }
  return matches
}).map(node => node.getText(ast)).join('\n')
const invalidationStart = original.indexOf('let target=u.targetId===null?null:findUnit(u.targetId);')
const invalidationEnd = original.indexOf('if(target&&dist(u,target)', invalidationStart)
const invalidation = original.slice(invalidationStart, invalidationEnd)
const { outputText } = transpileModule(`
const {units,unitById,battleGroups,occupancyCosts,config} = fixture.context;
const {elapsed} = fixture.context;
const {counters:diagnosticCounters} = fixture;
const defs = config.unitDefinitions, HEX_SIZE = config.hexSize, ARENA = config.arena, SPATIAL_CELL_SIZE = config.spatialCellSize;
const tacticalSpatialIndex = fixture.context.tacticalSpatialIndex;
${selected}
({decide,resolve:(u)=>{${invalidation}\nreturn target;}});
`, { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 } })
const snapshot = value => JSON.stringify(value, (key, entry) => {
  const tag = Object.prototype.toString.call(entry)

  if (tag === '[object Map]') { return { map: [...entry] } }
  if (tag === '[object Set]') { return { set: [...entry] } }
  if (typeof entry === 'number' && Number.isFinite(entry) === false) { return String(entry) }
  if (Object.is(entry, -0)) { return '-0' }
  return entry
})
const fixture = (kind = 'infantry') => {
  const context = createSimulation({ ...defaultSimulationConfig, armySize: 0 })
  const counters = { decisions: 0, pathRequests: 0, pathFailures: 0, targetInvalidations: 0 }
  const make = (id, side, kind, x) => createUnitState({ id, side, kind, x, z: 0, groupId: side === 'blue' ? 1 : 6, formationOffset: { x: 0, z: 0 }, definition: context.config.unitDefinitions[kind] })
  const unit = make(1, 'blue', kind, 0)
  const enemy = make(2, 'red', 'infantry', 2)
  const other = make(3, 'red', 'infantry', 3)
  const ally = make(4, 'blue', 'infantry', 1)
  const observer = {
    onDecision: () => { counters.decisions++ },
    onRoutePlanned: (_unit, { pathRequested, pathFailed }) => {
      counters.pathRequests += Number(pathRequested)
      counters.pathFailures += Number(pathFailed)
    },
    onTargetInvalidated: () => { counters.targetInvalidations++ }
  }

  context.elapsed = 10
  context.units = [unit, enemy, other, ally]
  context.unitById = new Map(context.units.map(u => [u.id, u]))
  context.battleGroups[0].memberIds = [unit.id, ally.id]
  context.battleGroups[5].memberIds = [enemy.id, other.id]
  return { context, unit, enemy, other, ally, counters, observer }
}
const scenarios = [
  'nearest', 'equal-distance order', 'retain invisible', 'dead target', 'friendly target', 'missing target',
  'last-known boundary', 'last-known expired', 'last-known inactive group', 'last-known allied', 'last-known near',
  'archer acquisition', 'archer outside acquisition', 'archer retained', 'healer priority', 'healer fallback',
  'healer invisible ally', 'dead unit', 'completed grid task'
]

strictEqual(diagnostics.length, 0, JSON.stringify(diagnostics.map(({ messageText }) => messageText)))
ok(program.getSourceFiles().every(({ fileName }) => /three|lib.dom/.test(fileName) === false))
strictEqual(names.size, 0, `missing baseline declarations: ${[...names]}`)
ok(invalidationStart >= 0 && invalidationEnd > invalidationStart)
for (const scenario of scenarios) {
  const state = fixture(scenario.startsWith('archer') ? 'archer' : scenario.startsWith('healer') ? 'healer' : 'infantry')
  const { context, unit, enemy, other, ally, counters, observer } = state

  if (scenario === 'equal-distance order') { other.x = -2 }
  if (scenario === 'retain invisible' || scenario === 'archer retained') {
    unit.targetId = enemy.id
    enemy.x = 35
  }
  if (scenario === 'dead target') {
    unit.targetId = enemy.id
    enemy.alive = false
  }
  if (scenario === 'friendly target') { unit.targetId = ally.id }
  if (scenario === 'missing target') { unit.targetId = 999 }
  if (scenario.startsWith('last-known')) {
    enemy.alive = false
    other.alive = false
    context.battleGroups[0].combatUntil = 20
    unit.lastKnownTarget = { x: 3, z: 0, side: 'red' }
    unit.lastKnownAt = 7.5
    if (scenario === 'last-known expired') { unit.lastKnownAt = 7.499999 }
    if (scenario === 'last-known inactive group') { context.battleGroups[0].combatUntil = 10 }
    if (scenario === 'last-known allied') { unit.lastKnownTarget.side = 'blue' }
    if (scenario === 'last-known near') { unit.lastKnownTarget.x = .9 }
  }
  if (scenario === 'archer acquisition' || scenario === 'archer outside acquisition') {
    enemy.x = scenario === 'archer acquisition' ? 9.6 : 9.8
    other.alive = false
  }
  if (scenario === 'healer priority') {
    unit.targetId = enemy.id
    ally.hp -= 5
  }
  if (scenario === 'healer invisible ally') {
    ally.hp -= 5
    ally.x = 30
    enemy.alive = false
    other.alive = false
    unit.lastKnownTarget = { x: 30, z: 0, side: 'blue' }
    unit.lastKnownAt = 9
    context.battleGroups[0].combatUntil = 20
  }
  if (scenario === 'dead unit') { unit.alive = false }
  context.tacticalSpatialIndex = buildSpatialIndex(context.units, context.config.spatialCellSize)
  if (scenario === 'completed grid task') {
    const destination = targetApproachPoint(context, unit, enemy)

    unit.directApproachKey = `${enemy.id}:${key(worldToAxial(destination.x, destination.z, context.config))}`
    unit.routeIndex = 7
  }
  const expected = { context: structuredClone(context), counters: { ...counters } }
  const unobserved = structuredClone(context)
  const reference = new Script(outputText).runInContext(createContext({ fixture: expected }))
  const nextThinkAt = unit.nextThinkAt
  const invalidationCase = ['dead target', 'friendly target', 'missing target'].includes(scenario)

  if (invalidationCase) {
    const actualTarget = resolveMovementTarget(context, unit, observer)
    const expectedTarget = reference.resolve(expected.context.units[0])

    strictEqual(actualTarget?.id, expectedTarget?.id, scenario)
    resolveMovementTarget(unobserved, unobserved.units[0])
    strictEqual(counters.targetInvalidations, 1)
  } else {
    decide(context, unit, observer)
    reference.decide(expected.context.units[0])
    decide(unobserved, unobserved.units[0])
  }
  strictEqual(snapshot({ context, counters }), snapshot(expected), scenario)
  strictEqual(snapshot(context), snapshot(unobserved), `${scenario}: observer optional without skipping planning`)
  strictEqual(unit.nextThinkAt, nextThinkAt, `${scenario}: decision does not reschedule periodic thinking`)
  if (scenario === 'retain invisible' || scenario === 'archer retained') { strictEqual(unit.targetId, enemy.id) }
  if (scenario === 'healer priority') {
    strictEqual(unit.targetId, null)
    strictEqual(unit.lastKnownTarget.side, 'blue')
    ok(unit.routeTaskKey.startsWith(`${ally.id}:`))
    strictEqual(ally.hp, ally.max - 5, 'behavior plans support without healing')
  }
  if (scenario === 'last-known boundary') { strictEqual(unit.diagnostic.lastDecision, 'following_last_known') }
  if (scenario === 'archer acquisition') {
    const goal = targetApproachPoint(context, unit, enemy)

    strictEqual(unit.targetId, enemy.id)
    strictEqual(goal.x, enemy.x + -1 * Math.max(4.8, context.config.unitDefinitions.archer.range * .72))
    strictEqual(goal.z, 0)
  }
  if (scenario === 'completed grid task') { strictEqual(counters.pathRequests, 0) }
}
console.log(`PASS: ${scenarios.length} local baseline-extracted Behavior scenarios; exact full state/routes/counters; target selection/stable ties/retention/invalidation; last-known boundaries unchanged; archer/healer priorities; optional observer; nextThinkAt unchanged; no DOM/Three; no full battles`)
