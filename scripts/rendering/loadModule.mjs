import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { createContext, Script } from 'node:vm'
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript'

const three = await import('three')

// Real Three.js objects; browser dependencies are supplied explicitly by each test.
export const createModuleLoader = (globals = {}) => {
  const context = createContext(globals)
  const modules = new Map()
  const load = path => {
    const cached = modules.get(path)

    if (path.endsWith('.json')) {
      return { default: JSON.parse(readFileSync(path, 'utf8')) }
    }

    if (cached !== undefined) {
      return cached.exports
    } else {
      const source = readFileSync(path, 'utf8')
      const { outputText } = transpileModule(source, { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 }, fileName: path })
      const module = { exports: {} }
      const require = specifier => {
        if (specifier === 'three') {
          return three
        }
        return load(posix.normalize(posix.join(posix.dirname(path), specifier.endsWith('.json') ? specifier : `${specifier}.ts`)))
      }

      modules.set(path, module)
      new Script(`(function(require,module,exports){${outputText}\n})`, { filename: path }).runInContext(context)(require, module, module.exports)
      return module.exports
    }
  }

  return load
}
