import { checkNavigation } from './checkNavigation.mjs'
import { deepStrictEqual, notStrictEqual, ok, strictEqual } from 'node:assert'
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { createContext, Script } from 'node:vm'
import { createProgram, flattenDiagnosticMessageText, ModuleKind, ModuleResolutionKind, ScriptTarget, transpileModule } from 'typescript'

const root = new URL('../../', import.meta.url)
const readSource = path => readFileSync(new URL(path, root), 'utf8')
const program = createProgram(['src/simulation/core/simulationStep.ts', 'src/simulation/core/createSimulation.ts', 'src/simulation/behavior/resolveMovementTarget.ts', 'src/simulation/world/hex/hex.ts', 'src/simulation/world/spatial/querySpatial.ts', 'src/simulation/perception/collectVisible.ts', 'src/simulation/movement/navigation/planMovementRoute.ts', 'src/simulation/movement/navigation/rebuildOccupancyCosts.ts', 'src/simulation/movement/navigation/approachPoint.ts'], {
  noEmit: true, strict: true, noUncheckedIndexedAccess: true,
  target: ScriptTarget.ES2022, module: ModuleKind.ESNext,
  moduleResolution: ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts'], types: []
})
const diagnostics = [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics()]
const vm = createContext({})
const modules = new Map()
const load = path => {
  const cached = modules.get(path)

  if (cached !== undefined) {
    return cached.exports
  } else {
    const module = { exports: {} }
    const { outputText } = transpileModule(readSource(path), { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 }, fileName: path })
    const require = specifier => {
      if (specifier.startsWith('.')) {
        return load(posix.normalize(posix.join(posix.dirname(path), `${specifier}.ts`)))
      }
      throw new Error(`Headless test prohibits external dependencies: ${specifier}`)
    }

    modules.set(path, module)
    new Script(`(function(require,module,exports){${outputText}\n})`, { filename: path }).runInContext(vm)(require, module, module.exports)
    return module.exports
  }
}
const snapshot = state => new Script(`JSON.stringify(globalThis.snapshotState, (key,value) => {
  if(value instanceof Map) { return {map:[...value]}; }
  if(value instanceof Set) { return {set:[...value]}; }
  if(typeof value === 'number' && !Number.isFinite(value)) { return String(value); }
  if(Object.is(value,-0)) { return '-0'; }
  return value;
})`).runInContext(Object.assign(vm, { snapshotState: state }))
const references = (value, found = new Set()) => {
  if (value !== null && typeof value === 'object' && found.has(value) === false) {
    const tag = Object.prototype.toString.call(value)

    found.add(value)
    if (tag === '[object Map]') {
      for (const [key, entry] of value) { references(key, found); references(entry, found) }
    } else if (tag === '[object Set]') {
      for (const entry of value) { references(entry, found) }
    } else {
      for (const entry of Object.values(value)) { references(entry, found) }
    }
  }
  return found
}

const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { createSimulation } = load('src/simulation/core/createSimulation.ts')
const { resetSimulation } = load('src/simulation/core/resetSimulation.ts')
const { defaultSimulationConfig } = load('src/game/balance/defaultSimulationConfig.ts')
const { buildSpatialIndex } = load('src/simulation/world/spatial/buildSpatialIndex.ts')
const { querySpatial } = load('src/simulation/world/spatial/querySpatial.ts')
const { collectVisible } = load('src/simulation/perception/collectVisible.ts')
const config = { ...defaultSimulationConfig, armySize: 20 }
const first = createSimulation(config)
const second = createSimulation(config)
const initial = snapshot(first)
const secondInitial = snapshot(second)
const firstReferences = references(first)
const secondReferences = references(second)
const initialPositions = first.units.map(({ x, z }) => ({ x, z }))
const inputSnapshot = snapshot(config)
const previous = { units: first.units, occupancyCosts: first.occupancyCosts }

let occupancyBeforeReset = ''
let afterReset = ''

strictEqual(diagnostics.length, 0, diagnostics.map(({ messageText }) => flattenDiagnosticMessageText(messageText, '\n')).join('\n'))
ok(program.getSourceFiles().every(({ fileName }) => /three|lib.dom/.test(fileName) === false), 'context compiles without Three/DOM types')

// Deliberately scramble source/bucket order, repeat ids, and include a dead unit.
// The rectangle includes corners outside the requested circle.
const size = first.config.spatialCellSize
const corners = [
  { ...first.units[0], id: 101, x: -size * .9, z: -size * .9 },
  { ...first.units[0], id: 102, x: -size * .9, z: size * .9 },
  { ...first.units[0], id: 103, x: size * .9, z: -size * .9 },
  { ...first.units[0], id: 104, x: size * .9, z: size * .9 }
]
const duplicate = { ...corners[0] }
const dead = { ...corners[0], id: 105, alive: false }
const index = buildSpatialIndex([corners[3], corners[2], dead, corners[1], corners[0], duplicate], size)
const found = querySpatial(first, index, 0, 0, .1)

deepStrictEqual(Array.from(index.keys()), ['0,0', '0,-1', '-1,0', '-1,-1'])
deepStrictEqual(Array.from(found, ({ id }) => id), [101, 102, 103, 104])
for (let i = 0; i < corners.length; i++) { strictEqual(found[i], corners[i], 'query retains original UnitState reference') }
ok(found.every(unit => Math.hypot(unit.x, unit.z) > .1), 'query preserves rectangle without circle filtering')
strictEqual(index.get('-1,-1')[1], duplicate, 'builder retains repeated source references/ids')
corners[0].alive = false
strictEqual(querySpatial(first, index, 0, 0, .1)[0], corners[0], 'query does not re-filter stale buckets')
strictEqual(buildSpatialIndex(corners, size).get('-1,-1'), undefined, 'rebuild excludes dead units')
strictEqual(querySpatial(first, index, size * 1.5, size * 1.5, 0, size * 2)[0], corners[3], 'explicit separation cell size is honored')
strictEqual(querySpatial(first, new Map(), 0, 0, size).length, 0)
console.log('PASS: spatial bucket/result order, id deduplication, original references, live-only build, stale bucket semantics, rectangular search, negative coordinates, explicit cell size, empty index')

// Fixed geometry checks output order and the sole permitted mutation independently of decisions.
const perceptionContext = createSimulation({ ...config, armySize: 0 })
const observer = { ...first.units[0], id: 201, kind: 'infantry', side: 'blue', x: .1, z: .1, visibleHexes: new Set(['stale']) }
const enemyFirst = { ...observer, id: 202, side: 'red', x: -.1, z: -.1, visibleHexes: new Set(['enemy-first']) }
const allyFirst = { ...observer, id: 203, x: -.1, z: .1, visibleHexes: new Set(['ally-first']) }
const enemySecond = { ...observer, id: 204, side: 'red', x: .1, z: -.1, visibleHexes: new Set(['enemy-second']) }
const allySecond = { ...observer, id: 205, visibleHexes: new Set(['ally-second']) }
const deadEnemy = { ...enemyFirst, id: 206, visibleHexes: new Set(['dead']) }
const outsideHexes = { ...enemyFirst, id: 207, x: 3, z: 0, visibleHexes: new Set(['outside']) }

perceptionContext.config.unitDefinitions.infantry.vision = 1.6
perceptionContext.units = [allySecond, enemySecond, outsideHexes, observer, allyFirst, deadEnemy, enemyFirst]
perceptionContext.unitById = new Map(perceptionContext.units.map(unit => [unit.id, unit]))
perceptionContext.tacticalSpatialIndex = buildSpatialIndex(perceptionContext.units, perceptionContext.config.spatialCellSize)
deadEnemy.alive = false
const perceptionIndex = perceptionContext.tacticalSpatialIndex
const beforePerception = snapshot(perceptionContext)
const perception = collectVisible(perceptionContext, observer)

deepStrictEqual(Array.from(perception.allies, ({ id }) => id), [203, 205])
deepStrictEqual(Array.from(perception.enemies, ({ id }) => id), [202, 204])
deepStrictEqual(Array.from(perception.visibleHexes), ['-1,0', '-1,1', '0,-1', '0,0', '0,1', '1,-1', '1,0'])
strictEqual(perception.visibleHexes, observer.visibleHexes)
strictEqual(perception.allies[0], allyFirst)
strictEqual(perception.allies[1], allySecond)
strictEqual(perception.enemies[0], enemyFirst)
strictEqual(perception.enemies[1], enemySecond)
strictEqual(perceptionContext.tacticalSpatialIndex, perceptionIndex)
observer.visibleHexes.clear()
observer.visibleHexes.add('stale')
strictEqual(snapshot(perceptionContext), beforePerception, 'perception may only update observer.visibleHexes')
perceptionContext.config.unitDefinitions.infantry.vision = 0
const zeroVision = collectVisible(perceptionContext, observer)

deepStrictEqual(Array.from(zeroVision.visibleHexes), ['0,0'])
deepStrictEqual(Array.from(zeroVision.allies, ({ id }) => id), [203, 205])
deepStrictEqual(Array.from(zeroVision.enemies, ({ id }) => id), [202, 204])
console.log('PASS: perception allies/enemies/visibleHexes order; original references and Set; self/dead/hex filtering; hex-based visibility at zero vision; only visibleHexes changes; spatial index retained')

checkNavigation({ load, snapshot })

strictEqual(initial, secondInitial)
for (const reference of references(second)) { ok(firstReferences.has(reference) === false, 'contexts share mutable object/Array/Map/Set') }
for (const reference of references(config)) { ok(firstReferences.has(reference) === false, 'context shares mutable input configuration') }
for (let i = 0; i < 300; i++) { simulationStep(first, first.config.fixedStep) }
notStrictEqual(snapshot(first), initial, 'first battle must advance')
ok(first.units.some((unit, index) => unit.x !== initialPositions[index].x || unit.z !== initialPositions[index].z || unit.route.length > 0 || unit.hp < unit.max), 'movement/routes/combat executed')
strictEqual(snapshot(second), secondInitial, 'stepping first mutated second')
strictEqual(snapshot(config), inputSnapshot, 'steps mutated input config')
occupancyBeforeReset = snapshot(first.occupancyCosts)

ok(first.occupancyCosts.size > 0)
resetSimulation(first, config)
strictEqual(first.occupancyCosts, previous.occupancyCosts, 'legacy occupancy map identity survives reset')
strictEqual(snapshot(first.occupancyCosts), occupancyBeforeReset, 'legacy occupancy contents survive reset')
notStrictEqual(first.units, previous.units)
strictEqual(snapshot(second), secondInitial, 'reset first mutated second')
for (const unit of first.units) {
  strictEqual(first.unitById.get(unit.id), unit)
  ok(previous.units.includes(unit) === false, 'reset retained old unit')
}
afterReset = snapshot(first)

for (const reference of references(first)) { ok(secondReferences.has(reference) === false, 'reset contexts share mutable objects') }
for (let i = 0; i < 5; i++) {
  resetSimulation(first, config)
  strictEqual(snapshot(first), afterReset, 'repeated reset changed initial state/cache')
  strictEqual(snapshot(second), secondInitial, 'repeated reset mutated second')
}
first.occupancyCosts.clear()
strictEqual(snapshot(first), initial, 'reset must reproduce all state except preserved occupancy')
// Verify mutable configuration/definitions are also owned by each context.
first.config.arena.x++
first.config.unitDefinitions.infantry.hp++
strictEqual(snapshot(second), secondInitial)
strictEqual(snapshot(config), inputSnapshot)
console.log('PASS: two independent contexts; 300 production core simulation steps; reset + 5 repeated resets; exact state/cache checks; independent nested objects/arrays/Maps/Sets/config/definitions; no Three.js, DOM or WebGL imports')

// Exercise the real collector against an unobserved twin; serialization must not mutate Core.
const { createDiagnosticCollector } = load('src/diagnostics/createDiagnosticCollector.ts')
const observed = createSimulation(config)
const silent = createSimulation(config)
const collector = createDiagnosticCollector({ context: observed, getSpeed: () => 2 })

collector.reset()
for (let i = 0; i < 300; i++) {
  simulationStep(observed, observed.config.fixedStep, collector.observer)
  simulationStep(silent, silent.config.fixedStep)
  strictEqual(snapshot(observed), snapshot(silent), `collector changed state at step ${i + 1}`)
}
const beforeExport = snapshot(observed)
const report = collector.serialize(true)
const otherCollector = createDiagnosticCollector({ context: second, getSpeed: () => 1 })
const countersBeforeOtherReset = snapshot(collector.counters)

otherCollector.reset()
strictEqual(snapshot(collector.counters), countersBeforeOtherReset, 'collectors share interval counters')
strictEqual(snapshot(observed), beforeExport, 'export mutated simulation')
strictEqual(report.format, 'shieldwall-battle-diagnostics')
strictEqual(report.version, '0.6.0')
strictEqual(report.simulation.paused, true)
strictEqual(report.simulation.speedAtExport, 2)
ok(report.samples.length > 0)
strictEqual(report.samples[0].speed, 2)
ok(Number.isFinite(Date.parse(report.generatedAt)))
ok(Number.isFinite(Date.parse(report.startedAt)))
const eventKeys = ['decisions', 'pathRequests', 'pathFailures', 'attacks', 'kills', 'pushes', 'heals', 'targetInvalidations']

deepStrictEqual(Object.keys(report.samples[0].events), eventKeys)
deepStrictEqual(Object.keys(collector.counters), eventKeys)
strictEqual(report.finalState.units.length, observed.units.length)
resetSimulation(observed, config)
collector.reset()
strictEqual(collector.serialize(false).samples.length, 0)
strictEqual(collector.sampleAt, 1)
ok(Object.values(collector.counters).every(value => value === 0))
console.log('PASS: collector on/off exact equality for 300 steps; independent collectors; read-only serialization; JSON 0.6.0 metadata/interval schema/final state; collector reset')

// Rename every game class while retaining definitions/policies: the engine must not branch on names.
const renamedKinds = new Map(Object.keys(config.unitDefinitions).map((kind, index) => [kind, `external-class-${index}`]))
const renameCatalog = catalog => Object.fromEntries(Object.entries(catalog).map(([kind, definition]) => [renamedKinds.get(kind), definition]))
const renamed = createSimulation({
  ...config,
  unitDefinitions: renameCatalog(config.unitDefinitions),
  behaviorDefinitions: renameCatalog(config.behaviorDefinitions),
  armySetup: { ...config.armySetup, kinds: config.armySetup.kinds.map(kind => renamedKinds.get(kind)) }
})
const original = createSimulation(config)

for (let i = 0; i < 300; i++) {
  simulationStep(renamed, config.fixedStep)
  simulationStep(original, config.fixedStep)
}
for (let i = 0; i < original.units.length; i++) {
  strictEqual(snapshot({ ...renamed.units[i], kind: original.units[i].kind }), snapshot(original.units[i]), `class-independent unit ${i}`)
}
strictEqual(snapshot(renamed.battleGroups), snapshot(original.battleGroups))
console.log('PASS: renamed external class catalog + injected behavior/setup; 300 steps exactly match Shieldwall units/groups without hardcoded class names')
