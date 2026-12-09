import { deepStrictEqual, ok, strictEqual } from 'node:assert'
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { createContext, Script } from 'node:vm'
import { createProgram, ModuleKind, ModuleResolutionKind, ScriptTarget, transpileModule } from 'typescript'

const root = new URL('../../', import.meta.url)
const program = createProgram(['src/simulation/core/simulationStep.ts'], {
  noEmit: true, strict: true, noUncheckedIndexedAccess: true, target: ScriptTarget.ES2022,
  module: ModuleKind.ESNext, moduleResolution: ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts'], types: []
})
const diagnostics = [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics()]
const vm = createContext({ Date: class { constructor() { throw new Error('Core must not read wall time') } static now() { throw new Error('Core must not read wall time') } } })
const modules = new Map()
const trace = []
const watched = new Set(['tacticalTick', 'buildSpatialIndex', 'rebuildOccupancyCosts', 'updateBattleGroups', 'updateGroupBounds', 'updateUnitStep', 'resolveMovementTarget', 'decide', 'tryAttack', 'applyDamage', 'applyKnockback', 'markDead', 'separate'])
let observing = false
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
      throw new Error(`Headless core prohibits external import: ${specifier}`)
    }

    modules.set(path, module)
    new Script(`(function(require,module,exports){${outputText}\n})`, { filename: path }).runInContext(vm)(require, module, module.exports)
    // Observe real calls without replacing any system's behavior.
    for (const [name, operation] of Object.entries(module.exports)) {
      if (watched.has(name)) {
        module.exports[name] = (...args) => {
          if (observing) {
            const id = name === 'updateGroupBounds' ? args[0].id : ['updateUnitStep', 'resolveMovementTarget', 'decide', 'tryAttack'].includes(name) ? args[1].id : undefined

            trace.push(id === undefined ? name : `${name}:${id}`)
            if (name === 'tacticalTick') { strictEqual(args[0].elapsed, .05, 'time advances before tactical') }
          }
          return operation(...args)
        }
      }
    }
    return module.exports
  }
}
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { createSimulation } = load('src/simulation/core/createSimulation.ts')
const { createUnitState } = load('src/simulation/entities/units/createUnitState.ts')
const { defaultSimulationConfig } = load('src/game/balance/defaultSimulationConfig.ts')
const makeContext = () => {
  const context = createSimulation({ ...defaultSimulationConfig, armySize: 0 })
  const make = (id, side, x) => createUnitState({ id, side, kind: 'infantry', x, z: 0, groupId: side === 'blue' ? 1 : 6, formationOffset: { x: 0, z: 0 }, definition: context.config.unitDefinitions.infantry })
  const killer = make(1, 'blue', 0)
  const victim = make(2, 'red', 1)
  const witness = make(3, 'blue', 0)

  context.units = [killer, victim, witness]
  context.unitById = new Map(context.units.map(unit => [unit.id, unit]))
  context.battleGroups[0].memberIds = [killer.id, witness.id]
  context.battleGroups[5].memberIds = [victim.id]
  killer.targetId = victim.id
  witness.targetId = victim.id
  victim.hp = 1
  for (const unit of context.units) {
    unit.cooldown = 0
    unit.nextThinkAt = 100
  }
  return context
}
const snapshot = value => JSON.stringify(value, (key, entry) => {
  const tag = Object.prototype.toString.call(entry)

  if (tag === '[object Map]') { return { map: [...entry] } }
  if (tag === '[object Set]') { return { set: [...entry] } }
  if (typeof entry === 'number' && Number.isFinite(entry) === false) { return String(entry) }
  if (Object.is(entry, -0)) { return '-0' }
  return entry
})
const context = makeContext()
const unobserved = structuredClone(context)
const observer = {
  onAttack: ({ id }) => trace.push(`attack:${id}`),
  onKill: ({ id }) => trace.push(`kill:${id}`),
  onDeath: ({ id, alive }) => { strictEqual(alive, false); trace.push(`death:${id}`) },
  onTargetInvalidated: ({ id }) => { strictEqual(context.units[1].alive, false); trace.push(`invalid:${id}`) },
  onDecision: ({ id }) => trace.push(`decision:${id}`),
  onBattleFinished: ({ winner }) => trace.push(`winner:${winner}`),
  onStepCompleted: () => trace.push('completed')
}

strictEqual(diagnostics.length, 0, JSON.stringify(diagnostics.map(({ messageText }) => messageText)))
ok(program.getSourceFiles().every(({ fileName }) => /three|lib.dom/.test(fileName) === false))
observing = true
simulationStep(context, .05, observer)
observing = false
simulationStep(unobserved, .05)
strictEqual(snapshot(context), snapshot(unobserved), 'observer must not be needed for gameplay')
deepStrictEqual(trace.slice(0, 3), ['tacticalTick', 'buildSpatialIndex', 'rebuildOccupancyCosts'])
ok(trace.indexOf('updateBattleGroups') > trace.indexOf('rebuildOccupancyCosts'))
ok(trace.indexOf('updateUnitStep:1') > trace.indexOf('updateBattleGroups'))
ok(trace.includes('updateUnitStep:2') === false, 'killed unit cannot get a later turn in the same step')
for (const [before, after] of [
  ['attack:1', 'applyDamage'], ['applyDamage', 'applyKnockback'], ['applyKnockback', 'kill:1'],
  ['kill:1', 'markDead'], ['markDead', 'death:2'], ['death:2', 'updateUnitStep:3'],
  ['updateUnitStep:3', 'invalid:3'], ['invalid:3', 'decide:3'], ['decide:3', 'decision:3'],
  ['decision:3', 'separate'], ['separate', 'winner:blue'], ['winner:blue', 'completed']
]) {
  ok(trace.indexOf(before) >= 0 && trace.indexOf(after) > trace.indexOf(before), `${before} must precede ${after}: ${trace}`)
}
ok(trace.lastIndexOf('updateGroupBounds:1') > trace.indexOf('separate'))
ok(trace.lastIndexOf('updateGroupBounds:1') < trace.indexOf('winner:blue'))
strictEqual(context.units[2].targetId, null)
strictEqual(context.units[2].nextThinkAt, 100, 'invalidation does not change staggered schedule')

const scheduled = makeContext()
const decisions = []

scheduled.units[1].hp = 150
for (const unit of scheduled.units) { unit.nextThinkAt = 0; unit.cooldown = 100 }
simulationStep(scheduled, .05, { onDecision: ({ id }) => { strictEqual(scheduled.elapsed, .05); decisions.push(id) } })
deepStrictEqual(decisions, [1, 2, 3])
for (const unit of scheduled.units) { strictEqual(unit.nextThinkAt, 1) }

const empty = createSimulation({ ...defaultSimulationConfig, armySize: 0 })
let finishes = 0
let completed = 0

empty.finished = true
empty.elapsed = 100
for (let i = 0; i < 2; i++) {
  simulationStep(empty, .125, { onBattleFinished: () => { finishes++ }, onStepCompleted: () => { completed++ } })
}
strictEqual(empty.elapsed, 100.25, 'core accepts dt without imposing fixed step or stopping a legacy batch')
strictEqual(empty.winner, 'red', 'legacy empty-battle outcome remains unchanged')
strictEqual(finishes, 2)
strictEqual(completed, 2)
ok([...modules.keys()].includes('src/main.ts') === false)
console.log('PASS: independent production core; ES2022 without DOM/Three/external imports or wall time; ordered tactical/groups/unit turns/damage/push/death/invalidation/separation/bounds/winner/observer; periodic decision order; observer optional; caller dt and legacy finished-batch semantics')
