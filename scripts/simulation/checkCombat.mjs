import { deepStrictEqual, ok, strictEqual } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { createContext, Script } from 'node:vm'
import { createProgram, createSourceFile, forEachChild, isIfStatement, ModuleKind, ModuleResolutionKind, ScriptTarget, transpileModule } from 'typescript'

const root = new URL('../../', import.meta.url)
const names = ['tryAttack', 'applyDamage', 'tryHeal', 'applyKnockback', 'markDead']
const program = createProgram(names.map(name => `src/simulation/systems/combat/${name}.ts`), {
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
      throw new Error(`Combat prohibits external import: ${specifier}`)
    }

    modules.set(path, module)
    new Script(`(function(require,module,exports){${outputText}\n})`, { filename: path }).runInContext(vm)(require, module, module.exports)
    return module.exports
  }
}
const { tryAttack } = load('src/simulation/systems/combat/tryAttack.ts')
const { applyDamage } = load('src/simulation/systems/combat/applyDamage.ts')
const { applyKnockback } = load('src/simulation/systems/combat/applyKnockback.ts')
const { tryHeal } = load('src/simulation/systems/combat/tryHeal.ts')
const { markDead } = load('src/simulation/systems/combat/markDead.ts')
const { createSimulation } = load('src/simulation/createSimulation.ts')
const { defaultSimulationConfig } = load('src/simulation/setup/defaultSimulationConfig.ts')
const { createUnitState } = load('src/simulation/entities/units/createUnitState.ts')
const context = createSimulation({ ...defaultSimulationConfig, armySize: 0 })
const defs = context.config.unitDefinitions
const { commit } = JSON.parse(readFileSync(new URL('../regression/baseline.json', import.meta.url), 'utf8'))
const original = execFileSync('git', ['show', `${commit}:src/main.ts`], { encoding: 'utf8', maxBuffer: 30_000_000 })
const ast = createSourceFile('baseline.ts', original, ScriptTarget.ES2022, true)
let attackBody = ''
let healBody = ''
const visit = node => {
  if (isIfStatement(node)) {
    const expression = node.expression.getText(ast)
    const body = node.thenStatement.getText(ast)

    if (expression === 'u.cooldown<=0' && body.includes('target.hp-=def.dmg')) { attackBody = body }
    if (expression.startsWith('ally&&dist(u,ally)<2.0') && body.includes('ally.hp+=amount')) { healBody = body }
  }
  forEachChild(node, visit)
}
const snapshot = value => JSON.stringify(value, (key, entry) => {
  const tag = Object.prototype.toString.call(entry)

  if (tag === '[object Set]') { return [...entry] }
  if (typeof entry === 'number' && Number.isFinite(entry) === false) { return String(entry) }
  if (Object.is(entry, -0)) { return '-0' }
  return entry
})
const fixture = (kind = 'spearman', hp = 100) => {
  const events = []
  const logs = []
  const track = (value, label) => new Proxy(value, { set: (object, key, entry) => {
    events.push([label, key, snapshot(entry)])
    object[key] = entry
    return true
  } })
  const unit = track(createUnitState({ id: 1, side: 'blue', kind, x: 0, z: 0, groupId: 1, formationOffset: { x: 0, z: 0 }, definition: defs[kind] }), 'unit')
  const target = track(createUnitState({ id: 2, side: 'red', kind: 'infantry', x: 1, z: 0, groupId: 2, formationOffset: { x: 0, z: 0 }, definition: defs.infantry }), 'target')
  const counters = track({ attacks: 0, pushes: 0, kills: 0, heals: 0 }, 'counters')
  const classes = { [kind]: track({ attacks: 0, kills: 0 }, 'class') }
  const observer = {
    onAttack: () => { counters.attacks++; classes[kind].attacks++ },
    onPush: () => { counters.pushes++ },
    onKill: () => { counters.kills++; classes[kind].kills++ },
    onHeal: () => { counters.heals++ }
  }

  unit.cooldown = 0
  unit.targetId = target.id
  target.hp = hp
  target.targetId = 77
  target.route = [{ q: 1, r: 2 }]
  target.routeIndex = 4
  target.routeTaskKey = 'old-task'
  target.directApproachKey = 'completed-task'
  target.mesh = track({ visible: true }, 'mesh')
  unit.knocked.add = id => { events.push(['knocked', id]); return Set.prototype.add.call(unit.knocked, id) }
  events.length = 0
  return { unit, target, counters, classes, observer, events, logs, logThrottle: 0 }
}
const project = ({ unit, target, counters, classes, events, logs, logThrottle }) => ({ unit, target, counters, classes, events, logs, logThrottle })

visit(ast)
strictEqual(diagnostics.length, 0, JSON.stringify(diagnostics.map(({ messageText }) => messageText)))
ok(program.getSourceFiles().every(({ fileName }) => /three|lib.dom/.test(fileName) === false))
ok(attackBody.length > 0 && healBody.length > 0, 'extract real baseline combat bodies')
const referenceAttack = new Script(`(fixture,def)=>{
 const {unit:u,target,counters:diagnosticCounters,classes:diagnosticClasses,logs}=fixture;
 const log=(s)=>logs.push(s);
 if(u.cooldown<=0)${attackBody}
}`).runInNewContext()
const referenceHeal = new Script(`(fixture,def)=>{
 const {unit:u,target:ally,counters:diagnosticCounters,logs}=fixture;
 const log=(s)=>logs.push(s);
 let logThrottle=fixture.logThrottle;
 if(Math.hypot(ally.x-u.x,ally.z-u.z)<2.0&&u.cooldown<=0)${healBody}
 fixture.logThrottle=logThrottle;
}`).runInNewContext()

for (const [label, kind, hp, cooldown] of [
  ['nonlethal', 'spearman', 100, 0], ['lethal with push', 'cavalry', 1, 0],
  ['lethal without push', 'infantry', 1, 0], ['cooldown not ready', 'spearman', 100, .1]
]) {
  const actual = fixture(kind, hp)
  const expected = fixture(kind, hp)

  actual.unit.cooldown = cooldown
  expected.unit.cooldown = cooldown
  actual.events.length = 0
  expected.events.length = 0
  referenceAttack(expected, defs[kind])
  const result = tryAttack(context, actual.unit, actual.target, actual.observer)

  if (result === 'killed') {
    actual.target.mesh.visible = false
    actual.logs.push('Подразделение уничтожено.')
  }
  strictEqual(snapshot(project(actual)), snapshot(project(expected)), label)
  if (label === 'nonlethal') {
    strictEqual(actual.target.targetId, 77)
    strictEqual(actual.target.routeIndex, 4)
    strictEqual(actual.target.routeTaskKey, 'old-task')
    strictEqual(actual.target.directApproachKey, 'completed-task')
    actual.unit.cooldown = 0
    expected.unit.cooldown = 0
    referenceAttack(expected, defs[kind])
    tryAttack(context, actual.unit, actual.target, actual.observer)
    strictEqual(snapshot(project(actual)), snapshot(project(expected)), 'repeat attack does not repeat push')
    strictEqual(actual.counters.pushes, 1)
    strictEqual(actual.target.targetId, 77)
  }
}
for (const scenario of ['absent', 'dead target', 'friendly target', 'dead attacker', 'out of range']) {
  const state = fixture()
  let target = state.target

  if (scenario === 'absent') { target = null }
  if (scenario === 'dead target') { target.alive = false }
  if (scenario === 'friendly target') { target.side = 'blue' }
  if (scenario === 'dead attacker') { state.unit.alive = false }
  if (scenario === 'out of range') { target.x = 100 }
  const before = snapshot(project(state))

  strictEqual(tryAttack(context, state.unit, target, state.observer), 'not-attacked')
  strictEqual(snapshot(project(state)), before, scenario)
}
for (const [hp, distance, cooldown] of [[149, 1, 0], [145, 1, 0], [100, 1, 0], [100, 2, 0], [100, 1, .1]]) {
  const actual = fixture('healer', hp)
  const expected = fixture('healer', hp)

  for (const state of [actual, expected]) {
    state.unit.targetId = null
    state.unit.cooldown = cooldown
    state.target.side = 'blue'
    state.target.x = distance
    state.events.length = 0
  }
  // The caller's unchanged search excludes hp >= max-1 before attempting healing.
  if (hp < actual.target.max - 1) { referenceHeal(expected, defs.healer) }
  const amount = tryHeal(actual.unit, actual.target, defs.healer, actual.observer)

  if (amount !== null && actual.logThrottle <= 0) {
    actual.logs.push(`Лекарь восстановил ${Math.round(amount)} HP.`)
    actual.logThrottle = .3
  }
  strictEqual(snapshot(project(actual)), snapshot(project(expected)), `heal hp=${hp},distance=${distance},cooldown=${cooldown}`)
  ok(actual.target.hp <= actual.target.max)
}
const state = fixture('infantry', 1)

applyDamage(state.target, defs.infantry)
strictEqual(state.target.hp, 1 - defs.infantry.dmg)
strictEqual(state.target.alive, true, 'damage does not mark death before push')
strictEqual(state.target.targetId, 77)
markDead(state.target)
strictEqual(state.target.hp, 0)
strictEqual(state.target.alive, false)
strictEqual(state.target.targetId, null)
const pushed = fixture()
const assigned = createUnitState({ id: 77, side: 'blue', kind: 'infantry', x: 5, z: 0, groupId: 1, formationOffset: { x: 0, z: 0 }, definition: defs.infantry })

context.unitById.set(assigned.id, assigned)
pushed.target.x = 0
pushed.target.z = 0
strictEqual(applyKnockback(pushed.unit, pushed.target, defs.spearman), true)
strictEqual(pushed.target.knockVx, 0)
strictEqual(pushed.target.knockVz, 0)
strictEqual(pushed.target.targetId, assigned.id)
strictEqual(context.unitById.get(pushed.target.targetId), assigned)
strictEqual(assigned.alive, true)
strictEqual(applyKnockback(pushed.unit, pushed.target, defs.spearman), false)
console.log('PASS: local baseline-extracted attack/heal bodies, exact mutations + diagnostic event order; lethal/nonlethal damage; cooldown/range/live guards; HP cap; push-before-death; repeated/coincident push; live target and route metadata retained; no Three/DOM; no full battles')
