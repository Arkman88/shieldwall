import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { createContext, Script } from 'node:vm'
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript'

const three = await import('three')

export const loadSession = (globals, HeadlessRenderer) => {
  const context = createContext(globals)
  const modules = new Map()
  const load = path => {
    const cached = modules.get(path)

    if (cached !== undefined) {
      return cached.exports
    }
    const { outputText } = transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 }, fileName: path })
    const module = { exports: {} }
    const require = specifier => specifier === 'three' ? { ...three, WebGLRenderer: HeadlessRenderer } : load(posix.normalize(posix.join(posix.dirname(path), `${specifier}.ts`)))

    modules.set(path, module)
    new Script(`(function(require,module,exports){${outputText}\n})`, { filename: path }).runInContext(context)(require, module, module.exports)
    return module.exports
  }

  return load('src/integration/createBattleSession.ts').createBattleSession
}
