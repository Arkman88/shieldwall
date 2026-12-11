import { strictEqual, ok } from 'node:assert'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { posix } from 'node:path'
import { createSourceFile, isImportDeclaration, isExportDeclaration, ScriptTarget, ScriptKind } from 'typescript'

const listFiles = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  const path = `${directory}/${entry.name}`

  return entry.isDirectory() ? listFiles(path) : /\.tsx?$/.test(path) ? [path] : []
})
const files = listFiles('src')
const graph = new Map()
const active = new Set()
const visited = new Set()
const visit = (path, chain = []) => {
  ok(active.has(path) === false, `Import cycle: ${[...chain, path].join(' -> ')}`)
  if (visited.has(path) === false) {
    active.add(path)
    for (const dependency of graph.get(path) ?? []) {
      visit(dependency, [...chain, path])
    }
    active.delete(path)
    visited.add(path)
  }
}

for (const path of files) {
  const source = createSourceFile(path, readFileSync(path, 'utf8'), ScriptTarget.ES2022, true, path.endsWith('.tsx') ? ScriptKind.TSX : ScriptKind.TS)
  const dependencies = []
  const domain = path.split('/')[1]

  for (const statement of source.statements) {
    if ((isImportDeclaration(statement) || isExportDeclaration(statement)) && statement.moduleSpecifier !== undefined) {
      const specifier = statement.moduleSpecifier.text

      if (specifier.startsWith('.') && specifier.endsWith('.css') === false) {
        const base = posix.normalize(posix.join(posix.dirname(path), specifier))
        const target = specifier.endsWith('.json') ? base : files.includes(`${base}.ts`) ? `${base}.ts` : `${base}.tsx`
        const targetDomain = target.split('/')[1]

        ok(files.includes(target) || (target.endsWith('.json') && existsSync(target)), `Unresolved direct import: ${path} -> ${target}`)
        if (domain === 'simulation') {
          ok(['simulation', 'core'].includes(targetDomain), `Simulation boundary: ${path} -> ${target}`)
        }
        if (domain === 'core') {
          strictEqual(targetDomain, 'core', `Core boundary: ${path} -> ${target}`)
        }
        if (domain === 'game' || domain === 'data') {
          ok(['game', 'data', 'simulation', 'core'].includes(targetDomain), `Game/data boundary: ${path} -> ${target}`)
        }
        if (domain === 'rendering' && targetDomain === 'simulation') {
          ok(/\/(entities|observation|world)\//.test(target) || target.endsWith('/formation/formationSlot.ts'), `Renderer may only import simulation read contracts and pure projections: ${path} -> ${target}`)
        }
        if (domain === 'rendering') {
          ok(['rendering', 'simulation', 'core'].includes(targetDomain), `Renderer boundary: ${path} -> ${target}`)
        }
        if (domain === 'diagnostics') {
          ok(['diagnostics', 'simulation', 'core'].includes(targetDomain), `Diagnostics boundary: ${path} -> ${target}`)
        }
        if (domain === 'ui') {
          ok(['ui', 'integration'].includes(targetDomain), `React UI boundary: ${path} -> ${target}`)
          if (targetDomain === 'integration') {
            ok(target.endsWith('/battleSessionTypes.ts'), `UI consumes session contracts only: ${path} -> ${target}`)
          }
        }
        dependencies.push(target)
      } else if (domain === 'simulation' || domain === 'core') {
        throw new Error(`External dependency in ${domain}: ${path} -> ${specifier}`)
      } else if (domain === 'rendering') {
        strictEqual(specifier, 'three', `Renderer external dependency: ${specifier}`)
      }
    }
  }
  graph.set(path, dependencies)
}
for (const path of files) {
  visit(path)
}
console.log(`PASS: ${files.length} TypeScript modules; direct imports resolve; no runtime or type-only import cycles; Core/Simulation/Game/Data/Diagnostics dependency boundaries`)
